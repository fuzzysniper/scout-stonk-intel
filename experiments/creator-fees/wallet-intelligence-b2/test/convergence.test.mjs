import test from 'node:test';
import assert from 'node:assert/strict';
import { history, addTx, swap, reconcile, receipt, START, baseMint, pool, key } from '../fixtures.mjs';
import { evaluateWallet } from '../quality.mjs';
import { evaluateConvergence } from '../convergence.mjs';
import { STONK, PROGRAM_2022 } from '../policy.mjs';
const clear = s => { s.transactions = []; s.fx = []; s.evidence = s.evidence.filter(e => !/^(tx_|q_|fee_)/.test(e.id)); return s; };
function panel() {
    const anchor = clear(history({ outcomes: Array(8).fill(null) })), peers = [101, 102].map(n => clear(history({ wallet: key(n), outcomes: Array(8).fill(null) })));
    addTx(anchor, [swap(2, 'buy')], { at: START + 1800000 });
    addTx(anchor, [swap(3, 'buy')], { at: START + 1860000 });
    addTx(anchor, [swap(2, 'sell', '100000000', '20000000000')], { at: START + 3600000 });
    addTx(anchor, [swap(3, 'sell', '100000000', '5000000000')], { at: START + 3660000 });
    reconcile(anchor);
    const positions = evaluateWallet(anchor).positions;
    const cases = [2, 3].map((i, k) => ({ id: 'case_' + k, role: 'entry', selection: 'retained', anchorWallet: anchor.wallet, mint: baseMint(i), pool: pool(i), quoteMint: STONK, entryAt: START + 1800000 + k * 60000, decisionAt: START + 2700000 + k * 60000 + 1000, selectedAt: START + 1700000, positionId: positions[k].id, expectedWallets: peers.map(s => s.wallet), pre: { ageMs: 86400000, marketCapUsd: 100000, liquidityUsd: 30000, drawdown: .7, knownAt: START + 1700000 } }));
    for (const s of peers) {
        addTx(s, [swap(2, 'buy')], { at: START + 1900000 });
        addTx(s, [swap(3, 'buy')], { at: START + 1920000 });
        reconcile(s);
        s.retainedWindows = cases.map((c, i) => ({ start: c.entryAt - 900000, end: c.entryAt + 900000, complete: true, knownAt: c.decisionAt, evidenceIds: receipt(s, 'retained_' + i, 'coverage', c.entryAt + 900000, c.decisionAt) }));
    }
    return { version: 'wallet-convergence-b/1', synthetic: true, asOf: anchor.asOf, cases, histories: [anchor, ...peers] };
}
test('same independent-looking wallets can overlap winners AND losers; no skill prediction', () => {
    const r = evaluateConvergence(panel());
    assert.equal(r.rows.length, 2);
    assert.equal(r.rows[0].outcome, 'win');
    assert.equal(r.rows[1].outcome, 'loss');
    assert.equal(r.groups.win.meanObservedIndependentOverlap, 2);
    assert.equal(r.groups.loss.meanObservedIndependentOverlap, 2);
    assert.equal(r.overlap[0].observedJaccard, 1);
    assert.equal(r.finding, 'EXPLORATORY_ASSOCIATION_ONLY');
    assert.equal(r.genuineValidatedCases, 0);
});
test('unknown Token-2022 extensions or later unit verification cannot certify retained overlap', () => {
    const p = panel(), a = p.histories[1].assets.find(a => a.mint === p.cases[0].mint);
    a.program = PROGRAM_2022;
    a.extensionsVerified = false;
    let r = evaluateConvergence(p);
    assert.equal(r.rows[0].independentLookingWallets.length, 1);
    assert.equal(r.rows[0].completePeerCoverage, false);
    a.extensionsVerified = true;
    a.knownAt = p.asOf;
    r = evaluateConvergence(p);
    assert.equal(r.rows[0].independentLookingWallets.length, 1);
    assert.equal(r.rows[0].completePeerCoverage, false);
});
test('matched controls use retained pre-entry features and clocks, not later success', () => {
    const p = panel();
    p.cases[1].role = 'control';
    p.cases[1].controlFor = 'case_0';
    let r = evaluateConvergence(p);
    assert.equal(r.rows[1].controlMatched, true);
    assert.equal(r.groups.matched_control.cases, 1);
    p.cases[1].pre.knownAt = p.asOf;
    r = evaluateConvergence(p);
    assert.equal(r.rows[1].controlMatched, false);
    assert.equal(r.unmatchedControls, 1);
    assert.equal(r.rows.length, 2);
});
test('retrospective control selection cannot become prospective; out-of-bounds matches remain unmatched', () => {
    const p = panel();
    p.cases[1].role = 'control';
    p.cases[1].controlFor = 'case_0';
    p.cases[1].selection = 'retrospective';
    p.cases[1].selectedAt = p.asOf;
    assert.equal(evaluateConvergence(p).rows[1].controlMatched, false);
    p.cases[1].selection = 'retained';
    p.cases[1].selectedAt = p.cases[0].selectedAt;
    p.cases[1].pre.liquidityUsd = 1000;
    assert.equal(evaluateConvergence(p).rows[1].controlMatched, false);
});
test('shared funding excludes independent overlap but never proves common ownership', () => {
    const p = panel();
    for (const s of p.histories.slice(1))
        s.relationship.links = [{ wallet: key(900), kind: 'shared_funder' }];
    const r = evaluateConvergence(p);
    assert.deepEqual(r.rows[0].independentLookingWallets, []);
    assert.equal(r.rows[0].noCommonOwnershipClaim, true);
    assert.equal(r.rows[0].observations[0].knownDependence, true);
});
test('common router/infrastructure or fee-distribution link is not a common-owner classifier', () => {
    const p = panel();
    for (const s of p.histories.slice(1))
        s.relationship.links = [{ wallet: key(900), kind: 'shared_infrastructure' }, { wallet: key(901), kind: 'fee_distribution' }];
    const r = evaluateConvergence(p);
    assert.equal(r.rows[0].independentLookingWallets.length, 2);
    assert.equal(r.rows[0].observations[0].knownDependence, false);
    assert.equal(r.rows[0].observations[0].sharedInfrastructureIsOwnershipEvidence, false);
});
for (const role of ['router', 'exchange', 'lp', 'bot', 'fee_recipient', 'launch_linked', 'suspected_insider', 'ambiguous'])
    test('exclude role from independent-looking convergence: ' + role, () => {
        const p = panel();
        p.histories[1].relationship.role = role;
        assert.equal(evaluateConvergence(p).rows[0].independentLookingWallets.length, 1);
    });
