import test from 'node:test';
import assert from 'node:assert/strict';
import { history, addTx, swap, reconcile, receipt, START, account, baseMint, pool, key } from '../fixtures.mjs';
import { reconstructWallet } from '../reconstruct.mjs';
import { evaluateWallet } from '../quality.mjs';
import { STONK, WSOL, PROGRAM_2022 } from '../policy.mjs';
const run = reconstructWallet;
const clear = s => { s.transactions = []; s.fx = []; s.evidence = s.evidence.filter(e => !/^(tx_|q_|fee_)/.test(e.id)); return s; };
test('FIFO closed episodes, exact STONK amounts and separately attributed SOL fees', () => {
    const s = history(), original = JSON.stringify(s), r = run(s);
    assert.equal(r.positions.length, 3);
    assert.equal(r.sourceConfidence, 'synthetic_test_only');
    assert.deepEqual(r.positions.map(p => p.modelledRealizedUsd.approximate), [19.8, -10.2, 3.8]);
    assert.equal(r.positions[0].quoteFlows[0].mint, STONK);
    assert.equal(r.positions[0].quoteFlows[0].netQuoteRawBeforeNativeFees, '10000000000');
    assert.equal(r.fees.allTransactionFeeRaw, '6000000');
    assert.equal(r.fees.unit, 'NATIVE_SOL');
    assert.equal(r.genuineValidatedPositions, 0);
    assert.equal(r.activate, false);
    assert.equal(JSON.stringify(s), original);
    assert.deepEqual(run(s), r);
});
test('partial exits and multiple entries preserve exact fractional FIFO basis without rounding', () => {
    const s = history({ outcomes: [null] });
    addTx(s, [swap(0, 'buy', '50000000', '5000000000')], { at: START + 660000 });
    addTx(s, [swap(0, 'sell', '75000000', '12000000000')], { at: START + 720000 });
    reconcile(s);
    let p = run(s).positions[0];
    assert.equal(p.state, 'open');
    assert.equal(p.remainingRaw, '75000000');
    assert.equal(p.modelledRealizedUsd.approximate, 8.825);
    assert.equal(p.unrealized.state, 'unavailable');
    s.marks = [{ mint: baseMint(0), pool: pool(0), quoteMint: STONK, at: s.asOf, knownAt: s.asOf, basis: 'reported_spot_not_fill', usdAtomsPerUnit: '200000000000', evidenceIds: receipt(s, 'mark', 'price', s.asOf) }];
    p = run(s).positions[0];
    assert.equal(p.unrealized.estimatedPnlUsd.approximate, -.125);
    assert.equal(p.unrealized.excludesFutureExitCosts, true);
    addTx(s, [swap(0, 'sell', '75000000', '9000000000')], { at: START + 900000 });
    reconcile(s);
    p = run(s).positions[0];
    assert.equal(p.entries, 2);
    assert.equal(p.exits, 2);
    assert.equal(p.modelledRealizedUsd.approximate, 11.6);
    assert.equal(p.unrealized, null);
});
test('routing is one economic swap, not multiple purchases; per-tx fee allocated once', () => {
    const s = clear(history({ outcomes: [null, null] }));
    const t = addTx(s, [swap(0, 'buy'), swap(1, 'buy', '100000000', '10000000000', STONK, 2)], { at: START + 600000 });
    reconcile(s);
    const r = run(s);
    assert.equal(r.positions.length, 2);
    assert.equal(r.positions[0].feesUsd.approximate, .05);
    assert.equal(r.positions[1].feesUsd.approximate, .05);
    assert.equal(r.fees.allTransactionFeeRaw, '1000000');
    t.actions[1].consumedIndices = [1, 2];
    assert.equal(run(s).reason, 'ROUTE_DUPLICATION');
});
test('closed token account is neither another sale nor forgotten history; reopen supports another round trip', () => {
    const s = history({ outcomes: [2] });
    const close = addTx(s, [{ kind: 'close_account', index: 0, account: account(0), mint: baseMint(0) }], { at: START + 901000 });
    close.rentRefundedLamports = '2039280';
    reconcile(s);
    let r = run(s);
    assert.equal(r.positions.length, 1);
    assert.equal(r.positions[0].exits, 1);
    assert.equal(r.positions[0].modelledRealizedUsd.approximate, 19.8);
    assert.equal(r.fees.rentRefundedRaw, '2039280');
    assert.equal(r.coverage.closedAccountsObserved, 1);
    addTx(s, [{ kind: 'open_account', index: 0, account: account(0), mint: baseMint(0) }], { at: START + 960000 });
    addTx(s, [swap(0, 'buy')], { at: START + 1000000 });
    addTx(s, [swap(0, 'sell')], { at: START + 1100000 });
    reconcile(s);
    r = run(s);
    assert.equal(r.positions.length, 2);
    assert.equal(r.positions[1].modelledRealizedUsd.approximate, -.2);
});
test('same-owner account movement preserves cost basis; external transfer is never a purchase', () => {
    const s = history({ outcomes: [null] }), other = key(501);
    s.accounts.push({ ...s.accounts[0], address: other });
    addTx(s, [{ kind: 'transfer', index: 0, from: account(0), to: other, mint: baseMint(0), raw: '100000000' }], { at: START + 700000 });
    const sell = swap(0, 'sell', '100000000', '20000000000');
    sell.account = other;
    addTx(s, [sell], { at: START + 900000 });
    reconcile(s);
    let r = run(s);
    assert.equal(r.positions.length, 1);
    assert.equal(r.positions[0].eligibleForQuality, true);
    assert.equal(r.positions[0].modelledRealizedUsd.approximate, 19.8);
    assert.equal(r.fees.unallocatedFeesUsd.approximate, .1);
    const incoming = clear(history({ outcomes: [null] }));
    addTx(incoming, [{ kind: 'transfer', index: 0, from: key(700), to: account(0), mint: baseMint(0), raw: '100000000' }], { at: START + 600000 });
    addTx(incoming, [swap(0, 'sell')], { at: START + 900000 });
    reconcile(incoming);
    r = evaluateWallet(incoming);
    assert.equal(r.positions[0].entries, 0);
    assert.equal(r.positions[0].eligibleForQuality, false);
    assert.equal(r.positions[0].modelledRealizedUsd, null);
    assert.equal(r.quality.denominators.closedWithoutObservedPurchase, 1);
    assert.equal(r.quality.windows[30].selectedClosedTrades, 0);
});
test('external transfer-out closes balance without realized sale or false win', () => {
    const s = history({ outcomes: [null] });
    addTx(s, [{ kind: 'transfer', index: 0, from: account(0), to: key(700), mint: baseMint(0), raw: '100000000' }], { at: START + 900000 });
    reconcile(s);
    const r = evaluateWallet(s);
    assert.equal(r.positions[0].exits, 0);
    assert.equal(r.positions[0].state, 'closed_incomplete');
    assert.equal(r.quality.windows[30].unknownClosedTrades, 1);
    assert.equal(r.quality.windows[30].wins, 0);
});
test('opening inventory with unknown basis is left-censored and cannot become a winning closed trade', () => {
    const s = clear(history({ outcomes: [null] }));
    s.accounts[0].openingRaw = '100000000';
    addTx(s, [swap(0, 'sell')], { at: START + 900000 });
    reconcile(s);
    const r = run(s);
    assert.ok(r.positions[0].reasons.includes('OPENING_COST_UNKNOWN'));
    assert.equal(r.positions[0].modelledRealizedUsd, null);
    assert.equal(r.positions[0].eligibleForQuality, false);
});
test('failed transactions have no token effects but owner-paid fees reduce aggregate estimates', () => {
    const s = history({ outcomes: [2] });
    addTx(s, [], { at: START + 950000, success: false });
    reconcile(s);
    const r = evaluateWallet(s);
    assert.equal(r.coverage.failedTransactions, 1);
    assert.equal(r.positions.length, 1);
    assert.equal(r.fees.allTransactionFeeRaw, '3000000');
    assert.equal(r.quality.aggregateModelledRealizedLessUnallocatedFeesUsd.approximate, 19.7);
    s.transactions.at(-1).actions = [swap(0, 'buy')];
    assert.equal(run(s).reason, 'FAILED_EFFECTS');
});
test('sponsored fees are not owner costs; independently paid extra fee and missing cost knowledge remain explicit', () => {
    const s = history({ outcomes: [2] });
    for (const t of s.transactions)
        t.feePayer = key(999);
    let r = run(s);
    assert.equal(r.fees.allTransactionFeeRaw, '0');
    assert.equal(r.fees.observedNetworkFeeRaw, '2000000');
    assert.equal(r.positions[0].modelledRealizedUsd.approximate, 20);
    s.transactions[0].extraOwnerFeeLamports = '2000000';
    assert.equal(run(s).positions[0].modelledRealizedUsd.approximate, 19.8);
    s.transactions[0].ownerCostsComplete = false;
    r = run(s);
    assert.equal(r.positions[0].eligibleForQuality, false);
    assert.ok(r.positions[0].reasons.includes('INCOMPLETE_TRANSACTION_COSTS'));
});
test('missing or stale historical quote conversion withholds USD, preserves exact STONK proceeds', () => {
    for (const modify of [s => s.transactions[0].actions[0].fxId = null, s => { const f = s.fx.find(f => f.id === s.transactions[0].actions[0].fxId); f.at -= 60001; s.evidence.find(e => e.id === f.id).sourceAt = f.at; }]) {
        const s = history({ outcomes: [2] });
        modify(s);
        const r = run(s);
        assert.equal(r.positions[0].boughtUsd, null);
        assert.equal(r.positions[0].quoteFlows[0].receivedRaw, '20000000000');
        assert.equal(r.positions[0].eligibleForQuality, false);
    }
});
test('multiple exact quote assets remain distinct; no STONK-to-SOL peg or ticker grouping', () => {
    const s = history({ outcomes: [null] });
    addTx(s, [swap(0, 'buy', '100000000', '1000000000', WSOL)], { at: START + 700000 });
    addTx(s, [swap(0, 'sell', '200000000', '70000000000')], { at: START + 900000 });
    reconcile(s);
    const p = run(s).positions[0];
    assert.equal(p.quoteFlows.length, 2);
    assert.equal(p.boughtUsd.approximate, 120.2);
    assert.equal(p.modelledRealizedUsd.approximate, 19.7);
});
test('Token-2022 unknown extension semantics withhold quality rather than assuming net deltas are enough', () => {
    const s = history({ outcomes: [2] });
    s.assets.find(a => a.role === 'position').program = PROGRAM_2022;
    s.assets.find(a => a.role === 'position').extensionsVerified = false;
    assert.equal(run(s).positions[0].eligibleForQuality, false);
    assert.ok(run(s).positions[0].reasons.includes('TOKEN_2022_EXTENSIONS_UNVERIFIED'));
});
for (const flag of ['signaturesComplete', 'transactionsComplete', 'closedAccountsComplete', 'accountsComplete', 'openingInventoryVerified', 'paginationExhausted'])
    test('incomplete history remains in denominator: ' + flag, () => {
        const s = history();
        s.coverage[flag] = false;
        const r = evaluateWallet(s);
        assert.equal(r.state, 'incomplete_history');
        assert.equal(r.quality.windows[30].unknownClosedTrades, 3);
        assert.equal(r.quality.windows[30].valuedClosedTrades, 0);
        assert.equal(r.quality.aggregateModelledRealizedLessUnallocatedFeesUsd, null);
    });
