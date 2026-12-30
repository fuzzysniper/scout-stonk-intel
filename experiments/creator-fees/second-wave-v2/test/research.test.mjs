import test from 'node:test';
import assert from 'node:assert/strict';
import { appendResearch, replayResearch, researchSummary, STUDY, PROTOCOL_HASH } from '../research.mjs';
import { fixture, key, NOW } from '../fixtures.mjs';
import { WOFL } from '../../private-preview/lib/wave-intelligence-policy.mjs';
import { woflReview } from '../case-wofl.mjs';
const control = (n = 901) => { const s = fixture({ mint: key(n) }); for (const a of s.actors.slice(1))
    a.classification = 'ambiguous'; return s; };
const scan = (snapshots = [fixture()], at = NOW) => ({ kind: 'scan', at, synthetic: true, activate: false, universe: { scope: 'SYNTHETIC finite fixtures', expected: snapshots.length, complete: true }, candidates: snapshots.map(snapshot => ({ snapshot })) });
const tick = at => ({ kind: 'tick', at, synthetic: true, activate: false });
const obs = (s, at = NOW + 300000, extra = {}) => ({ kind: 'observation', at, synthetic: s.synthetic, activate: false, mint: s.mint, pool: s.pool, quoteMint: s.quoteMint, status: 'observed', source: 'SYNTHETIC ONLY', responseSha256: 'd'.repeat(64), sourceAt: at, priceUsd: 6.15, liquidityUsd: 50000, ...extra });
function shift(s, delta) { for (const key of Object.keys(s)) {
    if (['at', 'start', 'end', 'ts', 'asOf', 'knownAt', 'receivedAt', 'sourceAt'].includes(key) && typeof s[key] === 'number')
        s[key] += delta;
    else if (s[key] && typeof s[key] === 'object')
        shift(s[key], delta);
} return s; }
test('point-in-time first detections, matched control and immutable classification', () => { const s = fixture(), r = appendResearch([], scan([s, control()])), v = replayResearch(r); assert.equal(v.entries.length, 2); assert.equal(v.entries[0].role, 'signal'); assert.equal(v.entries[1].role, 'control'); assert.equal(v.entries[1].parent, v.entries[0].id); assert.equal(v.firstDetections[0].at, NOW); assert.equal(researchSummary(r).cohorts.synthetic.horizons['5m'].signal.pending, 1); });
test('all six horizons, +100 then failed recovery; sampled extremes and failure time do not imply intraperiod coverage', () => { const s = fixture(); let r = appendResearch([], scan([s])); for (const [h, multiple] of [['5m', 2], ['15m', 1.2], ['1h', 1], ['6h', .7], ['24h', .1], ['72h', .05]])
    r = appendResearch(r, obs(s, NOW + STUDY.horizons[h], { priceUsd: 3.075 * multiple, liquidityUsd: h === '72h' ? 0 : 50000 })); const q = researchSummary(r), p = q.paths[0]; assert.equal(p.sampledFavorablePct, 100); assert.equal(p.sampledAdversePct, -95); assert.equal(p.timeToObservedBreakoutMs, 300000); assert.equal(p.firstObservedFailureMs, 21600000); assert.equal(p.completeIntraperiodExtrema, false); assert.equal(q.cohorts.synthetic.horizons['72h'].signal.observedFailures, 1); assert.equal(p.outcomes['72h'].liquidityChangePct, -100); assert.equal(q.genuineValidatedSamples, 0); });
