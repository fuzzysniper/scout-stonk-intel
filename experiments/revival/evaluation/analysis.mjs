import { DAY, HOUR, hash, finite, requireThat, protocol, PROTOCOL_DIGEST } from './core.mjs';

const mean = xs => xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null;
const percentile = (xs, p) => {
  if (!xs.length) return null;
  const sorted = [...xs].sort((a, b) => a - b), at = (xs.length - 1) * p;
  const lo = Math.floor(at), hi = Math.ceil(at);
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (at - lo);
};
const resolved = t => t && ['CLOSED', 'ENTRY_FAILED', 'EXIT_FAILED'].includes(t.state) && finite(t.netReturn, -1);

export function metrics(trades) {
  const net = trades.filter(resolved).map(t => t.netReturn);
  const positive = net.filter(x => x > 0).sort((a, b) => b - a);
  const gains = positive.reduce((a, b) => a + b, 0);
  const sorted = [...net].sort((a, b) => b - a);
  const tail = [...net].sort((a, b) => a - b).slice(0, Math.max(1, Math.ceil(net.length * 0.05)));
  const entered = trades.filter(t => t.entryAt !== null && t.state !== 'ENTRY_FAILED');
  const unknown = trades.filter(t => !resolved(t));
  const counts = Object.fromEntries([...new Set(trades.map(t => t.state))].sort().map(s => [s, trades.filter(t => t.state === s).length]));
  return { attempts: trades.length, resolved: net.length, unknown: unknown.length, counts,
    meanNet: mean(net), medianNet: percentile(net, 0.5), p05: percentile(net, 0.05), cvar05: mean(tail),
    winRate: net.length ? net.filter(x => x > 0).length / net.length : null,
    denominator: 'resolved intention-to-attempt only; missing/censored counts separate',
    expectancy: mean(net), exitability: entered.length ? trades.filter(t => t.state === 'CLOSED').length / entered.length : null,
    top1PositiveContribution: gains ? positive[0] / gains : null,
    top5PositiveContribution: gains ? positive.slice(0, 5).reduce((a, b) => a + b, 0) / gains : null,
    leaveTop1Mean: mean(sorted.slice(1)), leaveTop5Mean: mean(sorted.slice(5)),
    fullLossSensitivityMean: mean(trades.map(t => resolved(t) ? t.netReturn : -1)),
    upperMeanBound: unknown.length ? null : mean(net),
    missingEntryCashSensitivityMean: mean(trades.map(t => resolved(t) ? t.netReturn : t.state.startsWith('ENTRY_') ? 0 : -1)),
    intervalMeaning: unknown.length ? 'unknown upper bound; full-loss lower sensitivity, not estimated expected loss' : 'all supplied attempts resolved' };
}

export function chronologicalSplit(events, enrollmentAnchor) {
  requireThat(Number.isSafeInteger(enrollmentAnchor) && enrollmentAnchor > 0 && enrollmentAnchor % DAY === 0, 'ENROLLMENT_ANCHOR');
  const anchor = enrollmentAnchor;
  requireThat(events.every(e => e.evaluatedAt >= anchor), 'EVENT_BEFORE_ENROLLMENT');
  return { anchor, development: events.filter(e => e.evaluatedAt < anchor + 28 * DAY),
    embargo: events.filter(e => e.evaluatedAt >= anchor + 28 * DAY && e.evaluatedAt < anchor + 32 * DAY),
    heldout: events.filter(e => e.evaluatedAt >= anchor + 32 * DAY) };
}

// UTC Monday blocks; resampling whole pairs retains within-week cross-token dependence.
const week = time => Math.floor((time - 4 * DAY) / (7 * DAY));
export function pairedInference(pairs, seed = 'REVIVAL-V0-B-1|bootstrap') {
  requireThat(pairs.length <= 100_000, 'PAIR_BOUND');
  const allRoles = new Set();
  for (const p of pairs) {
    requireThat(p.signal.mint !== p.control.mint && !allRoles.has(p.signal.mint) && !allRoles.has(p.control.mint), 'PRIMARY_MINT_REUSE');
    allRoles.add(p.signal.mint); allRoles.add(p.control.mint);
  }
  const ready = pairs.filter(p => resolved(p.signal) && resolved(p.control));
  const differences = ready.map(p => p.signal.netReturn - p.control.netReturn);
  const blocks = new Map();
  for (let i = 0; i < ready.length; i++) {
    const key = week(ready[i].signal.detectedAt);
    blocks.set(key, [...(blocks.get(key) ?? []), differences[i]]);
  }
  const groups = [...blocks.entries()].sort((a, b) => a[0] - b[0]).map(x => x[1]);
  const bootstrap = [];
  if (groups.length >= 12) {
    for (let r = 0; r < 2000; r++) {
      let total = 0, n = 0;
      for (let b = 0; b < groups.length; b++) {
        const index = Number(BigInt(`0x${hash(`${seed}:${r}:${b}`).slice(0, 16)}`) % BigInt(groups.length));
        total += groups[index].reduce((a, v) => a + v, 0); n += groups[index].length;
      }
      bootstrap.push(total / n);
    }
  }
  const sorted = [...differences].sort((a, b) => b - a);
  const regimeMeans = Object.fromEntries(['negative', 'nonnegative', 'unknown'].map(regime => {
    const values = ready.filter(p => p.regime === regime).map(p => p.signal.netReturn - p.control.netReturn);
    return [regime, { count: values.length, mean: mean(values) }];
  }));
  return { pairs: pairs.length, resolvedPairs: ready.length, unresolvedPairs: pairs.length - ready.length,
    meanDifference: mean(differences), medianDifference: percentile(differences, 0.5), weeks: groups.length,
    ci95: bootstrap.length ? [percentile(bootstrap, 0.025), percentile(bootstrap, 0.975)] : null,
    leaveTop1Difference: mean(sorted.slice(1)), leaveTop5Difference: mean(sorted.slice(5)), regimeMeans,
    uncertainty: 'week-cluster percentile interval, exploratory with few clusters; heavy-tail and unknown cross-week dependence remain',
    missingBound: pairs.length === ready.length ? null : 'paired difference unbounded without a finite bound on missing control returns' };
}

