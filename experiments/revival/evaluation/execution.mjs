import { HOUR, WSOL, atoms, clock, finite, mint, requireThat, source, protocol } from './core.mjs';

const SOL = 1_000_000_000n, USD = 1_000_000n, BPS = 10_000n;
const floorBps = (n, bps) => n * (BPS - BigInt(bps)) / BPS;
export function cpmmOutput(input, reserveIn, reserveOut, feeBps) {
  requireThat(input >= 0n && reserveIn > 0n && reserveOut > 0n && Number.isInteger(feeBps) && feeBps >= 0 && feeBps < 10_000, 'POOL_UNITS');
  const net = input * (BPS - BigInt(feeBps));
  return net * reserveOut / (reserveIn * BPS + net);
}
function observation(o, event, side, now) {
  requireThat(o && o.mint === event.mint && o.pool === event.pool && o.quoteMint === WSOL && o.side === side, 'EXECUTION_IDENTITY');
  requireThat(clock(o.at) && o.at <= now, 'EXECUTION_CLOCK');
  source(o.evidence, now, event.sourceKind);
  requireThat(o.evidence.observedAt <= o.at && o.at - o.evidence.observedAt <= 30_000 &&
    o.evidence.availableAt === o.at, 'STALE_EXECUTION');
  requireThat(o.poolType === 'constant-product' && o.restrictionsChecked === true && o.transferFeeBps === 0, 'UNSUPPORTED_EXECUTION');
  requireThat(Number.isInteger(o.feeBps) && o.feeBps >= 0 && o.feeBps <= 1000 &&
    Number.isInteger(o.conversionCostBps) && o.conversionCostBps >= 0 && o.conversionCostBps <= 1000, 'AMBIGUOUS_FEES');
  const token = atoms(o.reserveToken), sol = atoms(o.reserveQuote), usd = atoms(o.solUsdMicros);
  const fee = atoms(o.txFeeLamports);
  requireThat(o.costComponents && ['base', 'priority', 'accountCreation', 'other'].reduce((n, k) => n + atoms(o.costComponents[k]), 0n) === fee, 'INCOMPLETE_TRANSACTION_COSTS');
  requireThat(usd > 0n && fee <= 20_000_000n, 'COST_OR_CONVERSION');
  requireThat(o.conversionEvidence?.direction === (side === 'buy' ? 'usd-to-sol' : 'sol-to-usd'), 'CONVERSION_DIRECTION');
  source(o.conversionEvidence.source, now, event.sourceKind);
  requireThat(Math.abs(o.at - o.conversionEvidence.source.observedAt) <= 30_000 &&
    o.conversionEvidence.executable === true, 'CONVERSION_NOT_EXECUTABLE');
  return { token, sol, usd, fee };
}

// Never searches past a failed/invalid first observation for a more favorable fill.
function first(observations, event, side, target, asOf) {
  const selected = observations.filter(o => o.mint === event.mint && o.side === side &&
    clock(o.at) && o.at >= target && o.at <= target + 300_000 && o.at <= asOf)
    .sort((a, b) => a.at - b.at || a.evidence?.availableAt - b.evidence?.availableAt);
  if (!selected.length) return { state: asOf < target + 300_000 ? 'CENSORED' : 'MISSING', observation: null };
  const o = selected[0];
  if (selected.some((x, i) => i > 0 && x.at === o.at)) return { state: 'INVALID', code: 'CONFLICTING_EXECUTION', observation: null };
  return { state: 'OBSERVED', observation: o };
}
function quote(o, input, reserveIn, reserveOut, asOf, slippageBps, costMultiplier = 1) {
  requireThat(o.kind === 'quote' && o.quote?.simulationPassed === true, 'NO_EXECUTABLE_QUOTE');
  requireThat(atoms(o.quote.inputAtoms) === input, 'QUOTE_SIZE_MISMATCH');
  requireThat(clock(o.quote.validUntil) && o.quote.validUntil >= o.evidence.availableAt &&
    o.evidence.availableAt <= asOf && o.quote.validUntil - o.at <= 30_000, 'QUOTE_EXPIRY');
  const quoted = atoms(o.quote.outputAtoms), minimum = atoms(o.quote.minOutputAtoms);
  const capacity = cpmmOutput(input, reserveIn, reserveOut, o.feeBps);
  requireThat(quoted > 0n && quoted <= capacity && minimum > 0n && minimum <= quoted, 'IMPOSSIBLE_OR_MANIPULATED_QUOTE');
  const stressCapacity = cpmmOutput(input, reserveIn, reserveOut, o.feeBps * costMultiplier);
  const conservative = floorBps(quoted < stressCapacity ? quoted : stressCapacity, slippageBps);
  return minimum < conservative ? minimum : conservative;
}

