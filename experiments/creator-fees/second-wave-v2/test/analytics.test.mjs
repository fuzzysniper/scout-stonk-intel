import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluateIntelligence } from '../../private-preview/lib/wave-intelligence.mjs';
import { INTELLIGENCE_STATES, WOFL } from '../../private-preview/lib/wave-intelligence-policy.mjs';
import { fixture, rebalance, key, NOW } from '../fixtures.mjs';
const run = evaluateIntelligence, edit = f => { const s = fixture(); f(s); return s; };
const classifications = r => [r.primaryState, ...r.secondaryStates];
const lastSells = s => s.trades.filter(t => t.side === 'sell');
test('simultaneous distribution/absorption/accumulation; exact inventory and no probabilities', () => { const s = fixture(), before = JSON.stringify(s), r = run(s); assert.equal(r.primaryState, 'ABSORBING SUPPLY'); assert.ok(r.secondaryStates.includes('ACTIVE DISTRIBUTION')); assert.ok(r.secondaryStates.includes('INDEPENDENT ACCUMULATION')); assert.equal(r.remainingInventory.raw, '97900000000'); assert.equal(r.distributionVelocity['1h'].grossSoldRaw, '2100000000'); assert.equal(r.distributionVelocity['1h'].usdProceeds, 6300); assert.equal(r.distributionVelocity['1h'].distributionTransactions, 3); assert.equal(r.distributionVelocity['15m'].startingControlledRaw, '98300000000'); assert.equal(r.evidenceConfidence.state, 'synthetic_test_only'); assert.equal(r.evidenceConfidence.probability, null); assert.equal(r.activate, false); assert.equal(JSON.stringify(s), before); assert.deepEqual(run(s), r); });
test('pool withdrawal alone is neither buy nor distribution; known sellable inventory can be unavailable', () => { const s = fixture(); s.trades = s.trades.filter(t => t.side === 'buy'); rebalance(s); const r = run(s); assert.equal(r.remainingInventory.raw, '100000000000'); assert.equal(r.distributionVelocity['1h'].grossSoldRaw, '0'); assert.equal(r.independentAccumulation.netBoughtRaw, '5200000000'); s.checkpoints.at(-1).balances.at(-1).sellableRaw = null; assert.equal(run(s).remainingInventory.verifiedSellableRaw, null); });
test('runway reports distinct constant-rate scenarios, and zero rate is null not infinite', () => { const r = run(fixture()); assert.equal(r.distributionVelocity['5m'].inventoryRunwayMs, null); assert.equal(r.distributionVelocity['5m'].runwayReason, 'zero_observed_rate'); assert.equal(r.distributionVelocity['15m'].inventoryRunwayMs, 97900 / 400 * 900000); assert.notEqual(r.distributionVelocity['15m'].inventoryRunwayMs, r.distributionVelocity['1h'].inventoryRunwayMs); assert.match(r.limitations.join(' '), /not.*guarantee|constant-rate scenario/); });
for (const [label, mutate, code] of [
    ['wrong profile', s => s.version = 'wave-v1', 'unreconciled_contract'], ['fabricated A pin', s => s.sourceContract.commit = 'f'.repeat(40), 'unreconciled_contract'],
    ['wrong mint receipt', s => s.evidence[0].mint = key(88), 'receipt_identity_clock'], ['wrong pool trade', s => s.trades[0].pool = key(888), 'trade_identity_order'], ['wrong quote', s => s.quoteMint = s.mint, 'identity_clock'],
    ['future receipt', s => s.evidence[0].receivedAt++, 'receipt_identity_clock'], ['future fact', s => s.market.at(-1).knownAt++, 'fact_receipt'], ['u64 overflow', s => s.trades[0].baseRaw = '18446744073709551616', 'raw_overflow'],
    ['nonfinite amount', s => s.trades[0].usd = Infinity, 'nonfinite'], ['negative raw', s => s.transfers[0].raw = '-1', 'raw_units'], ['duplicate instruction', s => s.trades.splice(1, 0, { ...s.trades[0] }), 'duplicate_instruction'],
    ['trade and transfer overlap', s => { s.transfers[0].signature = s.trades[0].signature; s.transfers[0].index = s.trades[0].index; s.transfers[0].ts = s.trades[0].ts; }, 'duplicate_instruction'],
    ['same transaction different clock', s => { s.trades[1].signature = s.trades[0].signature; s.trades[1].index = 1; }, 'transaction_conflict'],
    ['USD missing pricing proof', s => s.trades[0].usdPricing = 'assumed_dollar_peg', 'unverified_pricing'], ['USD future conversion', s => s.evidence.find(e => e.id === s.trades[0].usdEvidenceIds[0]).sourceAt = NOW, 'price_clock'],
    ['duplicate account', s => s.accounts.push(s.accounts[0]), 'account_identity'], ['false complete checkpoint', s => s.checkpoints[0].balances.pop(), 'checkpoint_coverage'], ['bad withdrawal source', s => s.transfers[0].from = s.accounts[0].address, 'fact_provenance'],
    ['reversed event order', s => s.trades.reverse(), 'trade_identity_order'], ['stale supply', s => s.supply.at = NOW - 60001, 'supply_clock'], ['unbounded input', s => s.market[0].priceUsd = 1e50, 'market_point']
])
    test('fail closed: ' + label, () => { const r = run(edit(mutate)); assert.equal(r.primaryState, 'INSUFFICIENT EVIDENCE'); assert.deepEqual(r.dataCoverage.gaps, [code]); assert.equal(r.activate, false); });
