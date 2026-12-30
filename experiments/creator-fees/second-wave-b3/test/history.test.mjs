import test from 'node:test';
import assert from 'node:assert/strict';
import { history, addTx, swap, reconcile, START, key } from '../../wallet-intelligence-b2/fixtures.mjs';
import { historicalEvidence } from '../history.mjs';
import { RESEARCH_WALLETS } from '../policy.mjs';
const h = outcomes => history({ wallet: RESEARCH_WALLETS[0], outcomes });
const run = s => historicalEvidence([s], [], s.asOf).reports.find(r => r.wallet === s.wallet);
test('both requested genuine histories remain unknown when absent; no zero win rate', () => {
  const r = historicalEvidence([], [], START); assert.equal(r.missingHistories, 2);
  assert.ok(r.reports.every(r => r.closedPositions === null && r.state === 'HISTORY_MISSING'));
  assert.equal(r.genuineValidatedPositions, 0);
});
test('many partial fills are ONE open position and no completed round trip', () => {
  const s = h([null]); s.transactions = []; s.fx = []; s.evidence = s.evidence.filter(e => !/^(tx_|q_|fee_)/.test(e.id));
  for (let i = 0; i < 50; i++) addTx(s, [swap(0, 'buy', '1000000', '100000000')], { at: START + 1000 + i * 1000 });
  addTx(s, [swap(0, 'sell', '25000000', '5000000000')], { at: START + 100000 }); reconcile(s);
  const r = run(s); assert.equal(r.closedPositions, 0); assert.equal(r.openPositions, 1); assert.equal(r.state, 'INSUFFICIENT_CLOSED_HISTORY');
  addTx(s, [swap(0, 'sell', '25000000', '5000000000')], { at: START + 110000 }); reconcile(s);
  assert.equal(run(s).closedPositions, 1); assert.equal(run(s).openPositions, 0);
});
test('nested 30/50/100 windows are not three independent replications', () => {
  const s = h(Array(50).fill(2)), r = run(s);
  assert.equal(r.closedPositions, 50); assert.equal(r.windows[30].windowComplete, true); assert.equal(r.windows[50].windowComplete, true);
  assert.equal(r.state, 'INSUFFICIENT_CLOSED_HISTORY'); assert.equal(r.repeatability, 'NOT_ESTABLISHED');
});
test('three positive nonoverlapping descriptive blocks still do not prove repeatability', () => {
  const s = h(Array(90).fill(2)), r = run(s);
  assert.equal(r.state, 'DESCRIPTIVE_CONSISTENCY_ONLY'); assert.equal(r.repeatability, 'NOT_ESTABLISHED');
  assert.ok(r.blocks.every(b => b.selectedPositions === 30 && b.netWithoutLargestThreeUsd > 0));
  assert.equal(r.sourceConfidence, 'synthetic_test_only'); assert.ok(r.sourceClocks.latestReceiptAt);
});
test('failed/non-swap native fees cannot disappear from a positive-block conclusion', () => {
  const s = h(Array(90).fill(2));
  addTx(s, [], { at: s.asOf - 1000, success: false });
  const r = run(s);
  assert.equal(r.failedTransactions, 1); assert.equal(r.unallocatedFeeRaw, '1000000');
  assert.equal(r.state, 'UNALLOCATED_COSTS_PREVENT_BLOCK_COMPARISON');
  assert.equal(r.repeatability, 'NOT_ESTABLISHED');
});
test('outlier profits cannot conceal negative remainder or failed historical blocks', () => {
  const outcomes = Array.from({ length: 90 }, (_, i) => i % 30 === 0 ? 100 : .1), r = run(h(outcomes));
  assert.equal(r.state, 'CONSISTENCY_NOT_DEMONSTRATED'); assert.ok(r.blocks.every(b => b.netUsd > 0 && b.netWithoutLargestThreeUsd < 0));
});
test('time-overlapping positions cannot pass independent-block consistency', () => {
  const s = h(Array(90).fill(2));
  let i = 0;
  for (const t of s.transactions.filter(t => t.actions[0].side === 'buy')) {
    t.ts = START + 1000 + i++ * 1000; t.knownAt = t.ts + 1; t.slot = Math.floor(t.ts / 1000);
    for (const id of t.evidenceIds) { const e = s.evidence.find(e => e.id === id); e.sourceAt = t.ts; e.receivedAt = t.knownAt; }
    for (const id of [t.feeFxId, ...t.actions.map(a => a.fxId)]) {
      const q = s.fx.find(q => q.id === id); q.at = t.ts; q.knownAt = t.knownAt;
      for (const eid of q.evidenceIds) { const e = s.evidence.find(e => e.id === eid); e.sourceAt = t.ts; e.receivedAt = t.knownAt; }
    }
  }
  s.transactions.sort((a, b) => a.ts - b.ts);
  const r = run(s); assert.equal(r.closedPositions, 90); assert.equal(r.state, 'OVERLAPPING_EVALUATION_BLOCKS');
  assert.equal(r.repeatability, 'NOT_ESTABLISHED');
});
test('unknown cost/history remains in block denominators; no profitable survivor replacement', () => {
  const s = h(Array(90).fill(2)); s.coverage.closedAccountsComplete = false;
  const r = run(s); assert.equal(r.closedPositions, 90); assert.equal(r.state, 'INSUFFICIENT_CLOSED_HISTORY');
  assert.ok(r.blocks.every(b => b.unknownPositions === 30 && b.netUsd === null));
});
test('later wallet history cannot be silently attached to earlier opportunity cutoff', () => {
  const s = h([2]); const r = historicalEvidence([s], [], s.asOf - 1).reports.find(r => r.wallet === s.wallet);
  assert.equal(r.state, 'CUTOFF_MISMATCH'); assert.equal(r.closedPositions, null);
});
test('repeated mint round trips do not create independent asset evidence', () => {
  const s = h(Array(90).fill(2));
  // Keep one account/mint and genuine-shaped chronological flat-to-flat episodes.
  const target = s.accounts[0];
  s.accounts = [target]; s.ending = [s.ending[0]]; s.tokenHistory = [s.tokenHistory[0]];
  for (const t of s.transactions) for (const a of t.actions) { a.account = target.address; a.mint = target.mint; a.pool = key(2000); }
  const r = run(s); assert.equal(r.closedPositions, 90); assert.equal(r.state, 'INSUFFICIENT_CLOSED_HISTORY');
  assert.ok(r.blocks.every(b => b.uniqueMints === 1));
});
