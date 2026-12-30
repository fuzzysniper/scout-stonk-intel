import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { history, START } from '../fixtures.mjs';
import { evaluateWallet } from '../quality.mjs';
import { walletCase } from '../case-wallet.mjs';
import { retainedStonk, verifyRetainedStonk } from '../retained-stonk.mjs';
import { STONK } from '../policy.mjs';
test('quality exposes denominators, outlier concentration and removal sensitivity without a skill score', () => {
    const r = evaluateWallet(history()), q = r.quality.windows[30];
    assert.equal(q.winRateObserved, 2 / 3);
    assert.equal(q.profitFactor, 23.6 / 10.2);
    assert.equal(q.realizedClosedPnlDrawdownUsd, 10.2);
    assert.equal(q.sumModelledNetUsd.approximate, 13.4);
    assert.equal(q.excludedLargestWinners[1].sumNetUsd.approximate, -6.4);
    assert.equal(q.excludedLargestWinners[3].remainingValued, 1);
    assert.equal(q.windowComplete, false);
    assert.equal(q.availableClosedTrades, 3);
    assert.equal(q.observedSizeBuckets.up_to_100.positions, 3);
    assert.equal(q.observedSizeBuckets.over_500.meanNetReturnPct, null);
    assert.equal(r.quality.predictiveEdge, 'NOT_ESTABLISHED');
    assert.equal(r.quality.genuineValidatedPositions, 0);
});
test('30/50/100 windows are chronological closed trades, never substituted with the best priced survivors', () => {
    const s = history({ outcomes: Array.from({ length: 100 }, (_, i) => i % 3 ? .5 : 2) });
    s.transactions.at(-2).actions[0].fxId = null;
    const r = evaluateWallet(s);
    for (const n of [30, 50, 100]) {
        const w = r.quality.windows[n];
        assert.equal(w.selectedClosedTrades, n);
        assert.equal(w.unknownClosedTrades, 1);
        assert.equal(w.valuedClosedTrades, n - 1);
        assert.equal(w.selectedIds.at(-1), r.positions.at(-1).id);
        assert.equal(w.windowComplete, true);
        assert.equal(w.realizedClosedPnlDrawdownUsd, null);
    }
    assert.equal(r.quality.windows[30].selectedIds[0], r.positions[70].id);
});
test('undefined profit factor is not infinity; all-win and all-loss windows remain descriptive', () => {
    let q = evaluateWallet(history({ outcomes: [2, 2] })).quality.windows[30];
    assert.equal(q.profitFactor, null);
    assert.equal(q.profitFactorStatus, 'no_observed_losses_ratio_undefined');
    q = evaluateWallet(history({ outcomes: [.1, .1] })).quality.windows[30];
    assert.equal(q.profitFactor, 0);
    assert.equal(q.profitConcentration.largestWinnerShare, null);
    assert.equal(q.winRateObserved, 0);
});
test('position size sensitivity reports actual cash at risk; no linear execution assumption', () => {
    const s = history();
    for (const t of s.transactions)
        if (t.actions[0].mint === s.assets.at(-1).mint)
            t.actions[0].quoteRaw = (BigInt(t.actions[0].quoteRaw) * 50n).toString();
    const q = evaluateWallet(s).quality.windows[30];
    assert.equal(q.observedSizeBuckets.over_500.positions, 1);
    assert.notEqual(q.capitalWeightedNetReturnPct, q.equalPositionMeanNetReturnPct);
    assert.match(q.sizeSensitivityBasis, /not scalable/);
});
test('entry timing uses prior observed peak, never later ATH; detection lead requires original retained receipts', () => {
    const s = history({ outcomes: [2] });
    let p = evaluateWallet(s).positions[0];
    assert.equal(p.timing.entryAfterLaunchMs, 4200000);
    assert.equal(p.timing.entryVsPriorObservedPeakPct, -50);
    assert.equal(p.timing.expansion[0].observedLeadMs, 119000);
    s.tokenHistory[0].prices[1].usdAtomsPerUnit = '999999999999999999';
    p = evaluateWallet(s).positions[0];
    assert.equal(p.timing.entryVsPriorObservedPeakPct, -50);
    const buy = s.transactions[0];
    buy.knownAt = START + 1000000;
    s.evidence.find(e => e.id === buy.evidenceIds[0]).receivedAt = buy.knownAt;
    p = evaluateWallet(s).positions[0];
    assert.equal(p.timing.expansion[0].receiptPredatesExpansion, false);
    assert.equal(p.timing.expansion[0].observedLeadMs, null);
});
test('incomplete universe cannot report a drawdown or aggregate return as fully reconstructed', () => {
    const s = history();
    s.coverage.gaps = ['TOKEN_ACCOUNT_HISTORY_UNAVAILABLE'];
    const r = evaluateWallet(s);
    assert.equal(r.quality.windows[50].selectedClosedTrades, 3);
    assert.equal(r.quality.windows[50].unknownClosedTrades, 3);
    assert.equal(r.quality.windows[50].sumModelledNetUsd, null);
    assert.equal(r.quality.aggregateModelledRealizedLessUnallocatedFeesUsd, null);
    assert.equal(r.state, 'incomplete_history');
});
test('genuine marker alone never validates supplied wallet history or implies forward skill', () => {
    const s = history({ synthetic: false });
    const r = evaluateWallet(s);
    assert.equal(r.sourceConfidence, 'unverified_adapter');
    assert.equal(r.quality.genuineValidatedPositions, 0);
    assert.equal(r.activate, false);
});
test('first research wallet hypotheses are not replaced by the synthetic demonstration', () => {
    const r = walletCase();
    assert.equal(r.hypotheses.closedPositions, 50);
    assert.equal(r.hypotheses.approximateWinRate, .22);
    assert.equal(r.genuineReconstructedPositions, 0);
    assert.equal(r.correctedWinRate, null);
    assert.equal(r.correctedAggregatePerformance, null);
    assert.equal(r.providerRequestsMade, 0);
    assert.equal(r.finding, 'NOT_REPRODUCED_INSUFFICIENT_EVIDENCE');
});
test('STONK units are independently rechecked against retained original registry bytes, not a ticker guess', () => {
    const r = retainedStonk();
    assert.equal(r.mint, STONK);
    assert.equal(r.decimals, 9);
    assert.equal(r.symbolAmbiguous, true);
    assert.equal(r.current, false);
    assert.equal(r.quoteIsSOL, false);
    assert.equal(r.conversionToUSD, null);
    assert.equal(r.requestsMade, 0);
    const bytes = fs.readFileSync('docs/evidence/pair-reward-audit-2026-10-14.json');
    const corrupt = Buffer.from(bytes);
    corrupt[0] ^= 1;
    assert.throws(() => verifyRetainedStonk(corrupt), /RETAINED_DOCUMENT/);
});
