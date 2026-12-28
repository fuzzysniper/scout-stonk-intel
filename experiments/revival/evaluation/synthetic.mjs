// Invented identities, source evidence, reserves, prices and outcomes. NEVER real alpha.
import { HOUR, WSOL, hash, discover, controls } from './core.mjs';
import { cpmmOutput, trade, scenarios, excursions } from './execution.mjs';
import { report, portfolioSchedule } from './analysis.mjs';

export const TIME = Date.UTC(2026, 0, 3, 12);
export function fakeMint(index) {
  const alphabet = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
  let n = BigInt(`0x${hash(`SYNTHETIC-REVIVAL-IDENTITY-${index}`)}`), result = '';
  const hex = n.toString(16).padStart(64, '0');
  for (; n; n /= 58n) result = alphabet[Number(n % 58n)] + result;
  const zeros = hex.match(/^(00)*/)[0].length / 2;
  return '1'.repeat(zeros) + result;
}
export function evidence(time, id = 'fixture', lag = 0) {
  return { kind: 'synthetic', id: `synthetic.${id}`, payloadHash: hash(`SYNTHETIC:${id}:${time}:${lag}`),
    observedAt: time, receivedAt: time + lag, availableAt: time + lag,
    rights: { analysis: true, retention: true, derivatives: true, reference: 'SYNTHETIC-NO-PROVIDER-DATA' } };
}
export function snapshot(index = 1, qualifying = true) {
  const mint = fakeMint(index), pool = fakeMint(10_000 + index);
  return { schema: 'revival-evaluation-snapshot/1', mint, pool, quoteMint: WSOL, chain: 'solana-mainnet',
    origin: 'pump.fun', graduated: true, canonicalPoolVerified: true, capBasis: 'circulating_market_cap',
    evaluatedAt: TIME + 30_000, hourEnd: TIME, mintedAt: TIME - 48 * HOUR,
    peakAt: TIME - HOUR, peakKnownAt: TIME - HOUR + 30_000, priorPeakUsd: 200000,
    capUsd: 50000, liquidityUsd: 20000, historyFromGenesis: true, solSevenDayReturn: index % 2 ? -0.1 : 0.1,
    solRegimeEvidence: evidence(TIME, 'sol-regime', 30000),
    evidence: evidence(TIME, 'snapshot', 30_000),
    bars: Array.from({ length: 7 }, (_, i) => ({ start: TIME - (7 - i) * HOUR, end: TIME - (6 - i) * HOUR,
      mint, pool, quoteMint: WSOL, complete: true, revision: 0,
      volumeUsd: i === 6 ? qualifying ? 6000 : 4000 : 2000,
      openUsd: 0.00005, closeUsd: i === 6 ? 0.000051 : 0.00005,
      evidence: evidence(TIME - (6 - i) * HOUR, `bar${i}`, 30_000) })) };
}
export function observation(event, side, at, input = 1n, reserveMultiplier = 1) {
  const o = { mint: event.mint, pool: event.pool, quoteMint: WSOL, side, at,
    evidence: evidence(at, `${side}-quote`), kind: 'quote', poolType: 'constant-product',
    restrictionsChecked: true, transferFeeBps: 0, reserveToken: '100000000000000',
    reserveQuote: (100_000_000_000n * BigInt(reserveMultiplier)).toString(), feeBps: 30,
    solUsdMicros: '100000000', conversionCostBps: 10, txFeeLamports: '100000', exitFeeReserveLamports: '1000000',
    costComponents: { base: '5000', priority: '95000', accountCreation: '0', other: '0' },
    failureRefundConversion: { executable: true, direction: 'sol-to-usd', source: evidence(at, 'failed-entry-cash'),
      solUsdMicros: '100000000', feeBps: 10, transactionFeeLamports: '0' },
    conversionEvidence: { executable: true, direction: side === 'buy' ? 'usd-to-sol' : 'sol-to-usd', source: evidence(at, 'conversion') } };
  const output = cpmmOutput(input, BigInt(side === 'buy' ? o.reserveQuote : o.reserveToken), BigInt(side === 'buy' ? o.reserveToken : o.reserveQuote), o.feeBps);
  o.quote = { simulationPassed: true, inputAtoms: input.toString(), outputAtoms: output.toString(),
    minOutputAtoms: (output * 99n / 100n).toString(), validUntil: at + 30_000 };
  return o;
}
export function route(event, { sizeUsd = 100, horizonHours = 24, delaySeconds = 300, multiplier = 2, costMultiplier = 1, slippageBps = 100 } = {}) {
  const input = BigInt(sizeUsd) * 10_000_000n * BigInt(10000 - 10 * costMultiplier) / 10000n - BigInt(100000 * costMultiplier) - 1_000_000n;
  const buy = observation(event, 'buy', event.evaluatedAt + delaySeconds * 1000, input);
  const stressedOutput = cpmmOutput(input, BigInt(buy.reserveQuote), BigInt(buy.reserveToken), buy.feeBps * costMultiplier) * BigInt(10000 - slippageBps) / 10000n;
  const tokens = BigInt(buy.quote.minOutputAtoms) < stressedOutput ? BigInt(buy.quote.minOutputAtoms) : stressedOutput;
  const sell = observation(event, 'sell', buy.at + horizonHours * HOUR, tokens, multiplier);
  return [buy, sell];
}

