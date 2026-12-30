import { INTELLIGENCE_VERSION as VERSION, INTELLIGENCE_POLICY as P } from './wave-intelligence-policy.mjs';
import { validateIntelligence, ledger, uint, ratio, money } from './wave-intelligence-input.mjs';
const sum = values => values.reduce((a, b) => a + b, 0), raw = values => values.reduce((a, b) => a + uint(b.baseRaw), 0n);
const nonnegative = n => n > 0n ? n : 0n;
const allUsd = events => events.every(x => x.usd !== null) ? sum(events.map(x => x.usd)) : null;
const safe = x => Number.isFinite(x) ? x : null;
const pct = (a, b) => a > 0 ? safe(100 * (b / a - 1)) : null;
const limits = ['Experimental descriptive conditions, not predictive probabilities or trade advice.', 'Independence means distinct observed funding within supplied coverage, not proven separate beneficial ownership.', 'Runway is a constant-rate scenario; refills, migration, hidden inventory and demand can invalidate it.', 'Price response during selling is association, not causal price impact. Sampled extrema are not intraperiod extrema.', 'Provisional B input profile; actual A source authentication/contract is not yet integrated.'];
function invalidations() { return [{ code: 'source_or_identity_gap', condition: 'Missing, stale, conflicting or incorrectly scoped evidence.' }, { code: 'inventory_replenishment', condition: 'New controlled accounts, incoming transfers, unmatched balances or unknown pool withdrawal rights.' }, { code: 'buyer_dependence', condition: 'Shared/unknown funding, synchronized activity, churn or service actors.' }, { code: 'recovery_failure', priceMultiple: P.failurePriceMultiple, liquidityMultiple: P.failureLiquidityMultiple }, { code: 'demand_collapse', retentionMinimum: P.minDemandRetention }]; }
function empty(code) { return { version: VERSION, primaryState: 'INSUFFICIENT EVIDENCE', secondaryStates: [], distributionVelocity: {}, distributionTrend: null, remainingInventory: null, independentAccumulation: null, whaleRetention: null, absorptionEvidence: null, signalReasons: [code], invalidationConditions: invalidations(), dataCoverage: { valid: false, gaps: [code] }, evidenceConfidence: { state: 'insufficient', probability: null }, observedAt: null, activate: false, genuineProspectiveSamples: 0, limitations: [...limits] }; }
const ownerBalance = (c, positions, wallet) => positions === null ? null : [...c.accounts.values()].filter(a => a.controller === wallet).reduce((n, a) => n + positions.get(a.address), 0n);
function controlled(c, positions) { return positions === null ? null : [...c.accounts.values()].filter(a => c.actors.get(a.controller).classification === 'launch_linked').reduce((n, a) => n + positions.get(a.address), 0n); }
function windowMetrics(c, l, start, end) {
    const trades = c.s.trades.filter(t => t.ts >= start && t.ts < end), complete = c.coverage('trades', start, end), attributed = c.coverage('relationships', start, end) && trades.every(t => c.actors.has(t.wallet));
    const linked = trades.filter(t => c.actors.get(t.wallet).classification === 'launch_linked'), sells = linked.filter(t => t.side === 'sell'), buys = linked.filter(t => t.side === 'buy'), gross = raw(sells), bought = raw(buys), starting = controlled(c, l.positions(start)), ending = controlled(c, l.positions(end));
    const ready = complete && attributed, priced = sells.filter(x => x.usd !== null), marketUsd = allUsd(trades), grossUsd = allUsd(sells), duration = end - start;
    const sellers = new Map();
    for (const t of trades.filter(t => t.side === 'sell'))
        sellers.set(t.wallet, (sellers.get(t.wallet) ?? 0n) + uint(t.baseRaw));
    const sorted = [...sellers.values()].sort((a, b) => a > b ? -1 : a < b ? 1 : 0), totalSold = raw(trades.filter(t => t.side === 'sell'));
    return { start, end, complete, attributionComplete: attributed, state: ready ? 'observed' : 'incomplete', observedGrossSoldRaw: gross.toString(), grossSoldRaw: ready ? gross.toString() : null, netSoldRaw: ready ? (gross - bought).toString() : null, linkedBoughtRaw: ready ? bought.toString() : null, usdProceeds: ready ? grossUsd : null, pricedSellInstructions: priced.length, sellInstructions: sells.length, distributionTransactions: ready ? new Set(sells.map(t => t.signature)).size : null, transactionsPerHour: ready ? new Set(sells.map(t => t.signature)).size * 3600000 / duration : null, grossSupplyFraction: ready ? ratio(gross, uint(c.s.supplyRaw)) : null, grossStartingInventoryFraction: ready && starting !== null ? ratio(gross, starting) : null, startingControlledRaw: starting?.toString() ?? null, remainingControlledRaw: ending?.toString() ?? null, marketUsd: complete ? marketUsd : null, marketBuyUsd: complete ? allUsd(trades.filter(t => t.side === 'buy')) : null, marketBuyers: complete ? new Set(trades.filter(t => t.side === 'buy').map(t => t.wallet)).size : null, distributionShareOfMarketUsd: ready && grossUsd !== null && marketUsd > 0 ? grossUsd / marketUsd : null, inventoryRunwayMs: ready && ending !== null && gross > 0n ? ratio(ending, gross) * duration : null, runwayReason: !ready || ending === null ? 'coverage_or_inventory_unknown' : gross === 0n ? 'zero_observed_rate' : 'constant_gross_rate_scenario', sellerConcentration: { coveredSellers: sellers.size, largestRaw: ready ? (sorted[0] ?? 0n).toString() : null, largestShare: ready ? ratio(sorted[0] ?? 0n, totalSold) : null, topThreeShare: ready ? ratio(sorted.slice(0, 3).reduce((a, b) => a + b, 0n), totalSold) : null, denominatorRaw: ready ? totalSold.toString() : null }, evidenceIds: [...new Set(trades.flatMap(t => t.evidenceIds))], scope: 'selected exact pool; known attributed launch-linked set; gross turnover can exceed initial inventory or supply' };
}
function inventory(c, l) {
    const positions = l.positions(c.s.asOf), rows = [];
    const latest = c.s.checkpoints.find(p => p.at === c.s.asOf && p.complete);
    for (const a of c.accounts.values())
        if (c.actors.get(a.controller).classification === 'launch_linked') {
            const b = latest?.balances.find(x => x.account === a.address);
            rows.push({ account: a.address, controller: a.controller, kind: a.kind, pool: a.kind === 'withdrawable_pool' ? a.pool : null, raw: positions?.get(a.address).toString() ?? null, sellableRaw: positions && b ? b.sellableRaw : null });
        }
    const sellable = positions && latest && rows.every(x => x.sellableRaw !== null) ? rows.reduce((n, x) => n + uint(x.sellableRaw), 0n) : null;
    return { asOf: c.s.asOf, raw: controlled(c, positions)?.toString() ?? null, verifiedSellableRaw: sellable?.toString() ?? null, accounts: rows, reconciliationIssues: l.issues, scope: 'Attributed accounts only, including explicitly controlled withdrawable pool inventory; not all insider supply', denominatorSupplyRaw: c.s.supplyRaw };
}
function accumulation(c, l, periods) {
    const start = periods[0].start, end = periods.at(-1).end, opening = l.positions(start), current = l.positions(end), trades = c.s.trades.filter(t => t.ts >= start && t.ts < end);
    const linksComplete = c.coverage('relationships', start, end), selected = [], excluded = [];
    const actors = [...c.actors.values()], parent = new Map([...new Set([...actors.map(a => a.wallet), ...c.s.links.flatMap(l => l.wallets)])].map(a => [a, a]));
    const root = x => { while (parent.get(x) !== x)
        x = parent.get(x); return x; };
    for (const link of c.s.links)
        for (const wallet of link.wallets.slice(1))
            parent.set(root(wallet), root(link.wallets[0]));
    for (const a of actors) {
        const own = trades.filter(t => t.wallet === a.wallet), buys = raw(own.filter(t => t.side === 'buy')), sells = raw(own.filter(t => t.side === 'sell')), initial = ownerBalance(c, opening, a.wallet), now = ownerBalance(c, current, a.wallet);
        const incoming = c.s.transfers.filter(t => t.ts >= start && t.ts < end && c.accounts.get(t.to)?.controller === a.wallet && c.accounts.get(t.from)?.controller !== a.wallet).reduce((n, t) => n + uint(t.raw), 0n);
        const retained = initial !== null && now !== null ? nonnegative(now - initial - incoming) : null;
        const repeat = periods.filter(w => { const ownWindow = own.filter(t => t.ts >= w.start && t.ts < w.end); return raw(ownWindow.filter(t => t.side === 'buy')) > raw(ownWindow.filter(t => t.side === 'sell')); }).length;
        const member = { wallet: a.wallet, cohort: a.cohort, boughtRaw: buys.toString(), soldRaw: sells.toString(), netBoughtRaw: (buys - sells).toString(), openingRaw: initial?.toString() ?? null, currentRaw: now?.toString() ?? null, retainedPurchaseLowerBoundRaw: retained?.toString() ?? null, retainedFraction: retained !== null ? ratio(retained, buys) : null, netPositiveWindows: repeat };
        if (a.classification !== 'candidate' || a.funding !== 'distinct_observed') {
            excluded.push({ ...member, reason: a.classification !== 'candidate' ? a.classification : 'funding_' + a.funding });
            continue;
        }
        selected.push(member);
    }
    const ready = opening !== null && current !== null && linksComplete && periods.every(w => w.complete);
    const retained = selected.filter(x => uint(x.boughtRaw) > 0n && BigInt(x.netBoughtRaw) > 0n && x.retainedPurchaseLowerBoundRaw !== null && uint(x.retainedPurchaseLowerBoundRaw) * BigInt(P.minRetainedDenominator) >= uint(x.boughtRaw) * BigInt(P.minRetainedNumerator) && x.netPositiveWindows >= 2);
    // A linked component is ONE apparent participant group, never proof of common ownership.
    const clusters = new Set(retained.map(x => root(x.wallet))).size;
    const groupKnownDependent = new Set(c.s.links.flatMap(x => x.wallets));
    const independentCandidates = selected.filter(x => !groupKnownDependent.has(x.wallet));
    const net = independentCandidates.reduce((n, x) => n + BigInt(x.netBoughtRaw), 0n);
    const independent = retained.filter(x => !groupKnownDependent.has(x.wallet));
    const independentlyFundedClusters = new Set(independent.map(x => root(x.wallet))).size;
    const held = independentCandidates.map(x => x.currentRaw).filter(x => x !== null).map(uint), total = held.reduce((a, b) => a + b, 0n), largest = held.reduce((a, b) => a > b ? a : b, 0n);
    const opened = independentCandidates.map(x => x.openingRaw).filter(x => x !== null).map(uint), openTotal = opened.reduce((a, b) => a + b, 0n), openLargest = opened.reduce((a, b) => a > b ? a : b, 0n);
    const priorBuyers = new Set(c.s.trades.filter(t => t.ts < start && t.side === 'buy').map(t => t.wallet)), lookback = c.coverage('trades', c.s.start, start);
    return { state: ready ? 'observed' : 'incomplete', supported: ready && independentlyFundedClusters >= P.minClusters && net > 0n, netBoughtRaw: ready ? net.toString() : null, observedFundingClusters: ready ? clusters : null, unlinkedDistinctFundingClusters: ready ? independentlyFundedClusters : null, repeatRetainingBuyers: independent.length, candidateRepeatRetainingBuyers: retained.length, newRetainingToCoveredLookback: lookback ? independent.filter(x => !priorBuyers.has(x.wallet)).length : null, returningRetainingToCoveredLookback: lookback ? independent.filter(x => priorBuyers.has(x.wallet)).length : null, coveredLookbackStart: c.s.start, selected, excluded, knownDependenceLinks: c.s.links.length, supplyShare: ready ? ratio(total, uint(c.s.supplyRaw)) : null, withinCoveredCandidateLargestShare: ready ? ratio(largest, total) : null, openingWithinCoveredCandidateLargestShare: ready ? ratio(openLargest, openTotal) : null, ownershipScope: 'monitored candidate wallets, not a census or proof of independent beneficial ownership' };
}
function market(c, periods, acc) {
    const end = c.s.asOf, start = end - P.primaryMs, baselineStart = end - P.consolidationMs;
    const endpoint = at => { const x = c.s.market.filter(m => m.ts <= at).at(-1); return x && at - x.ts <= P.endpointLagMs ? x : null; };
    const first = endpoint(start), last = endpoint(end), baseline = c.s.market.filter(m => m.ts >= baselineStart && m.ts <= start), prior = c.s.market.filter(m => m.ts <= baselineStart);
    const complete = baseline.length >= 3 && baseline[0].ts <= baselineStart + P.endpointLagMs && baseline.at(-1).ts >= start - P.endpointLagMs && baseline.every((m, i) => !i || m.ts - baseline[i - 1].ts <= P.maxMarketGapMs);
    const high = complete ? Math.max(...baseline.map(x => x.priceUsd)) : null, low = complete ? Math.min(...baseline.map(x => x.priceUsd)) : null, peak = prior.length ? Math.max(...prior.map(x => x.priceUsd)) : null;
    const eligibleWallets = new Set(acc.selected.filter(a => !c.s.links.some(l => l.wallets.includes(a.wallet))).map(a => a.wallet));
    const currentTrades = c.s.trades.filter(t => t.ts >= start && t.ts < end && eligibleWallets.has(t.wallet));
    const net = acc.state === 'observed' ? raw(currentTrades.filter(t => t.side === 'buy')) - raw(currentTrades.filter(t => t.side === 'sell')) : null;
    const current = periods.at(-1), prev = periods.at(-2), sold = current.grossSoldRaw === null ? null : BigInt(current.grossSoldRaw), tokenUnits = sold === null ? null : Number(sold) / 10 ** c.s.baseDecimals;
    const change = first && last ? pct(first.priceUsd, last.priceUsd) : null, liq = first?.liquidityUsd > 0 && last ? safe(last.liquidityUsd / first.liquidityUsd) : null;
    const bins = Array.from({ length: 3 }, (_, i) => { const a = start + i * 300000, b = a + 300000, points = c.s.market.filter(m => m.ts >= a && m.ts < b), covered = points.length >= 3 && points[0].ts <= a + 60000 && points.at(-1).ts >= b - 60000 && points.every((m, j) => !j || m.ts - points[j - 1].ts <= P.maxMarketGapMs); return { start: a, end: b, points: points.length, low: covered ? Math.min(...points.map(x => x.priceUsd)) : null }; });
    const higherLows = bins.every(x => x.low !== null) ? bins.every((x, i) => !i || x.low > bins[i - 1].low) : null;
    const supported = current.state === 'observed' && sold > 0n && net > 0n && acc.supported && change !== null && change >= 100 * (P.priceHoldingMin - 1) && liq !== null && liq >= P.liquidityHoldingMin;
    return { supported, priceReturnPct: change, liquidityRatio: liq, windowStart: start, windowEnd: end, independentNetBoughtRaw: net?.toString() ?? null, linkedGrossSoldRaw: current.grossSoldRaw, tokenAbsorptionRatio: net !== null && sold > 0n ? ratio(net, sold) : null, priceChangePctPerMillionLinkedTokens: change !== null && tokenUnits > 0 ? safe(change / tokenUnits * 1e6) : null, priceResponseIsCausal: false, volumeAcceleration: prev.marketUsd > 0 && current.marketUsd !== null ? safe(current.marketUsd / prev.marketUsd) : null, drawdownFromPriorObservedHigh: peak && last ? safe(1 - last.priceUsd / peak) : null, priorObservedHigh: peak, consolidationDurationMs: complete ? start - baselineStart : null, consolidationHigh: high, consolidationLow: low, consolidationRangeFraction: complete && low > 0 ? safe((high - low) / low) : null, higherLows, higherLowBins: bins, currentPriceUsd: last?.priceUsd ?? null, currentLiquidityUsd: last?.liquidityUsd ?? null, priceAsOf: last?.ts ?? null, completeIntraperiodExtrema: false };
}
function retention(c, l) {
    const at = l.anchorAt, first = at !== null ? l.positions(at) : null, last = l.positions(c.s.asOf), rows = [];
    for (const actor of c.actors.values())
        if (actor.cohort !== 'other') {
            const a = ownerBalance(c, first, actor.wallet), b = ownerBalance(c, last, actor.wallet);
            rows.push({ wallet: actor.wallet, cohort: actor.cohort, classification: actor.classification, openingRaw: a?.toString() ?? null, currentRaw: b?.toString() ?? null, retentionRatio: a !== null && b !== null ? ratio(b, a) : null, netBalanceChangeRaw: a !== null && b !== null ? (b - a).toString() : null });
        }
    const firstH = c.s.holders[0], lastH = c.s.holders.at(-1), comparable = firstH && lastH && firstH.at < lastH.at && firstH.basis === lastH.basis && firstH.source === lastH.source;
    return { anchorAt: at, asOf: c.s.asOf, rows, holderGrowth: comparable ? { from: firstH.at, to: lastH.at, fromCount: firstH.count, toCount: lastH.count, change: lastH.count - firstH.count, basis: lastH.basis, source: lastH.source, independentOwnershipProven: false } : null, warning: 'Wallet balance retention is not retention by a proven person. Growth from partial/provider counts is not a full owner census.' };
}
export function evaluateIntelligence(snapshot, { previous = null } = {}) {
    let c;
    try {
        c = validateIntelligence(snapshot);
    }
    catch (e) {
        return empty(e.message);
    }
    const l = ledger(c), { s } = c, distributionVelocity = Object.fromEntries(Object.entries(P.windowsMs).map(([name, d]) => [name, windowMetrics(c, l, s.asOf - d, s.asOf)]));
    const periods = Array.from({ length: 3 }, (_, i) => windowMetrics(c, l, s.asOf - (3 - i) * P.primaryMs, s.asOf - (2 - i) * P.primaryMs));
    const ready = periods.every(w => w.state === 'observed'), sold = periods.map(w => w.grossSoldRaw === null ? null : BigInt(w.grossSoldRaw));
    const slowing = ready && sold[0] > 0n && sold.slice(1).every((x, i) => sold[i] > 0n && x * BigInt(P.decayDenominator) <= sold[i] * BigInt(P.decayNumerator));
    const demandCollapse = !ready || periods[0].marketBuyUsd === null || periods[0].marketBuyUsd <= 0 || periods[2].marketBuyUsd === null || periods[2].marketBuyUsd < periods[0].marketBuyUsd * P.minDemandRetention || periods[2].marketBuyers < periods[0].marketBuyers * P.minDemandRetention;
    const independentAccumulation = accumulation(c, l, periods), absorptionEvidence = market(c, periods, independentAccumulation), remainingInventory = inventory(c, l), whaleRetention = retention(c, l);
    const anchorInventory = l.anchorAt !== null ? controlled(c, l.positions(l.anchorAt)) : null;
    const lowInventory = anchorInventory !== null && anchorInventory > 0n && remainingInventory.verifiedSellableRaw !== null && uint(remainingInventory.verifiedSellableRaw) * BigInt(P.maxSellableFractionForExhaustionDenominator) <= anchorInventory * BigInt(P.maxSellableFractionForExhaustionNumerator);
    const conditions = [], reasons = [], current = periods[2];
    if (current.state === 'observed' && sold[2] > 0n)
        conditions.push('ACTIVE DISTRIBUTION');
    if (absorptionEvidence.supported)
        conditions.push('ABSORBING SUPPLY');
    if (slowing)
        conditions.push('DISTRIBUTION SLOWING');
    if (slowing && lowInventory && !demandCollapse && independentAccumulation.supported && absorptionEvidence.priceReturnPct !== null && absorptionEvidence.priceReturnPct >= 100 * (P.priceHoldingMin - 1) && absorptionEvidence.liquidityRatio !== null && absorptionEvidence.liquidityRatio >= P.liquidityHoldingMin)
        conditions.push('POSSIBLE EXHAUSTION');
    if (independentAccumulation.supported)
        conditions.push('INDEPENDENT ACCUMULATION');
    if (independentAccumulation.supported && absorptionEvidence.currentPriceUsd >= absorptionEvidence.consolidationHigh * P.minExpansionMultiple && absorptionEvidence.consolidationHigh !== null && absorptionEvidence.volumeAcceleration >= P.minVolumeAcceleration)
        conditions.push('EXPANSION');
    let priorValid = previous === null;
    if (previous) {
        priorValid = previous.version === VERSION && previous.synthetic === s.synthetic && previous.baseDecimals === s.baseDecimals && previous.quoteDecimals === s.quoteDecimals && previous.activate === false && previous.mint === s.mint && previous.pool === s.pool && previous.quoteMint === s.quoteMint && Number.isSafeInteger(previous.observedAt) && previous.observedAt < s.asOf && ['ABSORBING SUPPLY', 'POSSIBLE EXHAUSTION', 'INDEPENDENT ACCUMULATION', 'EXPANSION'].includes(previous.primaryState) && money(previous.absorptionEvidence?.currentPriceUsd) && previous.absorptionEvidence.currentPriceUsd > 0 && money(previous.absorptionEvidence?.currentLiquidityUsd) && previous.absorptionEvidence.currentLiquidityUsd > 0;
        if (priorValid && absorptionEvidence.currentPriceUsd !== null && (absorptionEvidence.currentPriceUsd < previous.absorptionEvidence.currentPriceUsd * P.failurePriceMultiple || absorptionEvidence.currentLiquidityUsd < previous.absorptionEvidence.currentLiquidityUsd * P.failureLiquidityMultiple))
            conditions.push('FAILED RECOVERY');
    }
    const gaps = [];
    if (!ready)
        gaps.push('incomplete_equal_trade_or_attribution_windows');
    if (l.issues.length)
        gaps.push(...l.issues);
    if (remainingInventory.raw === null)
        gaps.push('controlled_inventory_unknown');
    if (independentAccumulation.state !== 'observed')
        gaps.push('accumulation_coverage_incomplete');
    if (absorptionEvidence.currentPriceUsd === null)
        gaps.push('current_market_missing_or_stale');
    if (!priorValid)
        gaps.push('invalid_prior_detection');
    if (absorptionEvidence.liquidityRatio !== null && absorptionEvidence.liquidityRatio < P.liquidityHoldingMin)
        reasons.push('liquidity_deterioration_invalidates_absorption');
    if (!lowInventory)
        reasons.push('substantial_or_unknown_sellable_inventory_prevents_exhaustion_claim');
    if (demandCollapse)
        reasons.push('declining_or_unpriced_demand_prevents_exhaustion_claim');
    if (slowing)
        reasons.push('three_equal_windows_show_lower_confirmed_gross_distribution');
    if (independentAccumulation.knownDependenceLinks)
        reasons.push('shared_funding_or_synchrony_is_dependence_evidence_not_common_ownership');
    // A genuine source result is not promoted through an unpublished/unpinned adapter.
    const promote = s.synthetic && priorValid && !l.issues.length;
    if (!s.synthetic) {
        gaps.push('A_source_contract_not_pinned');
        reasons.push('supplied_observations_not_independently_authenticated');
    }
    const priority = ['FAILED RECOVERY', 'EXPANSION', 'POSSIBLE EXHAUSTION', 'ABSORBING SUPPLY', 'INDEPENDENT ACCUMULATION', 'DISTRIBUTION SLOWING', 'ACTIVE DISTRIBUTION'];
    const primaryState = promote ? priority.find(x => conditions.includes(x)) ?? 'INSUFFICIENT EVIDENCE' : 'INSUFFICIENT EVIDENCE';
    return { version: VERSION, mint: s.mint, pool: s.pool, quoteMint: s.quoteMint, baseDecimals: s.baseDecimals, quoteDecimals: s.quoteDecimals, primaryState, secondaryStates: promote ? conditions.filter(x => x !== primaryState) : [], distributionVelocity, distributionTrend: { windows: periods, slowing, lowRemainingVerifiedSellableInventory: lowInventory, accelerationRatios: ready ? sold.slice(1).map((x, i) => ratio(x, sold[i])) : null, demandCollapse, interpretation: slowing ? 'lower observed gross selling, not proof supply is exhausted' : 'no supported persistent deceleration' }, remainingInventory, independentAccumulation, whaleRetention, absorptionEvidence, signalReasons: reasons, invalidationConditions: invalidations(), dataCoverage: { valid: true, gaps, tradeInstructions: s.trades.length, transferInstructions: s.transfers.length, marketPoints: s.market.length, scope: 'selected pool plus declared controlled account set', completeGlobalUniverse: false }, evidenceConfidence: { state: s.synthetic ? 'synthetic_test_only' : 'supplied_unverified_adapter', sourceContract: s.sourceContract.name, sourceCommit: null, signalStrength: 'condition-specific predicates only; no scalar score', probability: null }, observedAt: s.asOf, synthetic: s.synthetic, evidence: s.evidence.map(({ id, kind, source, bodySha256, receivedAt, sourceAt, mint, pool, quoteMint }) => ({ id, kind, source, bodySha256, receivedAt, sourceAt, mint, pool, quoteMint })), activate: false, genuineProspectiveSamples: 0, limitations: [...limits] };
}