test('history fetched after the fact without retained window proof is not point-in-time overlap', () => {
    const p = panel();
    delete p.histories[1].retainedWindows;
    const r = evaluateConvergence(p);
    assert.equal(r.rows[0].independentLookingWallets.length, 1);
    assert.equal(r.rows[0].completePeerCoverage, false);
    assert.equal(r.groups.win.meanObservedIndependentOverlap, null);
    assert.equal(r.missingPeerObservations, 2);
});
test('late receipt cannot prove detection before the case decision', () => {
    const p = panel(), s = p.histories[1], tx = s.transactions[0];
    tx.knownAt = s.asOf;
    s.evidence.find(e => e.id === tx.evidenceIds[0]).receivedAt = s.asOf;
    const r = evaluateConvergence(p);
    assert.equal(r.rows[0].observations[0].pointInTime, false);
    assert.equal(r.rows[0].independentLookingWallets.length, 1);
});
test('missing/corrupt wallet data and vanished outcomes are retained, not favorable survivor selection', () => {
    const p = panel();
    p.histories.pop();
    p.histories[0].coverage.closedAccountsComplete = false;
    const r = evaluateConvergence(p);
    assert.equal(r.rows.length, 2);
    assert.equal(r.rows[0].outcome, 'unknown');
    assert.equal(r.rows[0].absentWallets.length, 1);
    assert.equal(r.groups.unknown.cases, 2);
    assert.equal(r.missingPeerObservations, 2);
});
test('transfer-only accumulation cannot become a bought/retained coaccumulator', () => {
    const p = panel(), s = p.histories[1];
    for (const t of s.transactions) {
        const a = t.actions[0];
        t.actions = [{ kind: 'transfer', index: 0, from: key(800), to: a.account, mint: a.mint, raw: a.baseRaw }];
    }
    reconcile(s);
    const r = evaluateConvergence(p);
    assert.equal(r.rows[0].observations[0].boughtRaw, '0');
    assert.equal(r.rows[0].observations[0].retainedPurchaseLowerBoundRaw, '0');
    assert.equal(r.rows[0].independentLookingWallets.length, 1);
});
test('churn and transfers out invalidate retention while later exits cannot rewrite prior cutoff', () => {
    const p = panel(), s = p.histories[1];
    addTx(s, [swap(2, 'sell', '100000000', '20000000000')], { at: START + 2000000 });
    reconcile(s);
    let r = evaluateConvergence(p);
    assert.equal(r.rows[0].independentLookingWallets.length, 1);
    const later = panel();
    addTx(later.histories[1], [swap(2, 'sell', '100000000', '20000000000')], { at: START + 4000000 });
    reconcile(later.histories[1]);
    r = evaluateConvergence(later);
    assert.equal(r.rows[0].independentLookingWallets.length, 2);
});
test('different-pool buys cannot inflate retained purchases in the selected pool', () => {
    const p = panel(), s = p.histories[1];
    addTx(s, [swap(2, 'sell')], { at: START + 2000000 });
    const a = swap(2, 'buy');
    a.pool = key(888);
    addTx(s, [a], { at: START + 2100000 });
    reconcile(s);
    const r = evaluateConvergence(p);
    assert.equal(r.rows[0].observations[0].otherPoolBoughtRaw, '100000000');
    assert.equal(r.rows[0].observations[0].retainedPurchaseLowerBoundRaw, '0');
    assert.equal(r.rows[0].independentLookingWallets.length, 1);
});
test('duplicate mint across pools and fake prospective selection fail closed', () => {
    const p = panel();
    p.cases[1].mint = p.cases[0].mint;
    p.cases[1].pool = key(998);
    assert.equal(evaluateConvergence(p).state, 'INSUFFICIENT EVIDENCE');
    const q = panel();
    q.cases[0].selectedAt = q.asOf;
    assert.equal(evaluateConvergence(q).reason, 'FUTURE_SELECTION');
});
