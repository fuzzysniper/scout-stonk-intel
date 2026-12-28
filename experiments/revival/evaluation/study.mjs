import { DAY, PROTOCOL_DIGEST, clock, digest, discover, controls, requireThat } from './core.mjs';
import { trade, scenarios, scenarioKey, excursions } from './execution.mjs';
import { chronologicalSplit, report, metrics, pairedInference, portfolioSchedule } from './analysis.mjs';

/** Offline data in, non-authorizing report out. No file intake, services or acquisition. */
export function evaluateStudy(input) {
  requireThat(input?.schema === 'revival-study-input/1' && input.protocolDigest === PROTOCOL_DIGEST, 'STUDY_VERSION');
  requireThat(['synthetic', 'retained-unverified', 'independently-reviewed-retained'].includes(input.kind), 'STUDY_KIND');
  requireThat(clock(input.asOf) && clock(input.enrollmentAnchor) && input.enrollmentAnchor % DAY === 0, 'STUDY_CLOCK');
  requireThat(Array.isArray(input.observations) && input.observations.length <= 100_000, 'OBSERVATION_BOUND');
  const discovery = discover(input.snapshots);
  requireThat(discovery.evaluated.every(e => e.evaluatedAt <= input.asOf && e.evaluatedAt >= input.enrollmentAnchor), 'STUDY_ASOF');
  const split = chronologicalSplit(discovery.events, input.enrollmentAnchor);
  // Build matching over ALL chronological events before separating cohorts. No role reuse.
  const matches = controls(discovery.events, discovery.evaluated);
  const heldoutIds = new Set(split.heldout.map(e => e.mint));
  const heldout = matches.filter(m => heldoutIds.has(m.signal.mint));
  const results = heldout.map(m => {
    const primary = trade(m.signal, input.observations, { asOf: input.asOf });
    return { mint: m.signal.mint, detectedAt: m.signal.evaluatedAt,
      timeToSignalHours: (m.signal.evaluatedAt - m.signal.mintedAt) / 3_600_000,
      completedHourDetectionLagMs: m.signal.evaluatedAt - m.signal.hourEnd,
      primary, secondary: scenarios(m.signal, input.observations, input.asOf, input.scenarioObservations),
      excursions: excursions(m.signal, primary, input.observations, input.asOf),
      matched: m.matched ? trade(m.matched, input.observations, { asOf: input.asOf }) : null,
      momentum: m.momentum ? trade(m.momentum, input.observations, { asOf: input.asOf }) : null,
      random: m.random ? trade(m.random, input.observations, { asOf: input.asOf }) : null,
      regime: m.signal.regime, unmatchedReason: m.unmatchedReason };
  });
  const review = input.review;
  const independentlyReviewed = input.kind === 'independently-reviewed-retained' && review?.protocolDigest === PROTOCOL_DIGEST &&
    clock(review.registrationWitnessedAt) && review.registrationWitnessedAt < input.enrollmentAnchor &&
    digest(review.datasetDigest) && digest(review.externalReviewDigest) && review.rightsAndAuthenticityReviewed === true;
  const coverage = input.coverage;
  const validCoverage = Number.isSafeInteger(coverage?.expectedEvaluations) && coverage.expectedEvaluations > 0 &&
    coverage.expectedEvaluations >= input.snapshots.length && digest(coverage.pointInTimeUniverseDigest) &&
    coverage.includesDeadAndUnindexed === true;
  const pairs = results.filter(r => r.matched).map(r => ({ signal: r.primary, control: r.matched, regime: r.regime }));
  const sensitivities = [{ costMultiplier: 2 }, { delaySeconds: 600 }, { delaySeconds: 900 }, { slippageBps: 200 }, { slippageBps: 500 }].map(options => {
    const observations = input.scenarioObservations?.[scenarioKey(options)] ?? input.observations;
    const pairs = heldout.filter(m => m.matched).map(m => ({
      signal: trade(m.signal, observations, { asOf: input.asOf, ...options }),
      control: trade(m.matched, observations, { asOf: input.asOf, ...options }), regime: m.signal.regime }));
    return { scenario: scenarioKey(options), ...pairedInference(pairs) };
  });
  const output = report({ discovery, trades: results.map(r => r.primary), pairs,
    synthetic: input.kind === 'synthetic', datasetId: input.datasetId,
    universeCoverage: validCoverage ? discovery.evaluated.length / coverage.expectedEvaluations : null,
    review: { independentEvidenceReviewed: independentlyReviewed,
      chronologicalHoldout: input.asOf >= input.enrollmentAnchor + 116 * DAY,
      stressSupported: sensitivities.every(s => s.resolvedPairs > 0 && s.unresolvedPairs === 0 && s.ci95?.[0] > 0) } });
  return { ...output, contractCompatibility: 'PENDING_A_EXACT_CONTRACT',
    cohorts: { anchor: split.anchor, development: split.development.length, embargo: split.embargo.length, heldout: split.heldout.length },
    matching: { matched: pairs.length, unmatchedCount: results.length - pairs.length,
      unmatched: results.filter(r => !r.matched).map(r => ({ mint: r.mint, reason: r.unmatchedReason })) },
    benchmarks: { matched: metrics(results.flatMap(r => r.matched ? [r.matched] : [])),
      momentum: metrics(results.flatMap(r => r.momentum ? [r.momentum] : [])),
      random: metrics(results.flatMap(r => r.random ? [r.random] : [])), cashNominalReturn: 0 },
    capacity: portfolioSchedule(split.heldout), sensitivities, results,
    reviewLimit: 'Offline attestations/hashes are review inputs, not proof of source authenticity, licensing or independently witnessed registration' };
}