test('getter input never executes and cannot escape categorical failure', () => { let calls = 0; const s = fixture(); Object.defineProperty(s, 'asOf', { get() { calls++; throw Error('sensitive'); } }); assert.equal(run(s).primaryState, 'INSUFFICIENT EVIDENCE'); assert.equal(calls, 0); });
test('reported genuine WOFL remains unverified while adapter is pending, never a synthetic live result', () => { const r = run(fixture({ mint: WOFL, synthetic: false })); assert.equal(r.primaryState, 'INSUFFICIENT EVIDENCE'); assert.equal(r.evidenceConfidence.state, 'supplied_unverified_adapter'); assert.equal(r.genuineProspectiveSamples, 0); assert.ok(r.dataCoverage.gaps.includes('A_source_contract_not_pinned')); });
test('all eight classifications reachable under explicitly synthetic evidence', () => {
    const states = new Set([run(fixture()).primaryState]);
    const depleted = fixture();
    depleted.checkpoints[0].balances[0].raw = '0';
    depleted.checkpoints[0].balances[0].sellableRaw = '0';
    depleted.checkpoints[0].balances.at(-1).raw = '3000000000';
    depleted.checkpoints[0].balances.at(-1).sellableRaw = '3000000000';
    rebalance(depleted);
    states.add(run(depleted).primaryState);
    const ambiguous = s => { for (const a of s.actors.slice(1))
        a.classification = 'ambiguous'; };
    states.add(run(edit(ambiguous)).primaryState);
    const active = edit(s => { ambiguous(s); lastSells(s).forEach((t, i) => { t.baseRaw = String((1000 + i * 500) * 1e6); t.usd = 3000 + i * 1500; }); });
    rebalance(active);
    states.add(run(active).primaryState);
    const absorb = edit(s => lastSells(s).forEach(t => { t.baseRaw = '800000000'; t.usd = 2400; }));
    rebalance(absorb);
    states.add(run(absorb).primaryState);
    const independent = edit(s => s.trades = s.trades.filter(t => t.side === 'buy'));
    rebalance(independent);
    states.add(run(independent).primaryState);
    const expansion = edit(s => { s.market.at(-1).priceUsd = 3.6; for (const t of s.trades)
        if (t.ts >= NOW - 900000 && t.side === 'buy')
            t.usd = 2100; });
    states.add(run(expansion).primaryState);
    const previous = { ...run(fixture()), observedAt: NOW - 900000 };
    const failed = edit(s => s.market.at(-1).priceUsd = 1);
    states.add(run(failed, { previous }).primaryState);
    states.add(run({}).primaryState);
    assert.deepEqual([...states].sort(), [...INTELLIGENCE_STATES].sort());
});
test('missing coverage is unknown while confirmed zero-volume window is zero', () => { const r = run(fixture()); assert.equal(r.distributionVelocity['5m'].grossSoldRaw, '0'); const x = edit(s => s.coverage.find(c => c.channel === 'trades').complete = false); assert.equal(run(x).distributionVelocity['5m'].grossSoldRaw, null); assert.equal(run(x).distributionVelocity['5m'].observedGrossSoldRaw, '0'); assert.equal(run(x).primaryState, 'INSUFFICIENT EVIDENCE'); });
test('inconsistent ending inventory blocks classification and never resets from a later checkpoint', () => { const s = edit(s => s.checkpoints.at(-1).balances[0].raw = '1'); s.checkpoints.at(-1).balances[0].sellableRaw = '1'; const r = run(s); assert.equal(r.primaryState, 'INSUFFICIENT EVIDENCE'); assert.equal(r.remainingInventory.raw, null); assert.ok(r.dataCoverage.gaps.includes('checkpoint_reconciliation_failed')); });
test('unknown movement coverage cannot certify retained buying', () => { const r = run(edit(s => s.coverage.find(c => c.channel === 'movements').complete = false)); assert.equal(r.independentAccumulation.supported, false); assert.equal(r.remainingInventory.raw, null); assert.ok(!classifications(r).includes('INDEPENDENT ACCUMULATION')); });
test('transfer to an otherwise inactive candidate does not become a purchase', () => { const s = fixture(), buyer = s.actors[1].wallet; s.trades = s.trades.filter(t => t.wallet !== buyer); s.transfers.push({ ...s.transfers.at(-1), kind: 'transfer', from: s.actors[0].wallet, to: buyer, raw: '800000000', ts: NOW - 1000, signature: key(700, 64), slot: 999999, evidenceIds: ['transaction'] }); rebalance(s); const m = run(s).independentAccumulation.selected.find(x => x.wallet === buyer); assert.equal(m.boughtRaw, '0'); assert.equal(m.retainedPurchaseLowerBoundRaw, '0'); assert.equal(m.netBoughtRaw, '0'); });
for (const classification of ['suspected_insider', 'exchange', 'router', 'lp', 'bot', 'ambiguous'])
    test(classification + ' is separately excluded, not silently independent', () => { const s = edit(s => { for (const a of s.actors.slice(1))
        a.classification = classification; }); const r = run(s); assert.equal(r.independentAccumulation.supported, false); assert.ok(r.independentAccumulation.excluded.some(a => a.reason === classification)); assert.equal(r.independentAccumulation.netBoughtRaw, '0'); });