export function trade(event, observations, options = {}) {
  const sizeUsd = options.sizeUsd ?? 100, horizonHours = options.horizonHours ?? 24;
  const delaySeconds = options.delaySeconds ?? 300, slippageBps = options.slippageBps ?? 100;
  const costMultiplier = options.costMultiplier ?? 1;
  const asOf = options.asOf;
  requireThat([25, 100, 500].includes(sizeUsd) && [1, 6, 24, 72].includes(horizonHours) &&
    [300, 600, 900].includes(delaySeconds) && [100, 200, 500].includes(slippageBps) && [1, 2].includes(costMultiplier) && clock(asOf), 'DECLARED_SCENARIO_ONLY');
  requireThat(Array.isArray(observations) && observations.length <= 100_000 && clock(event.evaluatedAt) && event.quoteMint === WSOL, 'EXECUTION_INPUT');
  requireThat(observations.every(o => o && mint(o.mint) && mint(o.pool) && clock(o.at) && ['buy', 'sell'].includes(o.side)), 'OBSERVATION_INDEX');
  const target = event.evaluatedAt + delaySeconds * 1000;
  const base = { mint: event.mint, pool: event.pool, sizeUsd, horizonHours, delaySeconds, slippageBps, costMultiplier,
    detectedAt: event.evaluatedAt, entryTarget: target, sourceKind: event.sourceKind,
    executionBasis: 'exact-size historical quote simulation; not a real filled trade',
    netReturn: null, lowerBound: -1, upperBound: null, entryAt: null, exitAt: null, receiptHashes: [] };
  const entry = first(observations, event, 'buy', target, asOf);
  if (entry.state !== 'OBSERVED') return { ...base, state: `ENTRY_${entry.state}`, reason: entry.code ?? entry.state };
  const e = entry.observation;
  let E, reserve, input, tokens, allocatedSol, unconvertedMicros;
  try {
    E = observation(e, event, 'buy', asOf);
    E.fee *= BigInt(costMultiplier);
    const allocationMicros = BigInt(sizeUsd) * USD;
    allocatedSol = allocationMicros * SOL / E.usd;
    unconvertedMicros = allocationMicros - allocatedSol * E.usd / SOL;
    const spendable = floorBps(allocatedSol, e.conversionCostBps * costMultiplier);
    reserve = atoms(e.exitFeeReserveLamports);
    requireThat(reserve >= E.fee && reserve <= 20_000_000n, 'EXIT_FEE_RESERVE');
    requireThat(spendable > E.fee + reserve, 'COST_EXCEEDS_ALLOCATION');
    if (e.kind === 'failed') {
      requireThat(e.failure === 'confirmed-unfillable' && e.failureConfirmed === true, 'UNPROVEN_FAILURE');
      const refund = e.failureRefundConversion;
      requireThat(refund?.executable === true && refund.direction === 'sol-to-usd' && Number.isInteger(refund.feeBps) &&
        refund.feeBps >= 0 && refund.feeBps <= 1000, 'FAILED_ENTRY_CASH_UNPRICED');
      source(refund.source, asOf, event.sourceKind);
      requireThat(Math.abs(refund.source.observedAt - e.at) <= 30_000 && refund.source.availableAt <= e.at + 30_000, 'REFUND_CLOCK');
      const refundUsd = atoms(refund.solUsdMicros), refundFee = atoms(refund.transactionFeeLamports) * BigInt(costMultiplier);
      requireThat(refundUsd > 0n && refundFee < spendable - E.fee, 'REFUND_UNITS');
      const remaining = floorBps(spendable - E.fee - refundFee, refund.feeBps * costMultiplier) * refundUsd / SOL + unconvertedMicros;
      const netReturn = Number(remaining - allocationMicros) / Number(allocationMicros);
      return { ...base, state: 'ENTRY_FAILED', netReturn, lowerBound: netReturn, upperBound: netReturn,
        receiptHashes: [e.evidence.payloadHash, refund.source.payloadHash], entryAt: e.at, reason: 'Confirmed failed attempt; cash retained after documented costs' };
    }
    input = spendable - E.fee - reserve;
    tokens = quote(e, input, E.sol, E.token, asOf, slippageBps, costMultiplier);
  } catch (error) { return { ...base, state: 'ENTRY_INVALID', reason: error.message }; }
  const exitTarget = e.at + horizonHours * HOUR;
  const entered = { ...base, entryAt: e.at, exitTarget, tokenAtoms: tokens.toString(), entryInputLamports: input.toString(),
    receiptHashes: [e.evidence.payloadHash], reason: null };
  const exit = first(observations, event, 'sell', exitTarget, asOf);
  if (exit.state !== 'OBSERVED') return { ...entered, state: `EXIT_${exit.state}`, reason: exit.code ?? exit.state };
  const x = exit.observation;
  try {
    const X = observation(x, event, 'sell', asOf);
    X.fee *= BigInt(costMultiplier);
    requireThat(X.fee <= reserve, 'EXIT_COST_EXCEEDS_RESERVED_CAP');
    let proceeds = 0n;
    if (x.kind === 'failed') {
      requireThat(x.failureConfirmed === true && ['confirmed-unfillable', 'confirmed-liquidity-removed'].includes(x.failure), 'UNPROVEN_FAILURE');
    } else proceeds = quote(x, tokens, X.token, X.sol, asOf, slippageBps, costMultiplier);
    const finalUsdMicros = floorBps(proceeds + reserve - X.fee, x.conversionCostBps * costMultiplier) * X.usd / SOL + unconvertedMicros;
    const netReturn = Number(finalUsdMicros - BigInt(sizeUsd) * USD) / (sizeUsd * 1e6);
    requireThat(finite(netReturn, -1), 'RETURN_RANGE');
    return { ...entered, state: x.kind === 'failed' ? 'EXIT_FAILED' : 'CLOSED', exitAt: x.at,
      receiptHashes: [...entered.receiptHashes, x.evidence.payloadHash], netReturn, lowerBound: netReturn, upperBound: netReturn,
      finalUsdMicros: finalUsdMicros.toString(), exitProceedsLamports: proceeds.toString(),
      reason: x.kind === 'failed' ? 'Confirmed failed exit; token proceeds zero, reserved cash preserved' : null };
  } catch (error) { return { ...entered, state: 'EXIT_INVALID', reason: error.message }; }
}