test('later qualifying control is retained; separate later first-detection outcome does not pool duplicates', () => { let r = appendResearch([], scan([fixture(), control()])); const at = NOW + 900000, s = shift(fixture({ mint: key(901) }), 900000); r = appendResearch(r, scan([s], at)); const v = replayResearch(r); assert.equal(v.entries.length, 2); assert.equal(v.firstDetections.length, 2); assert.equal(v.entries[1].role, 'control'); assert.equal(researchSummary(r).firstDetectionOutcomes[1].alreadyControl, true); });
test('first evidence/classification cannot be updated by later state or new pool', () => { let r = appendResearch([], scan()); const first = r[0].hash; const s = shift(fixture(), 900000); s.pool = key(450); for (const t of s.trades)
    t.pool = s.pool; for (const e of s.evidence)
    if (e.pool === fixture().pool)
        e.pool = s.pool; r = appendResearch(r, scan([s], NOW + 900000)); const v = replayResearch(r); assert.equal(r[0].hash, first); assert.equal(v.entries.length, 1); assert.equal(v.entries[0].pool, fixture().pool); assert.equal(v.decisions[1].result.primaryState, 'INSUFFICIENT EVIDENCE'); });
test('same scan duplicate mint across pools rejected', () => { const a = fixture(), b = fixture(); b.pool = key(22); assert.throws(() => appendResearch([], scan([a, b])), /duplicate_or_missing_mint/); });
for (const [label, extra, state] of [
    ['not listed', { status: 'not_listed', sourceAt: null }, 'not_listed'], ['timeout', { status: 'source_error', sourceAt: null, responseSha256: null }, 'source_error'],
    ['confirmed removal', { status: 'confirmed_pool_removed', sourceAt: null, removalEvidenceSha256: 'f'.repeat(64) }, 'confirmed_pool_removed'],
    ['unproved removal', { status: 'confirmed_pool_removed', sourceAt: null }, 'invalid_first_receipt'], ['future source', { sourceAt: NOW + 300001 }, 'invalid_first_receipt'],
    ['stale source', { sourceAt: NOW + 239999 }, 'invalid_first_receipt'], ['wrong pool', { pool: key(299) }, 'invalid_first_receipt'], ['wrong quote', { quoteMint: key(292) }, 'invalid_first_receipt'], ['malformed price', { priceUsd: 0 }, 'invalid_first_receipt']
])
    test(label + ' remains frozen despite a later favorable replacement', () => { const s = fixture(); let r = appendResearch([], scan([s])); r = appendResearch(r, obs(s, NOW + 300000, extra)); r = appendResearch(r, obs(s, NOW + 300001, { priceUsd: 300 })); const q = researchSummary(r); assert.equal(q.paths[0].outcomes['5m'].state, state); assert.equal(q.paths[0].outcomes['5m'].returnPct, null); assert.equal(q.cohorts.synthetic.horizons['5m'].signal.missing, 1); assert.equal(q.cohorts.synthetic.horizons['5m'].signal.missingAsFullLossMeanPct, -100); assert.equal(replayResearch(r).receipts.length, 2); });
