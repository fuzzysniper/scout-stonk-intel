import test from 'node:test';
import assert from 'node:assert/strict';
import { DAY, HOUR, discover, controls, evaluateSnapshot } from '../../experiments/revival/evaluation/core.mjs';
import { trade } from '../../experiments/revival/evaluation/execution.mjs';
import { metrics, chronologicalSplit, pairedInference, portfolioSchedule, researchState, report } from '../../experiments/revival/evaluation/analysis.mjs';
import { snapshot, fakeMint, route, demo, TIME } from '../../experiments/revival/evaluation/synthetic.mjs';

const e = index => evaluateSnapshot(snapshot(index));
const candidate = index => evaluateSnapshot(snapshot(index, false));
const closed = (index, value, week = 0) => ({ mint: fakeMint(index), sourceKind: 'synthetic', state: 'CLOSED',
  netReturn: value, entryAt: TIME + 300000, detectedAt: TIME + week * 7 * DAY });

test('matched controls only available by signal from same eligible hour', () => {
  const signal = e(1), good = candidate(2), future = candidate(3), previous = candidate(4);
  future.evaluatedAt++; previous.hourEnd -= HOUR;
  const result = controls([signal], [future, previous, good])[0];
  assert.equal(result.matched.mint, good.mint); assert.equal(result.matched.evaluatedAt, signal.evaluatedAt);
});
test('matching calipers fixed in advance, unmatched kept', () => {
  const bad = candidate(2); bad.liquidityUsd = 40000;
  const result = controls([e(1)], [bad])[0]; assert.equal(result.matched, null); assert.equal(result.unmatchedReason, 'NO_PREDECLARED_MATCH');
});
test('control can later qualify or die; no future survivor exclusion', () => {
  const later = e(2); later.evaluatedAt += HOUR; later.hourEnd += HOUR;
  const c = candidate(2), results = controls([e(1), later], [c]);
  assert.equal(results[0].matched.mint, c.mint); assert.equal(results[1].matched, null);
  assert.equal(results[1].unmatchedReason, 'PRIOR_PRIMARY_ROLE');
});
test('control no replacement and primary-role duplication prevented', () => {
  const results = controls([e(1), e(2)], [candidate(3)]);
  assert.equal(results.filter(x => x.matched).length, 1);
});
test('seeded random matching reproducible regardless input order', () => {
  const cs = [candidate(2), candidate(3), candidate(4)];
  assert.deepEqual(controls([e(1)], cs), controls([e(1)], cs.reverse()));
});
test('momentum baseline maximizes then-observable prior return', () => {
  const a = candidate(2), b = candidate(3); b.momentum = 0.1;
  assert.equal(controls([e(1)], [a, b])[0].momentum.mint, b.mint);
});
test('cash benchmark is explicit nominal zero, not token return', () => assert.equal(controls([e(1)], [candidate(2)])[0].cashReturn, 0));
test('split anchor is enrollment, never first winning signal', () => {
  const anchor = Math.floor(TIME / DAY) * DAY;
  const xs = [0, 28, 31, 32, 116].map((d, i) => ({ mint: fakeMint(i), evaluatedAt: anchor + d * DAY }));
  const split = chronologicalSplit(xs, anchor);
  assert.equal(split.development.length, 1); assert.equal(split.embargo.length, 2); assert.equal(split.heldout.length, 2);
  assert.throws(() => chronologicalSplit(xs));
});
test('overlapping positions bounded to fixed ten slots, no double mint', () => {
  const xs = Array.from({ length: 12 }, (_, i) => e(i + 1)); const out = portfolioSchedule([...xs, xs[0]]);
  assert.equal(out.accepted.length, 10); assert.equal(out.capacityRejected.length, 2); assert.equal(out.duplicateRejected.length, 1);
});
test('capital release uses latest possible exit, not favorable actual exit', () => {
  const xs = Array.from({ length: 10 }, (_, i) => e(i + 1)), later = e(20);
  later.evaluatedAt += 24 * HOUR + 899999;
  assert.equal(portfolioSchedule([...xs, later]).capacityRejected.length, 1);
  later.evaluatedAt++; assert.equal(portfolioSchedule([...xs, later]).accepted.length, 11);
});
test('missing/dead coins remain in result denominator and downside sensitivity', () => {
  const m = metrics([closed(1, 1), closed(2, -1), { ...closed(3, null), state: 'EXIT_MISSING' }]);
  assert.equal(m.attempts, 3); assert.equal(m.resolved, 2); assert.equal(m.unknown, 1);
  assert.equal(m.meanNet, 0); assert.equal(m.fullLossSensitivityMean, -1 / 3); assert.equal(m.upperMeanBound, null);
});
test('median even N, tails, win rate and winner dependence', () => {
  const m = metrics([closed(1, -1), closed(2, 0), closed(3, 0.1), closed(4, 10)]);
  assert.equal(m.medianNet, 0.05); assert.equal(m.winRate, 0.5); assert.equal(m.cvar05, -1);
  assert.ok(m.top1PositiveContribution > 0.99); assert.ok(m.leaveTop1Mean < 0);
});
test('empty report never manufactures values', () => {
  const m = metrics([]); assert.equal(m.meanNet, null); assert.equal(m.winRate, null); assert.equal(m.exitability, null);
  assert.equal(pairedInference([]).ci95, null);
});
test('same mint cannot appear in both sides or multiple pairs', () => {
  assert.throws(() => pairedInference([{ signal: closed(1, 1), control: closed(1, 0) }]));
  assert.throws(() => pairedInference([{ signal: closed(1, 1), control: closed(2, 0) }, { signal: closed(3, 1), control: closed(2, 0) }]));
});
test('few week clusters cannot get precise bootstrap interval', () => {
  assert.equal(pairedInference([{ signal: closed(1, 1), control: closed(2, 0), regime: 'negative' }]).ci95, null);
});
test('week-pair block bootstrap deterministic, exposes winner sensitivity', () => {
  const pairs = Array.from({ length: 24 }, (_, i) => ({ signal: closed(2 * i + 1, i === 0 ? 10 : -0.01, i % 12),
    control: closed(2 * i + 2, 0, i % 12), regime: i % 2 ? 'negative' : 'nonnegative' }));
  const a = pairedInference(pairs); assert.deepEqual(a, pairedInference(pairs));
  assert.equal(a.weeks, 12); assert.ok(a.meanDifference > 0); assert.ok(a.leaveTop1Difference < 0); assert.ok(a.ci95[0] <= 0);
});
test('missing control return has unbounded paired difference, not imputed cash', () => {
  const p = { signal: closed(1, 1), control: { ...closed(2, null), state: 'EXIT_MISSING' }, regime: 'negative' };
  const a = pairedInference([p]); assert.equal(a.resolvedPairs, 0); assert.match(a.missingBound, /unbounded/);
});
const quality = () => ({ synthetic: false, independentReview: true, chronologicalHoldout: true, stressSupported: true,
  coverage: 0.99, outcomeCoverage: 1, exitability: 0.99, top5PositiveContribution: 0.1,
  inference: { resolvedPairs: 1568, unresolvedPairs: 0, weeks: 12, ci95: [0.06, 0.1], leaveTop5Difference: 0.05,
    regimeMeans: { negative: { count: 784, mean: 0.07 }, nonnegative: { count: 784, mean: 0.08 } } } });