export function scenarioKey(options = {}) {
  return `${options.sizeUsd ?? 100}:${options.horizonHours ?? 24}:${options.delaySeconds ?? 300}:${options.slippageBps ?? 100}:${options.costMultiplier ?? 1}`;
}
export function scenarios(event, observations, asOf, separateObservations = {}) {
  const evaluate = options => trade(event, separateObservations[scenarioKey(options)] ?? observations, { asOf, ...options });
  return [24, ...protocol.execution.secondaryHorizonsHours].flatMap(horizonHours => [100, ...protocol.execution.secondaryUsd]
    .map(sizeUsd => evaluate({ horizonHours, sizeUsd })))
    .concat([200, 500].map(slippageBps => evaluate({ slippageBps })))
    .concat([600, 900].map(delaySeconds => evaluate({ delaySeconds })))
    .concat(evaluate({ costMultiplier: 2 }));
}

export function excursions(event, primary, observations, asOf) {
  if (!primary.entryAt || !primary.tokenAtoms) return { mae: null, mfe: null, observations: 0, completePath: false };
  const returns = [];
  for (const o of observations.filter(o => o.side === 'sell' && o.at >= primary.entryAt && o.at <= primary.exitTarget)) {
    try {
      const X = observation(o, event, 'sell', asOf);
      const proceeds = quote(o, atoms(primary.tokenAtoms), X.token, X.sol, asOf, 100);
      requireThat(proceeds >= X.fee, 'EXCURSION_FEES');
      returns.push(Number(floorBps(proceeds - X.fee, o.conversionCostBps) * X.usd / SOL) / (primary.sizeUsd * 1e6) - 1);
    } catch { /* Unsupported intrahorizon marks remain unobserved, not zero. */ }
  }
  return { mae: returns.length ? Math.min(...returns) : null, mfe: returns.length ? Math.max(...returns) : null,
    observations: returns.length, completePath: false, meaning: 'sampled executable liquidation observations only; extrema between them unknown; excludes reserved cash' };
}
