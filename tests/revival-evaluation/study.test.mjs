import test from 'node:test';
import assert from 'node:assert/strict';
import { DAY, HOUR, PROTOCOL_DIGEST, evaluateSnapshot } from '../../experiments/revival/evaluation/core.mjs';
import { evaluateStudy } from '../../experiments/revival/evaluation/study.mjs';
import { scenarios, scenarioKey, trade } from '../../experiments/revival/evaluation/execution.mjs';
import { snapshot, route, TIME } from '../../experiments/revival/evaluation/synthetic.mjs';

function shift(s, offset) {
  for (const k of ['evaluatedAt', 'hourEnd', 'mintedAt', 'peakAt', 'peakKnownAt']) s[k] += offset;
  const clocks = [s.evidence, s.solRegimeEvidence];
  for (const b of s.bars) { b.start += offset; b.end += offset; clocks.push(b.evidence); }
  for (const c of clocks) for (const k of ['observedAt', 'receivedAt', 'availableAt']) c[k] += offset;
  return s;
}
function input() {
  const signal = shift(snapshot(1), 32 * DAY), control = shift(snapshot(2, false), 32 * DAY);
  return { schema: 'revival-study-input/1', protocolDigest: PROTOCOL_DIGEST, kind: 'synthetic', datasetId: 'synthetic-heldout',
    enrollmentAnchor: Math.floor(TIME / DAY) * DAY, asOf: TIME + 116 * DAY,
    snapshots: [signal, control], observations: [...route(evaluateSnapshot(signal)), ...route(evaluateSnapshot(control), { multiplier: 1 })] };
}
test('full held-out orchestration from snapshots to quotes to paired report', () => {
  const out = evaluateStudy(input());
  assert.equal(out.cohorts.heldout, 1); assert.equal(out.results[0].primary.state, 'CLOSED');
  assert.equal(out.matching.matched, 1); assert.equal(out.inference.resolvedPairs, 1);
  assert.equal(out.genuineSampleCount, 0); assert.equal(out.activate, false); assert.equal(out.state, 'INSUFFICIENT EVIDENCE');
});
test('development outcomes never counted as held-out results', () => {
  const i = input(); i.snapshots.push(snapshot(3)); i.observations.push(...route(evaluateSnapshot(i.snapshots[2])));
  const out = evaluateStudy(i); assert.equal(out.cohorts.development, 1); assert.equal(out.suppliedAttempts, 1);
});
for (const [name, change] of [
  ['wrong protocol', i => i.protocolDigest = '0'.repeat(64)],
  ['future data', i => i.asOf = TIME],
  ['non UTC enrollment', i => i.enrollmentAnchor++],
  ['unknown data kind', i => i.kind = 'live'],
]) test(`study rejects ${name}`, () => { const i = input(); change(i); assert.throws(() => evaluateStudy(i)); });
test('unmatched signals retained, no fake control returns', () => {
  const i = input(); i.snapshots.pop(); const out = evaluateStudy(i);
  assert.equal(out.matching.unmatchedCount, 1); assert.equal(out.results.length, 1); assert.equal(out.inference.pairs, 0);
});
test('coverage unknown is not inferred from small supplied catalog', () => {
  assert.equal(evaluateStudy(input()).coverage.universeCoverage, null);
});
test('expected population denominator includes missing/dead evaluations', () => {
  const i = input(); i.coverage = { expectedEvaluations: 10, includesDeadAndUnindexed: true, pointInTimeUniverseDigest: 'a'.repeat(64) };
  assert.equal(evaluateStudy(i).coverage.universeCoverage, 0.2);
});
test('future source regime or unsupported label not trusted', () => {
  const s = snapshot(); delete s.solRegimeEvidence; s.solRegime = 'negative';
  assert.equal(evaluateSnapshot(s).regime, 'unknown');
  s.solRegimeEvidence = { ...snapshot().solRegimeEvidence, observedAt: TIME + 1 };
  assert.throws(() => evaluateSnapshot(s), /REGIME_CLOCK/);
});
test('doubled costs execute only with their own sizes, and reduce outcome', () => {
  const e = evaluateSnapshot(snapshot()), asOf = TIME + 80 * HOUR;
  const primary = trade(e, route(e), { asOf });
  const stressed = trade(e, route(e, { costMultiplier: 2 }), { asOf, costMultiplier: 2 });
  assert.equal(stressed.state, 'CLOSED'); assert.ok(stressed.netReturn < primary.netReturn);
});
test('separate predeclared size observations enable sensitivity without favorable resizing', () => {
  const e = evaluateSnapshot(snapshot()), separate = { [scenarioKey({ sizeUsd: 25 })]: route(e, { sizeUsd: 25 }) };
  const rows = scenarios(e, route(e), TIME + 80 * HOUR, separate);
  assert.equal(rows.find(r => r.sizeUsd === 25 && r.horizonHours === 24).state, 'CLOSED');
  assert.equal(rows.find(r => r.sizeUsd === 500 && r.horizonHours === 24).state, 'ENTRY_INVALID');
});
test('malformed timestamp cannot disappear before a favorable quote', () => {
  const e = evaluateSnapshot(snapshot()), os = route(e), malformed = structuredClone(os[0]); malformed.at = NaN;
  assert.throws(() => trade(e, [malformed, ...os], { asOf: TIME + 80 * HOUR }), /OBSERVATION_INDEX/);
});
test('all transaction components required even when total is present', () => {
  const e = evaluateSnapshot(snapshot()), os = route(e); delete os[0].costComponents.priority;
  assert.equal(trade(e, os, { asOf: TIME + 80 * HOUR }).state, 'ENTRY_INVALID');
});
test('failed entry cannot mark SOL cash to USD without reverse executable conversion', () => {
  const e = evaluateSnapshot(snapshot()), os = route(e);
  Object.assign(os[0], { kind: 'failed', failureConfirmed: true, failure: 'confirmed-unfillable' });
  delete os[0].failureRefundConversion;
  const t = trade(e, os, { asOf: TIME + 80 * HOUR }); assert.equal(t.state, 'ENTRY_INVALID'); assert.equal(t.reason, 'FAILED_ENTRY_CASH_UNPRICED');
});