export function demo() {
  const cases = ['winner', 'rug', 'missing-exit', 'stale-entry', 'unfillable-entry', 'manipulated-quote', 'missing-entry'];
  const snaps = cases.map((_, i) => snapshot(i + 1));
  const late = snapshot(8); late.bars[0].evidence.availableAt += 300_000;
  const controlSnaps = cases.map((_, i) => snapshot(i + 101, false));
  const discovery = discover([...snaps, late, ...controlSnaps]);
  const asOf = TIME + 80 * HOUR, byMint = new Map(discovery.events.map(e => [e.mint, e]));
  const outcomes = [], allObservations = [];
  for (let i = 0; i < cases.length; i++) {
    const e = byMint.get(snaps[i].mint); const observations = route(e);
    if (cases[i] === 'rug') Object.assign(observations[1], { kind: 'failed', failure: 'confirmed-liquidity-removed', failureConfirmed: true, reserveQuote: '0', reserveToken: '0' });
    if (cases[i] === 'missing-exit') observations.pop();
    if (cases[i] === 'stale-entry') observations[0].evidence.observedAt -= 31_000;
    if (cases[i] === 'unfillable-entry') Object.assign(observations[0], { kind: 'failed', failure: 'confirmed-unfillable', failureConfirmed: true });
    if (cases[i] === 'manipulated-quote') observations[0].quote.outputAtoms = observations[0].reserveToken;
    if (cases[i] === 'missing-entry') observations.length = 0;
    const primary = trade(e, observations, { asOf });
    outcomes.push({ fixture: `SYNTHETIC ${cases[i]}`, primary, scenarios: scenarios(e, observations, asOf),
      excursions: excursions(e, primary, observations, asOf) });
    allObservations.push(...observations);
  }
  const matched = controls(discovery.events, discovery.evaluated);
  const pairs = matched.filter(m => m.matched).map(m => ({
    signal: outcomes.find(o => o.primary.mint === m.signal.mint).primary,
    control: trade(m.matched, route(m.matched, { multiplier: 1 }), { asOf }), regime: m.signal.regime }));
  return { warning: 'ALL VALUES INVENTED. No genuine tokens, provider evidence, probability or alpha.',
    report: report({ discovery, trades: outcomes.map(o => o.primary), pairs }),
    matching: matched.map(m => ({ signal: m.signal.mint, matched: m.matched?.mint ?? null,
      momentum: m.momentum?.mint ?? null, random: m.random?.mint ?? null, cash: 0, unmatchedReason: m.unmatchedReason })),
    capacity: portfolioSchedule(discovery.events), outcomes, rejected: discovery.rejected,
    sourceCalls: 0, storageActivated: false };
}