// Fixed capital accounting is separate from the opportunity-level statistical estimand.
export function portfolioSchedule(events, horizonHours = 24) {
  requireThat([1, 6, 24, 72].includes(horizonHours), 'HORIZON');
  const active = [], seen = new Set(), accepted = [], capacityRejected = [], duplicateRejected = [];
  for (const e of [...events].sort((a, b) => a.evaluatedAt - b.evaluatedAt || a.mint.localeCompare(b.mint))) {
    if (seen.has(e.mint)) { duplicateRejected.push(e.mint); continue; }
    seen.add(e.mint);
    while (active.length && active[0] <= e.evaluatedAt) active.shift();
    if (active.length === 10) { capacityRejected.push(e.mint); continue; }
    // Latest possible entry + horizon + exit tolerance. No early favorable capital release.
    active.push(e.evaluatedAt + 600_000 + horizonHours * HOUR + 300_000);
    active.sort((a, b) => a - b); accepted.push(e.mint);
  }
  return { capitalUsd: 1000, allocationUsd: 100, slots: 10, accepted, capacityRejected, duplicateRejected,
    meaning: 'capacity-only schedule; not NAV, compounding or an aggregate portfolio return' };
}

export function researchState({ synthetic, inference, coverage, outcomeCoverage, exitability, independentReview,
  chronologicalHoldout, stressSupported, top5PositiveContribution }) {
  const quality = !synthetic && independentReview === true && chronologicalHoldout === true &&
    inference.resolvedPairs >= protocol.inference.planningN && inference.weeks >= 12 &&
    inference.regimeMeans.negative.count >= 100 && inference.regimeMeans.nonnegative.count >= 100 &&
    finite(coverage, 0.95, 1) && finite(outcomeCoverage, 0.95, 1) && finite(exitability, 0.95, 1) &&
    inference.unresolvedPairs === 0 && inference.ci95 !== null && stressSupported === true;
  if (!quality) return 'INSUFFICIENT EVIDENCE';
  if (inference.ci95[0] > 0.05 && inference.leaveTop5Difference > 0 &&
    inference.regimeMeans.negative.mean > 0 && inference.regimeMeans.nonnegative.mean > 0 &&
    finite(top5PositiveContribution, 0, 0.5)) return 'PROMISING — REQUIRES PROSPECTIVE VALIDATION';
  return 'NO DEMONSTRATED EDGE';
  // REPLICATED is deliberately not assignable by this one-cohort engine.
}

export function report({ discovery, trades, pairs = [], synthetic = true, datasetId = 'synthetic-demo',
  universeCoverage = null, review = null }) {
  const summary = metrics(trades), inference = pairedInference(pairs);
  synthetic = synthetic || trades.some(t => t.sourceKind !== 'retained') || discovery.evaluated.some(e => e.sourceKind !== 'retained');
  const count = synthetic || review?.independentEvidenceReviewed !== true ? 0 : trades.filter(t => t.sourceKind === 'retained').length;
  const state = researchState({ synthetic, inference, coverage: universeCoverage,
    outcomeCoverage: trades.length ? summary.resolved / trades.length : 0, exitability: summary.exitability,
    independentReview: review?.independentEvidenceReviewed === true, chronologicalHoldout: review?.chronologicalHoldout === true,
    stressSupported: review?.stressSupported === true, top5PositiveContribution: summary.top5PositiveContribution });
  return { schema: 'revival-research-report/1', protocolDigest: PROTOCOL_DIGEST, datasetId,
    state, synthetic, genuineSampleCount: count, suppliedAttempts: trades.length, sourceGo: false, activate: false,
    headline: synthetic ? 'Mechanics demonstration only — zero genuine samples' : state,
    economicFeasibility: 'Not established; exact-size routes, all costs and failed exits must be independently evidenced',
    coverage: { suppliedEvaluations: discovery.evaluatedCount, accepted: discovery.evaluated.length,
      invalid: discovery.rejected.length, firstSignals: discovery.events.length, universeCoverage,
      warning: 'Dataset hashes and review references do not authenticate a provider or establish data rights' },
    summary, inference, limitations: ['No live acquisition or trading', 'No full-market coverage claim',
      'Historical quotes are not guaranteed fills', 'Unresolved costs/outcomes prevent positive research claims',
      'A contract compatibility and independent evidence review are separate gates'],
    falsifiers: ['Held-out net matched advantage fails the preregistered threshold',
      'Costs, failed exits, detection delay or missing-data sensitivity erase apparent advantage',
      'A few winners or one regime explain the result', 'Point-in-time coverage or source rights cannot be established'] };
}