for (const [name, mutate] of [
    ['duplicate signature', s => s.transactions.push(s.transactions[0])], ['same-block ordering unknown', s => delete s.transactions[0].transactionIndex],
    ['wrong owner', s => s.accounts[0].owner = key(33)], ['unknown quote', s => s.transactions[0].actions[0].quoteMint = key(34)], ['STONK wrong decimals', s => s.assets[0].decimals = 6],
    ['duplicate mint asset', s => s.assets.push(s.assets[0])], ['negative amount', s => s.transactions[0].actions[0].baseRaw = '-1'], ['unsafe integer raw', s => s.transactions[0].actions[0].baseRaw = 100],
    ['u64 overflow', s => s.transactions[0].actions[0].baseRaw = '18446744073709551616'], ['future receipt', s => s.evidence[0].receivedAt = s.asOf + 1],
    ['missing finality', s => s.transactions[0].finality = 'confirmed'], ['unreconciled ending', s => s.ending[0].raw = '1'],
    ['close nonempty account', s => s.transactions[0].actions.push({ kind: 'close_account', index: 2, account: account(0), mint: baseMint(0) })],
    ['missing quote fee treatment', s => s.transactions[0].actions[0].quoteIncludesProtocolFees = false], ['invented A pin', s => s.adapter.commit = 'a'.repeat(40)],
    ['duplicate route legs', s => s.transactions[0].actions.push({ ...s.transactions[0].actions[0], index: 1 })], ['unknown fee payer', s => delete s.transactions[0].feePayer],
])
    test('fail closed: ' + name, () => { const s = history(); mutate(s); const r = run(s); assert.equal(r.state, 'INSUFFICIENT EVIDENCE'); assert.equal(r.activate, false); });