test('shared funding is dependence, not evidence the buyers belong to the launcher', () => { const s = edit(s => s.links = [{ kind: 'shared_funder', wallets: [key(77), ...s.actors.slice(1).map(a => a.wallet)], at: NOW, knownAt: NOW, evidenceIds: ['relationship'] }]); const r = run(s); assert.equal(r.independentAccumulation.observedFundingClusters, 1); assert.equal(r.independentAccumulation.unlinkedDistinctFundingClusters, 0); assert.equal(r.independentAccumulation.netBoughtRaw, '0'); assert.equal(r.distributionVelocity['1h'].grossSoldRaw, '2100000000'); assert.match(r.signalReasons.join(' '), /not_common_ownership/); });
test('shared or unknown funding labels never count as verified independent buyers', () => { for (const funding of ['shared', 'unknown']) {
    const r = run(edit(s => s.actors.slice(1).forEach(a => a.funding = funding)));
    assert.equal(r.independentAccumulation.supported, false);
    assert.ok(r.independentAccumulation.excluded.every(x => x.reason === 'launch_linked' || x.reason === 'funding_' + funding));
} });
test('one isolated large purchase cannot manufacture whale convergence or expansion', () => { const s = fixture(), buyer = s.actors[1].wallet; s.trades = s.trades.filter(t => t.side === 'sell'); const t = fixture().trades.find(t => t.wallet === buyer); s.trades.push({ ...t, ts: NOW - 1000, baseRaw: '10000000000', usd: 30000, usdEvidenceIds: ['isolated'], signature: key(600, 64), slot: 999999 }); s.evidence.push({ ...s.evidence.find(e => e.kind === 'market'), id: 'isolated', sourceAt: NOW - 1000 }); s.trades.sort((a, b) => a.ts - b.ts); s.market.at(-1).priceUsd = 8; rebalance(s); const r = run(s); assert.equal(r.independentAccumulation.repeatRetainingBuyers, 0); assert.ok(!classifications(r).includes('EXPANSION')); });
test('declining buying alongside sales is slowing, not exhaustion or absorption', () => { const s = edit(s => { for (const t of s.trades)
    if (t.side === 'buy' && t.ts >= NOW - 900000) {
        t.usd = 1;
        t.baseRaw = '1000000';
    } }); rebalance(s); const r = run(s); assert.equal(r.distributionTrend.slowing, true); assert.equal(r.distributionTrend.demandCollapse, true); assert.ok(!classifications(r).includes('POSSIBLE EXHAUSTION')); });