test('inclusive deadline; late receipt is preserved without backfill', () => { const s = fixture(), base = appendResearch([], scan([s])), deadline = NOW + 300000 + STUDY.graceMs; assert.equal(researchSummary(appendResearch(base, obs(s, deadline))).paths[0].outcomes['5m'].state, 'observed'); const r = appendResearch(base, obs(s, deadline + 1)); assert.equal(replayResearch(r).receipts.length, 1); assert.equal(researchSummary(r).paths[0].outcomes['5m'].state, 'missing'); });
test('price outcomes for disappeared candidates remain censored, never removed or silently zero', () => { let r = appendResearch([], scan([fixture(), control()])); r = appendResearch(r, tick(NOW + STUDY.horizons['72h'] + 180001)); const q = researchSummary(r); for (const h of Object.keys(STUDY.horizons)) {
    assert.equal(q.cohorts.synthetic.horizons[h].signal.missing, 1);
    assert.equal(q.cohorts.synthetic.horizons[h].control.missing, 1);
    assert.equal(q.cohorts.synthetic.horizons[h].matched.missingPairOutcomes, 1);
    assert.equal(q.cohorts.synthetic.horizons[h].signal.meanPriceReturnPct, null);
} });
test('unmatched and missing universe rows are explicit, no forced matches', () => { const e = scan(); e.universe.expected = 10; e.universe.complete = false; const r = appendResearch([], e), q = researchSummary(r); assert.equal(q.coverage.scans[0].missing, 9); assert.equal(q.cohorts.synthetic.horizons['5m'].matched.unmatched, 1); });
test('later falling classification uses original frozen detection, never supplied arbitrary previous object', () => { let r = appendResearch([], scan()); const s = shift(fixture(), 900000); s.market.at(-1).priceUsd = .5; s.previous = { primaryState: 'SAFE' }; r = appendResearch(r, scan([s], NOW + 900000)); const v = replayResearch(r); assert.equal(v.decisions[1].result.primaryState, 'FAILED RECOVERY'); assert.equal(v.firstDetections[0].result.primaryState, 'ABSORBING SUPPLY'); });
test('late classification with a historical source receipt cannot rewrite previous detection', () => { const s = fixture(); s.evidence[0].receivedAt++; let r = appendResearch([], scan([s])); r = appendResearch(r, scan([shift(fixture(), 900000)], NOW + 900000)); assert.equal(replayResearch(r).firstDetections[0].at, NOW + 900000); assert.equal(researchSummary(r).coverage.failures[0].code, 'INVALID_DECISION'); assert.throws(() => appendResearch(r, scan()), /clock/); });
test('hash-chain and independently retained head reject tampering or truncation; unanchored log is disclosed', () => { const a = appendResearch([], scan()), b = appendResearch(a, tick(NOW + 1)); assert.equal(replayResearch(b, { expectedHead: b.at(-1).hash }).anchored, true); assert.throws(() => replayResearch(a, { expectedHead: b.at(-1).hash }), /anchor/); const corrupt = structuredClone(b); corrupt[0].event.at++; assert.throws(() => replayResearch(corrupt), /chain/); assert.equal(replayResearch(a).anchored, false); assert.match(PROTOCOL_HASH, /^[a-f0-9]{64}$/); });
test('30–50 declared target cannot promote synthetic samples or claim statistical power', () => { const snapshots = Array.from({ length: 30 }, (_, i) => fixture({ mint: key(900 + i) })); const r = researchSummary(appendResearch([], scan(snapshots))); assert.equal(r.cohorts.synthetic.count, 30); assert.equal(r.genuineValidatedSamples, 0); assert.equal(r.plan.targetIsNotStatisticalPower, true); assert.equal(r.conclusion, 'INSUFFICIENT EVIDENCE'); });
test('WOFL case is genuine provider context only, with non-WSOL identity and no sale inference', () => { const r = woflReview(); assert.equal(r.primaryState, 'INSUFFICIENT EVIDENCE'); assert.equal(r.mint, WOFL); assert.equal(r.synthetic, false); assert.equal(r.sourceContext.exactMintReportedPairs[0].quoteMint, '6GmAFSYs4gk3FDao5FzzySQpPZaWsa4rUJHacpMpUNgx'); assert.equal(r.sourceContext.finalizedTransactionsVerified, 0); assert.equal(r.genuineProspectiveSamples, 0); assert.equal(r.evidenceConfidence.state, 'genuine_provider_context_only'); });
function quote(s, side, at) { return { mint: s.mint, pair: s.pool, quoteMint: s.quoteMint, baseDecimals: s.baseDecimals, side, synthetic: true, source: 'SYNTHETIC exact-size quote', responseSha256: 'b'.repeat(64), observedAt: at, expiresAt: at + 30000, conversionEvidence: 'same_quote_usd_at_receipt', evidence: 'exact_size_quote', feesComplete: true, slippageIncluded: true, routeRestrictionsKnown: true, transactionCostUsd: 1, failure: false, ...(side === 'buy' ? { inputUsd: 100, outputTokens: 30, outputTokenRaw: '30000000' } : { inputTokens: 30, inputTokenRaw: '30000000', outputUsd: 120 }) }; }
test('friction estimates require exact-size token amounts, source time, quote identity and fees', () => { const s = fixture(), e = scan([s]); e.candidates[0].execution = { 100: quote(s, 'buy', NOW) }; const o = obs(s, NOW + 300000, { execution: { 100: quote(s, 'sell', NOW + 300000) } }); const r = researchSummary(appendResearch(appendResearch([], e), o)); const friction = r.paths[0].outcomes['5m'].friction; assert.equal(friction[100].estimatedNetReturnPct, 18); assert.equal(friction[100].quoteVsSpotReturnDifferencePoints, 82); assert.equal(friction[500].state, 'unavailable'); for (const mutate of [q => q.feesComplete = false, q => q.quoteMint = key(333), q => q.observedAt++, q => q.inputTokens = 31, q => q.inputTokenRaw = '30000001', q => delete q.inputTokenRaw, q => q.baseDecimals = 9]) {
    const bad = structuredClone(o);
    mutate(bad.execution[100]);
    const x = researchSummary(appendResearch(appendResearch([], e), bad));
    assert.equal(x.paths[0].outcomes['5m'].friction[100].state, 'unavailable');
} });
test('failure accounting, activation denial and record cap never retry or reset earlier results', () => { let r = appendResearch([], scan()); r = appendResearch(r, { kind: 'failure', at: NOW + 1, synthetic: true, activate: false, code: 'TIMEOUT', mint: fixture().mint }); assert.equal(researchSummary(r).coverage.failures.length, 1); assert.throws(() => appendResearch(r, { ...tick(NOW + 2), activate: true }), /activation/); assert.throws(() => replayResearch(Array(2001).fill({})), /record_cap/); });
test('all required mobile output fields remain present on unavailable and valid cases', async () => { const { evaluateIntelligence } = await import('../../private-preview/lib/wave-intelligence.mjs'); const fields = ['primaryState', 'secondaryStates', 'distributionVelocity', 'distributionTrend', 'remainingInventory', 'independentAccumulation', 'whaleRetention', 'absorptionEvidence', 'signalReasons', 'invalidationConditions', 'dataCoverage', 'evidenceConfidence', 'observedAt']; for (const r of [evaluateIntelligence(null), evaluateIntelligence(fixture()), woflReview()])
    for (const k of fields)
        assert.ok(k in r, k); });