test('accessor never runs; invalid input does not leak exception data', () => {
    const s = history();
    let called = 0;
    Object.defineProperty(s, 'wallet', { get() { called++; throw Error('PRIVATE TEST SENTINEL'); } });
    const r = run(s);
    assert.equal(called, 0);
    assert.equal(r.reason, 'ACCESSOR');
    assert.doesNotMatch(JSON.stringify(r), /SENTINEL/);
});
test('open position spot mark is neither realized profit nor executable exit; stale mark remains unavailable', () => {
    const s = history({ outcomes: [null] });
    s.marks = [{ mint: baseMint(0), pool: pool(0), quoteMint: STONK, at: s.asOf, knownAt: s.asOf, basis: 'reported_spot_not_fill', usdAtomsPerUnit: '400000000000', evidenceIds: receipt(s, 'mark', 'price', s.asOf) }];
    let r = evaluateWallet(s);
    assert.equal(r.positions[0].modelledRealizedUsd.approximate, 0);
    assert.equal(r.positions[0].unrealized.estimatedPnlUsd.approximate, 19.9);
    assert.equal(r.quality.denominators.openEpisodes, 1);
    assert.equal(r.quality.windows[30].winRateObserved, null);
    s.marks[0].at -= 60001;
    s.evidence.find(e => e.id === 'mark').sourceAt = s.marks[0].at;
    r = evaluateWallet(s);
    assert.equal(r.positions[0].unrealized.state, 'unavailable');
});
test('fractional raw lots conserve exact USD basis across one-third exits', () => {
    const s = clear(history({ outcomes: [null] }));
    addTx(s, [swap(0, 'buy', '3', '1000000000')], { at: START + 600000, feeLamports: '0' });
    for (const at of [700000, 800000, 900000])
        addTx(s, [swap(0, 'sell', '1', '1000000000')], { at: START + at, feeLamports: '0' });
    reconcile(s);
    const p = run(s).positions[0];
    assert.equal(p.realizedBasisUsd.numeratorAtoms, '2000000000000');
    assert.equal(p.realizedBasisUsd.denominator, '1');
    assert.equal(p.modelledRealizedUsd.numeratorAtoms, '4000000000000');
    assert.equal(p.modelledRealizedUsd.denominator, '1');
});
test('listed-but-unresolved signatures are counted without inventing lifetime history completeness', () => {
    const s = history();
    s.coverage.transactionsComplete = false;
    s.coverage.listedSignatureCount = 25;
    const r = run(s);
    assert.equal(r.coverage.knownMissingTransactions, 19);
    assert.equal(r.coverage.lifetimeHistoryTotal, null);
    s.coverage.transactionsComplete = true;
    assert.equal(run(s).reason, 'COVERAGE_COUNT_CONFLICT');
});
test('new quote units cannot silently represent a position-to-position swap', () => {
    const s = history();
    s.transactions[0].actions[0].quoteMint = baseMint(1);
    assert.equal(run(s).reason, 'SWAP_SCOPE');
});
test('custom array prototypes cannot execute inherited decoder behavior', () => {
    const s = history();
    let called = 0;
    Object.setPrototypeOf(s.transactions, { map() { called++; } });
    assert.equal(run(s).reason, 'INPUT_SHAPE');
    assert.equal(called, 0);
});
test('price and mark clocks cannot be retimed independently of their source receipts', () => {
    const s = history();
    s.tokenHistory[0].prices[0].at--;
    assert.equal(run(s).reason, 'PRICE_SOURCE_CLOCK');
    const o = history({ outcomes: [null] });
    o.marks = [{ mint: baseMint(0), pool: pool(0), quoteMint: STONK, at: o.asOf - 1, knownAt: o.asOf, basis: 'reported_spot_not_fill', usdAtomsPerUnit: '400000000000', evidenceIds: receipt(o, 'mark', 'price', o.asOf) }];
    assert.equal(run(o).reason, 'MARK_SOURCE_CLOCK');
});
test('same-time closures use finalized transaction order rather than mint/signature lexical order', () => {
    const s = clear(history({ outcomes: [null, null] }));
    addTx(s, [swap(0, 'buy')], { at: START + 600000 });
    addTx(s, [swap(1, 'buy')], { at: START + 700000 });
    addTx(s, [swap(1, 'sell')], { at: START + 900000 });
    addTx(s, [swap(0, 'sell')], { at: START + 900000 });
    s.transactions.at(-1).transactionIndex = 1;
    reconcile(s);
    const r = evaluateWallet(s);
    assert.deepEqual(r.positions.map(p => p.closedSequence), [1, 0]);
    assert.deepEqual(r.quality.windows[30].selectedIds, [r.positions[1].id, r.positions[0].id]);
});
test('coverage projection drops arbitrary receipt payloads and never aliases input arrays', () => {
    const s = history();
    s.coverage.unreviewedMetadata = 'SYNTHETIC_PRIVATE_SENTINEL';
    const r = evaluateWallet(s);
    assert.doesNotMatch(JSON.stringify(r), /SYNTHETIC_PRIVATE_SENTINEL|unreviewedMetadata/);
    r.coverage.gaps.push('CALLER_MUTATION');
    r.coverage.evidenceIds.length = 0;
    assert.deepEqual(s.coverage.gaps, []);
    assert.ok(s.coverage.evidenceIds.length > 0);
    assert.equal(evaluateWallet(s).coverage.complete, true);
});