test('unpriced trades withhold proceeds and market-volume ratios, never fabricate dollars', () => { const s = edit(s => { for (const t of s.trades)
    t.usd = null; }); const r = run(s); assert.equal(r.distributionVelocity['1h'].usdProceeds, null); assert.equal(r.distributionVelocity['1h'].distributionShareOfMarketUsd, null); assert.equal(r.distributionVelocity['1h'].grossSoldRaw, '2100000000'); assert.equal(r.distributionTrend.demandCollapse, true); });
test('higher lows use three sufficiently sampled equal bins, never infer missing lows', () => { const s = fixture(); assert.equal(run(s).absorptionEvidence.higherLows, true); s.market = s.market.filter(m => m.ts < NOW - 900000 || m.ts === NOW); assert.equal(run(s).absorptionEvidence.higherLows, null); });
test('holder growth during collapse is not recovery; source/basis changes disable comparisons', () => { const s = edit(s => { s.market.at(-1).priceUsd = .1; s.market.at(-1).liquidityUsd = 0; s.holders.at(-1).count = 1000; }); const prior = { ...run(fixture()), observedAt: NOW - 900000 }; const r = run(s, { previous: prior }); assert.equal(r.primaryState, 'FAILED RECOVERY'); assert.equal(r.whaleRetention.holderGrowth.change, 900); assert.equal(r.whaleRetention.holderGrowth.independentOwnershipProven, false); s.holders.at(-1).basis = 'sample'; assert.equal(run(s).whaleRetention.holderGrowth, null); });
test('inventory refills are not sold tokens; unknown sellability stays separate from raw inventory', () => { const s = fixture(); s.transfers.push({ ...s.transfers[0], kind: 'transfer', from: key(500), to: s.actors[0].wallet, ts: NOW - 1, slot: 999999, signature: key(456, 64), raw: '5000000000', evidenceIds: ['transaction'] }); rebalance(s); const r = run(s); assert.equal(r.remainingInventory.raw, '102900000000'); assert.equal(r.distributionVelocity['1h'].grossSoldRaw, '2100000000'); });
test('receipt projection removes unknown metadata and caller mutation cannot change later outputs', () => { const s = fixture(); s.evidence[0].privateMetadata = 'SYNTHETIC_ONLY'; const r = run(s), expected = run(s); assert.equal(JSON.stringify(r).includes('SYNTHETIC_ONLY'), false); r.invalidationConditions[0].condition = 'changed'; r.evidence[0].source = 'changed'; assert.deepEqual(run(s), expected); });
test('explicit non-WSOL quote is preserved; no peg or quote-mint substitution', () => { const s = fixture(), quote = '6GmAFSYs4gk3FDao5FzzySQpPZaWsa4rUJHacpMpUNgx'; s.quoteMint = quote; s.quoteDecimals = 6; for (const e of s.evidence)
    e.quoteMint = quote; const r = run(s); assert.equal(r.quoteMint, quote); assert.equal(r.primaryState, 'ABSORBING SUPPLY'); s.evidence[0].quoteMint = fixture().quoteMint; assert.equal(run(s).primaryState, 'INSUFFICIENT EVIDENCE'); });
