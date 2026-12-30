import test from 'node:test';
import assert from 'node:assert/strict';
import { fixture, rebalance, key, NOW, receipt, addTrade } from '../fixtures.mjs';
import { evaluateDecision } from '../decision.mjs';
import { consumerCard } from '../consumer.mjs';
import { adaptAReceipts } from '../adapter.mjs';
import { INPUT, RESEARCH_WALLETS } from '../policy.mjs';
import { evaluateIntelligence } from '../../private-preview/lib/wave-intelligence.mjs';
const run = x => evaluateDecision(x, { now: NOW });
test('five independent answers; missing histories cannot overwrite observed synthetic selling/inventory/buyers', () => {
  const x = fixture(), before = JSON.stringify(x), parent = evaluateIntelligence(x.snapshot), r = run(x);
  assert.deepEqual(Object.keys(r.answers), ['launchSelling', 'sellableInventory', 'independentLargeBuyers', 'buyerBreadth', 'walletHistory']);
  assert.equal(r.answers.launchSelling.state, 'SLOWING');
  assert.equal(r.answers.sellableInventory.state, 'REMAINING_IN_ATTRIBUTED_ACCOUNTS');
  assert.equal(r.answers.independentLargeBuyers.state, 'OBSERVED_REPEAT_RETAINING_LARGE_BUYERS');
  assert.equal(r.answers.buyerBreadth.state, 'PASSES_OBSERVED_REMOVAL_TEST');
  assert.equal(r.answers.walletHistory.state, 'NOT_ESTABLISHED');
  assert.equal(r.answers.walletHistory.metrics.missingHistories, 6);
  assert.deepEqual(evaluateIntelligence(x.snapshot), parent); assert.equal(JSON.stringify(x), before);
  assert.equal(r.changesParentClassification, false); assert.equal(r.activate, false); assert.equal(r.genuineValidatedPositions, 0);
});
test('increasing and mixed raw distribution use consecutive equal windows', () => {
  const x = fixture(), linked = x.snapshot.trades.filter(t => t.side === 'sell');
  linked.forEach((t, i) => t.baseRaw = String([400, 700, 1000][i] * 1000000)); rebalance(x.snapshot);
  assert.equal(run(x).answers.launchSelling.state, 'INCREASING');
  linked[1].baseRaw = '200000000'; rebalance(x.snapshot);
  assert.equal(run(x).answers.launchSelling.state, 'NO_PERSISTENT_TREND');
});
test('inactive distributor still has withdrawable inventory; no exhausted-supply claim', () => {
  const x = fixture(); x.snapshot.trades = x.snapshot.trades.filter(t => !(t.side === 'sell' && t.ts >= NOW - 900000)); rebalance(x.snapshot);
  const r = run(x); assert.equal(r.answers.launchSelling.state, 'INACTIVE_IN_COVERED_WINDOW');
  assert.ok(BigInt(r.answers.sellableInventory.metrics.sellableRaw) > 0n);
  assert.equal(r.answers.sellableInventory.metrics.exhaustionProven, false);
  assert.ok(r.answers.sellableInventory.metrics.accounts.some(a => a.kind === 'withdrawable_pool'));
});
test('missing inventory or withdrawal rights is not zero and does not erase trade evidence', () => {
  const x = fixture(); x.snapshot.checkpoints.at(-1).balances.at(-1).sellableRaw = null;
  const r = run(x); assert.equal(r.answers.sellableInventory.state, 'UNKNOWN');
  assert.equal(r.answers.sellableInventory.metrics.sellableRaw, null); assert.equal(r.answers.launchSelling.state, 'SLOWING');
});
test('empty attributed launch set cannot establish zero inventory or inactivity', () => {
  const x = fixture(); x.snapshot.actors[0].classification = 'ambiguous';
  const r = run(x); assert.equal(r.answers.sellableInventory.state, 'UNKNOWN'); assert.equal(r.answers.launchSelling.state, 'UNKNOWN');
});
test('observed zero selling differs from unavailable trade coverage', () => {
  const x = fixture(); x.snapshot.trades = x.snapshot.trades.filter(t => t.side !== 'sell'); rebalance(x.snapshot);
  assert.equal(run(x).answers.launchSelling.state, 'INACTIVE_IN_COVERED_WINDOW');
  x.snapshot.coverage.find(x => x.channel === 'trades').complete = false;
  const r = run(x); assert.equal(r.answers.launchSelling.state, 'UNKNOWN'); assert.equal(r.answers.buyerBreadth.state, 'UNKNOWN');
});
test('an inactive launcher and a tracked whale exit remain different evidence', () => {
  const x = fixture(), s = x.snapshot; s.trades = s.trades.filter(t => !(t.side === 'sell' && t.ts >= NOW - 900000));
  addTrade(s, s.actors[1].wallet, 'sell', NOW - 1000, '1300000000');
  const r = run(x); assert.equal(r.answers.launchSelling.state, 'INACTIVE_IN_COVERED_WINDOW');
  assert.ok(r.answers.launchSelling.metrics.otherLargeHolderExits.some(e => e.wallet === s.actors[1].wallet && e.confirmedSoldRaw === '1300000000'));
  assert.ok(r.answers.launchSelling.metrics.mixedEvidence.includes('LAUNCH_DISTRIBUTOR_INACTIVE_WHILE_OTHER_LARGE_HOLDER_SELLS'));
});
test('dominant-buyer removal fails even when the full observed net buying covers selling', () => {
  const x = fixture(), s = x.snapshot, dominant = s.actors[1].wallet;
  for (const t of s.trades.filter(t => t.side === 'buy')) t.baseRaw = t.wallet === dominant ? '6000000000' : '100000000';
  rebalance(s); const r = run(x), m = r.answers.buyerBreadth.metrics;
  assert.equal(m.full.pass, true); assert.equal(m.removeLargest.removedWallet, dominant); assert.equal(m.removeLargest.pass, false);
  assert.equal(r.answers.buyerBreadth.state, 'FRAGILE_OR_NOT_DEMONSTRATED');
  assert.ok(m.concentration.largestShare > .9); assert.equal(m.survivalPrediction, false);
});
test('every retaining accumulator is tested once; explicit denominators, no hypothetical price path', () => {
  const m = run(fixture()).answers.buyerBreadth.metrics;
  assert.equal(m.leaveOneWalletOut.length, 4); assert.equal(new Set(m.leaveOneWalletOut.map(x => x.removedWallet)).size, 4);
  assert.ok(m.leaveOneWalletOut.every(x => x.pass)); assert.equal(m.concentration.largestShare, .25); assert.equal(m.concentration.topThreeShare, .75);
  assert.match(m.limitation, /not causal/);
});
test('missing market evidence is UNKNOWN; observed liquidity collapse is failure', () => {
  const x = fixture(); x.snapshot.market = [];
  assert.equal(run(x).answers.buyerBreadth.state, 'UNKNOWN');
  const y = fixture(); y.snapshot.market.at(-1).liquidityUsd = 0;
  assert.equal(run(y).answers.buyerBreadth.state, 'FRAGILE_OR_NOT_DEMONSTRATED');
});
test('transfer-only inventory growth cannot become purchases or independent absorption', () => {
  const x = fixture(), s = x.snapshot; s.trades = s.trades.filter(t => t.side !== 'buy');
  s.actors.slice(1).forEach((a, i) => s.transfers.push({ kind: 'transfer', from: key(800), to: a.wallet, raw: '1300000000', ts: NOW - 60000 + i, slot: 999000 + i, signature: key(900 + i, 64), index: 0, knownAt: NOW, evidenceIds: receipt(s, 'gift_' + i, 'transaction', NOW - 60000 + i, s.pool) }));
  s.transfers.sort((a, b) => a.ts - b.ts); rebalance(s);
  const r = run(x); assert.equal(r.answers.independentLargeBuyers.state, 'NOT_DEMONSTRATED');
  assert.equal(r.answers.independentLargeBuyers.metrics.trailingWindows['15m'].observedBuyerAddresses, 0);
  assert.equal(r.answers.buyerBreadth.state, 'NO_ELIGIBLE_ACCUMULATOR');
});
test('selling and repurchasing a large balance is churn, not retained old accumulation', () => {
  const x = fixture(), s = x.snapshot, w = s.actors[1].wallet;
  addTrade(s, w, 'sell', NOW - 200000, '1300000000'); addTrade(s, w, 'buy', NOW - 100000, '1300000000');
  const hour = run(x).answers.independentLargeBuyers.metrics.trailingWindows['1h'].rows.find(r => r.wallet === w);
  assert.equal(hour.retainedFraction, .5); assert.equal(hour.retainingAccumulator, false);
});
test('isolated large purchases do not satisfy repeated accumulation', () => {
  const x = fixture(), s = x.snapshot; s.trades = s.trades.filter(t => t.side !== 'buy' || t.ts >= NOW - 900000); rebalance(s);
  assert.equal(run(x).answers.independentLargeBuyers.state, 'NOT_DEMONSTRATED');
});
test('15m/1h trailing evidence does not imply 6h coverage or a frozen forward cohort', () => {
  const m = run(fixture()).answers.independentLargeBuyers.metrics;
  assert.equal(m.trailingWindows['15m'].complete, true); assert.equal(m.trailingWindows['1h'].complete, true); assert.equal(m.trailingWindows['6h'].complete, false);
  assert.equal(m.frozenCohort.state, 'NOT_SUPPLIED');
});
for (const mode of ['a-receipts', 'forged']) test('no caller-supplied A verification or hash can promote unpublished contract: ' + mode, () => {
  const x = fixture(); x.mode = mode; x.verified = true; x.commit = 'a'.repeat(40); x.snapshot.synthetic = false;
  const r = run(x); assert.equal(r.state, 'INSUFFICIENT EVIDENCE'); assert.ok(Object.values(r.answers).every(a => a.state === 'UNKNOWN')); assert.equal(r.activate, false);
});
test('explicit A adapter stays unpinned; missing snapshot has no synthetic fallback', () => {
  assert.equal(adaptAReceipts({ verified: true }).normalized, null);
  assert.equal(run({ version: INPUT, mode: 'a-receipts' }).answers.launchSelling.unknowns[0], 'A_CONTRACT_NOT_PINNED');
  const x = fixture(); x.snapshot = null; assert.equal(run(x).state, 'INSUFFICIENT EVIDENCE');
});
test('freshness boundary and future snapshots fail closed without retiming historical decisions', () => {
  const x = fixture(); assert.equal(evaluateDecision(x, { now: NOW + 60000 }).state, 'SYNTHETIC_RESEARCH_ONLY');
  assert.equal(evaluateDecision(x, { now: NOW + 60001 }).answers.launchSelling.unknowns[0], 'STALE_SNAPSHOT');
  assert.equal(evaluateDecision(x, { now: NOW - 1 }).answers.launchSelling.unknowns[0], 'FUTURE_SNAPSHOT');
});
test('compact consumer contract has five plain answers, original clocks and no nested payloads', () => {
  const r = run(fixture()); r.unreviewedRawPayload = 'PRIVATE_SENTINEL'; r.answers.launchSelling.metrics.secret = 'PRIVATE_SENTINEL';
  const card = consumerCard(r); assert.equal(card.questions.length, 5); assert.equal(card.mode, 'SYNTHETIC');
  assert.ok(card.questions.every(q => q.summary.length < 400 && q.invalidationConditions.length && q.detailsKey.startsWith('answers.')));
  assert.doesNotMatch(JSON.stringify(card), /PRIVATE_SENTINEL|unreviewedRawPayload/); assert.deepEqual(card.researchWallets, RESEARCH_WALLETS);
  assert.equal(card.questions[0].sourceClocks.latestReceiptAt, NOW); assert.equal(card.activate, false);
  r.version = 'future'; assert.equal(consumerCard(r).mode, 'UNAVAILABLE');
  const bad = run(fixture()); bad.observedAt = { unreviewed: 'PRIVATE_SENTINEL' };
  assert.doesNotMatch(JSON.stringify(consumerCard(bad)), /PRIVATE_SENTINEL/);
  const unsupported = run(fixture()); unsupported.answers.walletHistory.state = 'PROVEN_ALPHA';
  assert.equal(consumerCard(unsupported).mode, 'UNAVAILABLE');
});
test('hostile getters, future receipts and duplicate transactions never become a decision', () => {
  let calls = 0; const x = fixture(); Object.defineProperty(x, 'mode', { get() { calls++; throw Error('PRIVATE_SENTINEL'); } });
  assert.equal(run(x).state, 'INSUFFICIENT EVIDENCE'); assert.equal(calls, 0);
  const y = fixture(); y.snapshot.trades.push(y.snapshot.trades[0]); assert.equal(run(y).state, 'INSUFFICIENT EVIDENCE');
  const z = fixture(); z.snapshot.evidence[0].receivedAt++; assert.equal(run(z).state, 'INSUFFICIENT EVIDENCE');
});
