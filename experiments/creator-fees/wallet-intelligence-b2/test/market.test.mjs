import test from 'node:test';
import assert from 'node:assert/strict';
import { fixture, rebalance, key, NOW } from '../../second-wave-v2/fixtures.mjs';
import { evaluateIntelligence } from '../../private-preview/lib/wave-intelligence.mjs';
import { evaluateMarketLayers } from '../market-layers.mjs';
function sale(s, buyer, quantity, ts, id) {
    const template = s.trades.find(t => t.wallet === buyer), price = 'extra_' + id;
    s.evidence.push({ ...s.evidence.find(e => e.kind === 'market' && e.pool === s.pool), id: price, sourceAt: ts });
    s.trades.push({ ...template, side: 'sell', baseRaw: String(quantity * 1e6), quoteRaw: '1000000000', usd: quantity * 3, ts, slot: 100000 + Math.floor((ts - s.start) / 1000), signature: key(id, 64), index: 0, usdEvidenceIds: [price] });
    s.trades.sort((a, b) => a.ts - b.ts);
    rebalance(s);
}
test('B2 layering leaves every parent classification, threshold and field unchanged', () => {
    const s = fixture(), original = JSON.stringify(s), r = evaluateMarketLayers(s);
    assert.deepEqual(r.parent, evaluateIntelligence(s));
    assert.equal(JSON.stringify(s), original);
    assert.equal(r.overallMarketSellers.rawDecline, true);
    assert.equal(r.overallMarketSellers.breadthDecline, false);
    assert.equal(r.overallMarketSellers.state, 'SELL_VOLUME_DECLINING');
    assert.equal(r.launchLinkedDistribution.exhaustionProven, false);
});
test('SYNTHETIC WOFL-like whale exit while launcher inactive is active market distribution, not exhausted supply', () => {
    const s = fixture();
    s.trades = s.trades.filter(t => t.side !== 'sell');
    const whale = s.actors[1].wallet;
    sale(s, whale, 1300, NOW - 1000, 900);
    const r = evaluateMarketLayers(s);
    assert.equal(r.launchLinkedDistribution.state, 'INACTIVE_IN_COVERED_WINDOW');
    assert.equal(r.overallMarketSellers.state, 'ACTIVE_MARKET_SELLING');
    assert.equal(r.largeHolderExits.find(e => e.wallet === whale).endingRaw, '0');
    assert.ok(r.conflicts.includes('LAUNCH_DISTRIBUTOR_INACTIVE_WHILE_OTHER_LARGE_HOLDER_SELLS'));
    assert.equal(r.genuineValidatedCases, 0);
});
test('falling broad selling with retained independent demand is possible pressure exhaustion, never proof of no inventory', () => {
    const s = fixture();
    s.checkpoints[0].balances[1].raw = '1000000000';
    s.checkpoints[0].balances[1].sellableRaw = '1000000000';
    s.checkpoints[0].balances[2].raw = '1000000000';
    s.checkpoints[0].balances[2].sellableRaw = '1000000000';
    sale(s, s.actors[1].wallet, 100, NOW - 2500000, 901);
    sale(s, s.actors[2].wallet, 100, NOW - 2450000, 902);
    sale(s, s.actors[1].wallet, 50, NOW - 1600000, 903);
    const r = evaluateMarketLayers(s);
    assert.deepEqual(r.overallMarketSellers.windows.map(w => w.sellerWallets), [3, 2, 1]);
    assert.equal(r.overallMarketSellers.state, 'POSSIBLE_SELL_PRESSURE_EXHAUSTION');
    assert.equal(r.overallMarketSellers.fullMarketInventoryKnown, false);
    assert.equal(r.overallMarketSellers.exhaustionProven, false);
});
test('declining demand and unpriced sales cannot masquerade as overall seller exhaustion', () => {
    const s = fixture();
    for (const t of s.trades)
        if (t.side === 'buy' && t.ts >= NOW - 900000)
            t.usd = 1;
    let r = evaluateMarketLayers(s);
    assert.ok(r.conflicts.includes('SELLING_DECLINE_WITH_DEMAND_COLLAPSE'));
    assert.notEqual(r.overallMarketSellers.state, 'POSSIBLE_SELL_PRESSURE_EXHAUSTION');
    for (const t of s.trades)
        t.usd = null;
    r = evaluateMarketLayers(s);
    assert.equal(r.overallMarketSellers.usdDecline, false);
});
test('large-holder transfer alone is not a confirmed market exit', () => {
    const s = fixture(), whale = s.actors[1].wallet;
    s.transfers.push({ ...s.transfers.at(-1), kind: 'transfer', from: whale, to: key(777), raw: '1300000000', ts: NOW - 1, slot: 999999, signature: key(904, 64), evidenceIds: ['transaction'] });
    rebalance(s);
    const r = evaluateMarketLayers(s), row = r.largeHolderExits.find(e => e.wallet === whale);
    assert.equal(row.confirmedSoldRaw, '0');
    assert.equal(row.state, 'TRANSFER_ONLY_NOT_SALE');
});
test('inventory replenishment and simultaneous accumulation remain explicit contradictions', () => {
    const s = fixture();
    sale(s, s.actors[1].wallet, 100, NOW - 1000, 905);
    const r = evaluateMarketLayers(s);
    assert.ok(r.conflicts.includes('ACCUMULATION_COEXISTS_WITH_LARGE_HOLDER_SELLING'));
    assert.equal(r.largeHolderExits.find(e => e.wallet === s.actors[1].wallet).state, 'SELLING_WITH_REPLENISHMENT_OR_BUYING');
});
test('missing market history is unknown; complete zero trades is a distinct observation', () => {
    const s = fixture();
    s.coverage.find(c => c.channel === 'trades').complete = false;
    assert.equal(evaluateMarketLayers(s).overallMarketSellers.state, 'UNKNOWN');
    const zero = fixture();
    zero.trades = [];
    rebalance(zero);
    assert.equal(evaluateMarketLayers(zero).overallMarketSellers.state, 'NO_SELLS_IN_COVERED_WINDOW');
    assert.equal(evaluateMarketLayers(zero).launchLinkedDistribution.state, 'INACTIVE_IN_COVERED_WINDOW');
});
test('invalid and supplied-unverified genuine snapshots do not change parent source HOLD', () => {
    assert.equal(evaluateMarketLayers(null).state, 'INSUFFICIENT EVIDENCE');
    const s = fixture({ synthetic: false }), r = evaluateMarketLayers(s);
    assert.equal(r.parent.primaryState, 'INSUFFICIENT EVIDENCE');
    assert.equal(r.sourceConfidence, 'supplied_unverified_adapter');
    assert.equal(r.activate, false);
});