test('local append/restart, stale head and partial append fail closed without history deletion', async () => { const fs = await import('node:fs'), os = await import('node:os'), path = await import('node:path'); const { main } = await import('../cli.mjs'); const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'wave2-')), journal = path.join(dir, 'events.jsonl'), event = path.join(dir, 'input.json'); try {
    fs.writeFileSync(event, JSON.stringify(scan()));
    const r = main(['append', journal, event, '0'.repeat(64)]);
    assert.equal(main(['report', journal, r.head]).coverage.decisions, 1);
    assert.throws(() => main(['append', journal, event, '0'.repeat(64)]), /anchor/);
    fs.mkdirSync(journal + '.lock');
    assert.throws(() => main(['append', journal, event, r.head]), /EEXIST/);
    fs.rmdirSync(journal + '.lock');
    fs.appendFileSync(journal, 'partial');
    assert.throws(() => main(['report', journal, r.head]), /PARTIAL/);
}
finally {
    fs.rmSync(dir, { recursive: true, force: true });
} });
test('descriptive accumulation without observed prior reset cannot enroll as a second-wave recovery', () => { const s = fixture(); for (const p of s.market)
    if (p.ts < NOW - 3600000)
        p.priceUsd = 3.1; const r = researchSummary(appendResearch([], scan([s]))); assert.equal(r.coverage.decisions, 1); assert.equal(r.coverage.eligibility[0].majorReset, false); assert.equal(r.cohorts.synthetic.count, 0); });