test('only all adequate predefined gates permit PROMISING, never replicated', () => {
  assert.equal(researchState(quality()), 'PROMISING — REQUIRES PROSPECTIVE VALIDATION');
  const q = quality(); q.inference.ci95 = [-0.01, 0.1]; assert.equal(researchState(q), 'NO DEMONSTRATED EDGE');
});
for (const [name, mutate] of [
  ['synthetic', q => q.synthetic = true], ['unreviewed', q => q.independentReview = false],
  ['not held out', q => q.chronologicalHoldout = false], ['stress missing', q => q.stressSupported = false],
  ['coverage', q => q.coverage = 0.94], ['coverage unknown', q => q.coverage = null],
  ['missing outcomes', q => q.outcomeCoverage = 0.94], ['exitability', q => q.exitability = 0.94],
  ['underpowered', q => q.inference.resolvedPairs = 1567], ['few weeks', q => q.inference.weeks = 11],
  ['one regime', q => q.inference.regimeMeans.negative.count = 99], ['unknown pair', q => q.inference.unresolvedPairs = 1],
]) test(`INSUFFICIENT for ${name}, regardless apparent profits`, () => { const q = quality(); mutate(q); assert.equal(researchState(q), 'INSUFFICIENT EVIDENCE'); });
test('outlier and regime dependence cannot pass', () => {
  for (const mutate of [q => q.top5PositiveContribution = 0.51, q => q.inference.leaveTop5Difference = -0.01,
    q => q.inference.regimeMeans.negative.mean = 0]) {
    const q = quality(); mutate(q); assert.equal(researchState(q), 'NO DEMONSTRATED EDGE');
  }
});
test('cannot relabel a synthetic demonstration as genuine', () => {
  const d = discover([snapshot()]), t = trade(d.events[0], route(d.events[0]), { asOf: TIME + 80 * HOUR });
  const r = report({ discovery: d, trades: [t], synthetic: false, review: { independentEvidenceReviewed: true } });
  assert.equal(r.synthetic, true); assert.equal(r.genuineSampleCount, 0); assert.equal(r.activate, false);
});
test('reproducible complete demonstration: winners rugs stale manipulation unavailable and late bars', () => {
  const a = demo(); assert.deepEqual(a, demo()); assert.equal(a.report.genuineSampleCount, 0);
  assert.equal(a.report.state, 'INSUFFICIENT EVIDENCE'); assert.equal(a.sourceCalls, 0);
  assert.equal(a.outcomes.length, 7); assert.equal(a.rejected[0].code, 'LATE_BAR');
  assert.equal(a.outcomes.find(o => o.fixture === 'SYNTHETIC rug').primary.state, 'EXIT_FAILED');
});
