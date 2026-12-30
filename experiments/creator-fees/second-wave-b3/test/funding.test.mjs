import test from 'node:test';
import assert from 'node:assert/strict';
import { fixture, NOW } from '../fixtures.mjs';
import { evaluateDecision } from '../decision.mjs';
const run = x => evaluateDecision(x, { now: NOW });
function link(x, kind) { x.fundingLinks.push({ id: 'link', kind, wallets: x.snapshot.actors.slice(1).map(a => a.wallet), at: NOW, knownAt: NOW, evidenceIds: ['relationship'] }); return x; }
for (const kind of ['private_common_funder', 'synchronized', 'unresolved_common_funder']) test('fragmented dependent/uncertain wallets cannot manufacture independent breadth: ' + kind, () => {
  const x = link(fixture(), kind), r = run(x);
  assert.equal(r.answers.independentLargeBuyers.state, 'NOT_DEMONSTRATED'); assert.equal(r.answers.buyerBreadth.state, 'NO_ELIGIBLE_ACCUMULATOR');
  assert.ok(r.answers.independentLargeBuyers.metrics.trailingWindows['15m'].rows.every(r => r.funding.commonOwnershipProven === false));
});
for (const kind of ['shared_exchange_service', 'shared_router_service', 'fee_distribution']) test('shared service alone is neither common ownership nor an invented independent group: ' + kind, () => {
  const x = link(fixture(), kind), r = run(x);
  assert.equal(r.answers.independentLargeBuyers.state, 'OBSERVED_REPEAT_RETAINING_LARGE_BUYERS');
  const rows = r.answers.independentLargeBuyers.metrics.trailingWindows['15m'].rows.slice(1);
  assert.ok(rows.every(r => r.funding.serviceRelationshipObserved && !r.funding.commonOwnershipProven && r.funding.beneficialOwnerIndependence === 'UNKNOWN'));
  x.snapshot.actors[1].funding = 'unknown';
  const row = run(x).answers.independentLargeBuyers.metrics.trailingWindows['15m'].rows[1];
  assert.equal(row.funding.eligible, false); assert.equal(row.funding.reason, 'FUNDING_UNCERTAIN');
});
test('service annotation cannot erase an existing unresolved parent linkage', () => {
  const x = link(fixture(), 'shared_exchange_service'); x.snapshot.links.push({ kind: 'shared_funder', wallets: x.fundingLinks[0].wallets, at: NOW, knownAt: NOW, evidenceIds: ['relationship'] });
  assert.equal(run(x).answers.buyerBreadth.state, 'NO_ELIGIBLE_ACCUMULATOR');
});
for (const role of ['exchange', 'router', 'lp', 'bot', 'ambiguous', 'suspected_insider']) test('service/ambiguous/insider wallet cannot become independent buyer: ' + role, () => {
  const x = fixture(); x.snapshot.actors[1].classification = role;
  const row = run(x).answers.independentLargeBuyers.metrics.trailingWindows['15m'].rows[1];
  assert.equal(row.funding.eligible, false); assert.equal(row.retainingAccumulator, false);
});
test('wrong subject, duplicate link and unavailable relationship receipt fail closed', () => {
  const x = link(fixture(), 'shared_exchange_service'); x.fundingLinks[0].evidenceIds = ['account'];
  assert.equal(run(x).state, 'INSUFFICIENT EVIDENCE');
  const y = link(fixture(), 'private_common_funder'); y.fundingLinks.push(y.fundingLinks[0]);
  assert.equal(run(y).state, 'INSUFFICIENT EVIDENCE');
});
