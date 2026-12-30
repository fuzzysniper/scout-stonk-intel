import test from 'node:test';
import assert from 'node:assert/strict';
import { cohortFixture, addTrade, NOW, key, receipt, rebalance } from '../fixtures.mjs';
import { evaluateDecision } from '../decision.mjs';
const run = x => evaluateDecision(x, { now: NOW }).answers.independentLargeBuyers.metrics?.frozenCohort;
test('genuine-clock-shaped SYNTHETIC frozen cohort has independently matured 15m/1h/6h retention', () => {
  const x = cohortFixture(), r = run(x);
  assert.equal(r.state, 'FROZEN_COHORT'); assert.equal(r.rows.length, 4);
  for (const row of r.rows) for (const name of ['15m', '1h', '6h']) {
    assert.equal(row.horizons[name].state, 'OBSERVED_LOWER_BOUND'); assert.equal(row.horizons[name].retainedFraction, 1);
    assert.equal(row.horizons[name].originalDenominatorRaw, '300000000');
  }
});
test('original purchases sold then repurchased cannot revive the original cohort', () => {
  const x = cohortFixture(), s = x.snapshot, wallet = x.cohort.wallets[0];
  addTrade(s, wallet, 'sell', x.cohort.end + 20 * 60000, '300000000');
  addTrade(s, wallet, 'buy', x.cohort.end + 50 * 60000, '300000000');
  const row = run(x).rows[0]; assert.equal(row.horizons['15m'].retainedFraction, 1);
  assert.equal(row.horizons['1h'].retainedFraction, 0); assert.equal(row.horizons['6h'].retainedFraction, 0);
});
test('outbound transfers reduce original retention without being classified as sales or completed positions', () => {
  const x = cohortFixture(), s = x.snapshot, ts = x.cohort.end + 20 * 60000;
  s.transfers.push({ kind: 'transfer', from: x.cohort.wallets[0], to: key(888), raw: '300000000', ts, slot: 500000, signature: key(1000, 64), index: 0, knownAt: ts, evidenceIds: receipt(s, 'outbound', 'transaction', ts, s.pool) });
  s.transfers.sort((a, b) => a.ts - b.ts); rebalance(s);
  assert.equal(run(x).rows[0].horizons['1h'].retainedFraction, 0);
  assert.match(run(x).limitation, /Not a completed position/);
});
test('late first cohort receipt is preserved as unavailable, not retimed favorably', () => {
  const x = cohortFixture(); x.cohort.knownAt = NOW;
  assert.equal(run(x).state, 'FIRST_RECEIPT_OR_COVERAGE_UNAVAILABLE');
  assert.equal(run(x).retainedAt, NOW);
});
test('missing historical coverage is not observed zero retention', () => {
  const x = cohortFixture(); x.snapshot.coverage = x.snapshot.coverage.filter(c => !(c.channel === 'movements' && c.end > x.cohort.end && c.end <= x.cohort.end + 3600000));
  const row = run(x).rows[0]; assert.equal(row.horizons['1h'].state, 'MISSING_OR_LATE_EVIDENCE'); assert.equal(row.horizons['1h'].retainedFraction, null);
});
test('a receipt fetched too late cannot count as timely forward evidence', () => {
  const x = cohortFixture(), s = x.snapshot, wallet = x.cohort.wallets[0];
  addTrade(s, wallet, 'sell', x.cohort.end + 20 * 60000, '300000000');
  s.trades.find(t => t.wallet === wallet && t.side === 'sell').knownAt = NOW;
  assert.equal(run(x).rows[0].horizons['1h'].state, 'MISSING_OR_LATE_EVIDENCE');
});
test('immature horizons remain distinct from coverage failures', () => {
  const x = cohortFixture(); x.cohort.start = NOW - 900000; x.cohort.end = NOW; x.cohort.at = NOW; x.cohort.knownAt = NOW;
  x.cohort.evidenceIds = receipt(x.snapshot, 'latest_cohort', 'coverage', NOW);
  const r = run(x); assert.equal(r.state, 'FROZEN_COHORT');
  assert.ok(r.rows.every(r => Object.values(r.horizons).every(h => h.state === 'NOT_MATURE' && h.retainedRaw === null)));
});