test('missing quote units cannot be guessed from ticker or stablecoin appearance', () => { const s = fixture(); delete s.quoteDecimals; assert.deepEqual(run(s).dataCoverage.gaps, ['units']); });
test('wrong or future prior, unit drift and nonfinite prior cannot fabricate failure', () => { const s = fixture(), prior = { ...run(s), observedAt: NOW - 900000 }; for (const patch of [{ observedAt: NOW }, { mint: key(22) }, { baseDecimals: 9 }, { quoteDecimals: 18 }, { synthetic: false }, { absorptionEvidence: { currentPriceUsd: Infinity, currentLiquidityUsd: 50000 } }]) {
    const r = run(s, { previous: { ...prior, ...patch } });
    assert.equal(r.primaryState, 'INSUFFICIENT EVIDENCE');
    assert.ok(r.dataCoverage.gaps.includes('invalid_prior_detection'));
} });
test('derived extreme ratios become unknown, not nonfinite JSON masquerading as a measurement', () => { const s = fixture(); s.market.find(x => x.ts === NOW - 900000).priceUsd = Number.MIN_VALUE; const r = run(s); assert.equal(r.absorptionEvidence.priceReturnPct, null); const visit = x => { if (typeof x === 'number')
    assert.ok(Number.isFinite(x));
else if (x && typeof x === 'object')
    Object.values(x).forEach(visit); }; visit(r); });
test('falling sales with abundant controlled inventory means absorption/slowing, not exhaustion', () => { const r = run(fixture()); assert.equal(r.distributionTrend.slowing, true); assert.equal(r.distributionTrend.lowRemainingVerifiedSellableInventory, false); assert.ok(!classifications(r).includes('POSSIBLE EXHAUSTION')); assert.ok(r.signalReasons.includes('substantial_or_unknown_sellable_inventory_prevents_exhaustion_claim')); });
test('absorption aligns buying and selling to the same current window, never 45m vs 15m', () => { const r = run(fixture()); assert.equal(r.independentAccumulation.netBoughtRaw, '5200000000'); assert.equal(r.absorptionEvidence.independentNetBoughtRaw, '2400000000'); assert.equal(r.absorptionEvidence.linkedGrossSoldRaw, '400000000'); assert.equal(r.absorptionEvidence.tokenAbsorptionRatio, 6); assert.equal(r.absorptionEvidence.windowStart, NOW - 900000); assert.equal(r.absorptionEvidence.windowEnd, NOW); const s = fixture(); s.trades = s.trades.filter(t => !(t.side === 'buy' && t.ts >= NOW - 900000)); rebalance(s); const noCurrentBuying = run(s); assert.equal(noCurrentBuying.independentAccumulation.supported, true); assert.equal(noCurrentBuying.absorptionEvidence.independentNetBoughtRaw, '0'); assert.equal(noCurrentBuying.absorptionEvidence.supported, false); });

test('possible exhaustion uses exact raw 30% boundary, never rounds a one-unit excess down', () => {
    const s = fixture();
    s.checkpoints[0].balances[0].raw = '0';
    s.checkpoints[0].balances[0].sellableRaw = '0';
    const pool = s.checkpoints[0].balances.at(-1);
    pool.raw = '3000000000';
    pool.sellableRaw = pool.raw;
    rebalance(s);
    assert.equal(run(s).primaryState, 'POSSIBLE EXHAUSTION');
    pool.raw = '3000000001';
    pool.sellableRaw = pool.raw;
    rebalance(s);
    assert.equal(run(s).distributionTrend.lowRemainingVerifiedSellableInventory, false);
    assert.ok(!classifications(run(s)).includes('POSSIBLE EXHAUSTION'));
});
