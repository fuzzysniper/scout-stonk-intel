// Separate versioned cohort: does not mutate, migrate or pool the original V1 journal.
import { createHash } from 'node:crypto';
import { canonical } from '../private-preview/lib/wave-input.mjs';
import { isMint } from '../private-preview/lib/contract.mjs';
import { evaluateIntelligence } from '../private-preview/lib/wave-intelligence.mjs';
import { INTELLIGENCE_POLICY, INTELLIGENCE_VERSION, WOFL } from '../private-preview/lib/wave-intelligence-policy.mjs';
import { executionScenario, uncertainty } from '../radar-worker/hosted/performance.mjs';
export const STUDY = Object.freeze({ version: 'second-wave-study/2', horizons: Object.freeze({ '5m': 300000, '15m': 900000, '1h': 3600000, '6h': 21600000, '24h': 86400000, '72h': 259200000 }), graceMs: 180000, receiptLagMs: 60000, signalStates: Object.freeze(['ABSORBING SUPPLY', 'POSSIBLE EXHAUSTION', 'INDEPENDENT ACCUMULATION']), controlStates: Object.freeze(['ACTIVE DISTRIBUTION', 'DISTRIBUTION SLOWING']), minInitialDrawdown: .5, minConsolidationMs: 1800000, plannedSignalsMin: 30, plannedSignalsMax: 50, maxRecords: 2000, maxCandidates: 50, matchDrawdown: .1, matchLiquidityMultiple: 2, sizes: Object.freeze([100, 500, 1000]), failurePriceMultiple: .85, failureLiquidityMultiple: .65 });
export const hash = x => createHash('sha256').update(canonical(x)).digest('hex');
export const PROTOCOL_HASH = hash({ INTELLIGENCE_VERSION, INTELLIGENCE_POLICY, STUDY });
const EMPTY = '0'.repeat(64), need = (c, e) => { if (!c)
    throw Error(e); }, time = n => Number.isSafeInteger(n) && n > 0;
const positive = n => Number.isFinite(n) && n > 0 && n <= 1e15;
const same = (a, b) => a.mint === b.mint && a.pool === b.pool && a.quoteMint === b.quoteMint;
const receipt = o => typeof o.source === 'string' && o.source.length > 0 && o.source.length <= 120 && /^[a-f0-9]{64}$/.test(o.responseSha256 ?? '');
const finite = n => Number.isFinite(n) ? n : null;
const mean = v => v.length ? finite(v.reduce((a, b) => a + b / v.length, 0)) : null;
const median = v => { const s = [...v].sort((a, b) => a - b); return s.length ? s[(s.length - 1) >> 1] / 2 + s[s.length >> 1] / 2 : null; };
export function appendResearch(records, event) { replayResearch(records); const e = JSON.parse(JSON.stringify(event)); need(JSON.stringify(e).length <= 16000000, 'event_size'); const record = { version: STUDY.version, protocol: PROTOCOL_HASH, sequence: records.length + 1, previous: records.at(-1)?.hash ?? EMPTY, event: e }; record.hash = hash(record); const next = [...records, record]; replayResearch(next); return next; }
export function replayResearch(records, { expectedHead = null } = {}) {
    need(Array.isArray(records) && records.length <= STUDY.maxRecords, 'record_cap');
    let head = EMPTY, now = 0;
    const decisions = [], entries = [], receipts = [], failures = [], scans = [], firstDetections = new Map();
    for (let i = 0; i < records.length; i++) {
        const r = records[i], { hash: checksum, ...body } = r;
        need(r.version === STUDY.version && r.protocol === PROTOCOL_HASH && r.sequence === i + 1 && r.previous === head && checksum === hash(body), 'chain_or_policy');
        head = checksum;
        const e = r.event;
        need(time(e.at) && e.at >= now && e.activate === false && typeof e.synthetic === 'boolean', 'clock_or_activation');
        now = e.at;
        need(['scan', 'observation', 'failure', 'tick'].includes(e.kind), 'event_kind');
        if (e.kind === 'tick')
            continue;
        if (e.kind === 'failure') {
            need(/^[A-Z_]{1,60}$/.test(e.code ?? ''), 'failure_code');
            failures.push({ at: e.at, code: e.code, mint: isMint(e.mint) ? e.mint : null });
            continue;
        }
        if (e.kind === 'observation') {
            need(isMint(e.mint) && isMint(e.pool), 'observation_identity');
            receipts.push({ ...e, recordHash: checksum });
            continue;
        }
        need(Array.isArray(e.candidates) && e.candidates.length <= STUDY.maxCandidates && e.universe && typeof e.universe.complete === 'boolean' && Number.isSafeInteger(e.universe.expected) && e.universe.expected >= e.candidates.length && typeof e.universe.scope === 'string' && e.universe.scope.length <= 160 && (!e.universe.complete || e.universe.expected === e.candidates.length), 'universe');
        const unique = new Set(), current = [];
        for (const candidate of e.candidates) {
            const s = candidate.snapshot;
            need(isMint(s?.mint) && !unique.has(s.mint), 'duplicate_or_missing_mint');
            unique.add(s.mint);
            const previous = firstDetections.get(s.mint)?.result ?? null;
            const result = s.asOf === e.at && s.synthetic === e.synthetic ? evaluateIntelligence(s, { previous }) : { primaryState: 'INSUFFICIENT EVIDENCE', dataCoverage: { valid: false, gaps: ['scan_clock'] } };
            const decision = { at: e.at, mint: s.mint, pool: s.pool, quoteMint: s.quoteMint, inputHash: hash(s), result, synthetic: e.synthetic, exploratory: s.mint === WOFL };
            decisions.push(decision);
            const a = result.absorptionEvidence;
            const majorReset = a?.drawdownFromPriorObservedHigh !== null && a?.drawdownFromPriorObservedHigh >= STUDY.minInitialDrawdown, consolidated = a?.consolidationDurationMs >= STUDY.minConsolidationMs;
            const qualified = STUDY.signalStates.includes(result.primaryState) && majorReset && consolidated;
            decision.secondWaveEligibility = { majorReset: Boolean(majorReset), consolidated: Boolean(consolidated), qualified };
            if (!result.dataCoverage.valid) {
                failures.push({ at: e.at, mint: s.mint, code: 'INVALID_DECISION' });
                continue;
            }
            const row = { ...decision, id: INTELLIGENCE_VERSION + ':' + s.mint, role: qualified ? 'signal' : 'unselected', parent: null, priceUsd: a.currentPriceUsd, liquidityUsd: a.currentLiquidityUsd, priorHigh: a.priorObservedHigh, breakoutLevel: a.consolidationHigh === null ? null : a.consolidationHigh * INTELLIGENCE_POLICY.minExpansionMultiple, drawdown: a.drawdownFromPriorObservedHigh, execution: candidate.execution ?? null };
            if (qualified && !firstDetections.has(s.mint))
                firstDetections.set(s.mint, row);
            if (entries.some(x => x.mint === s.mint) || !positive(row.priceUsd) || !positive(row.liquidityUsd) || row.drawdown === null)
                continue;
            if (qualified || STUDY.controlStates.includes(result.primaryState))
                current.push(row);
        }
        const signals = current.filter(x => x.role === 'signal').sort((a, b) => a.mint.localeCompare(b.mint)), controls = current.filter(x => x.role === 'unselected');
        for (const signal of signals) {
            const candidates = controls.filter(c => !c.parent && c.synthetic === signal.synthetic && c.exploratory === signal.exploratory && Math.abs(c.drawdown - signal.drawdown) <= STUDY.matchDrawdown && Math.max(c.liquidityUsd / signal.liquidityUsd, signal.liquidityUsd / c.liquidityUsd) <= STUDY.matchLiquidityMultiple).sort((a, b) => Math.abs(a.drawdown - signal.drawdown) + Math.abs(Math.log(a.liquidityUsd / signal.liquidityUsd)) - Math.abs(b.drawdown - signal.drawdown) - Math.abs(Math.log(b.liquidityUsd / signal.liquidityUsd)) || a.mint.localeCompare(b.mint));
            if (candidates[0]) {
                candidates[0].role = 'control';
                candidates[0].parent = signal.id;
            }
        }
        entries.push(...current.filter(x => x.role !== 'unselected'));
        scans.push({ at: e.at, ...e.universe, observed: e.candidates.length, missing: e.universe.expected - e.candidates.length });
    }
    need(expectedHead === null || expectedHead === head, 'anchor_mismatch');
    return { head, anchored: expectedHead !== null, now, decisions, entries, receipts, failures, scans, firstDetections: [...firstDetections.values()], activate: false };
}
function exactTokens(a, b, decimals) {
    const raw = x => typeof x === 'string' && /^[1-9][0-9]{0,15}$/.test(x) && BigInt(x) <= BigInt(Number.MAX_SAFE_INTEGER);
    return a?.baseDecimals === decimals && b?.baseDecimals === decimals && raw(a?.outputTokenRaw) && a.outputTokenRaw === b?.inputTokenRaw && Number(a.outputTokenRaw) / 10 ** decimals === a.outputTokens && a.outputTokens === b.inputTokens;
}
function endpoint(v, entry, h) {
    const due = entry.at + STUDY.horizons[h], deadline = due + STUDY.graceMs, base = { due, deadline, returnPct: null };
    const o = v.receipts.find(o => o.mint === entry.mint && o.at >= due && o.at <= deadline);
    if (!o)
        return { ...base, state: v.now > deadline ? 'missing' : v.now >= due ? 'awaiting' : 'pending' };
    if (!same(o, entry) || o.synthetic !== entry.synthetic)
        return { ...base, state: 'invalid_first_receipt' };
    if (o.status === 'source_error' && o.sourceAt === null && o.responseSha256 === null)
        return { ...base, state: 'source_error' };
    if (['not_listed', 'confirmed_pool_removed'].includes(o.status) && receipt(o) && (o.sourceAt === null || time(o.sourceAt) && o.sourceAt <= o.at) && (o.status !== 'confirmed_pool_removed' || /^[a-f0-9]{64}$/.test(o.removalEvidenceSha256 ?? '')))
        return { ...base, state: o.status };
    if (o.status !== 'observed' || !receipt(o) || !time(o.sourceAt) || o.sourceAt < due || o.sourceAt > o.at || o.at - o.sourceAt > STUDY.receiptLagMs || !positive(o.priceUsd) || !Number.isFinite(o.liquidityUsd) || o.liquidityUsd < 0)
        return { ...base, state: 'invalid_first_receipt' };
    const returnPct = 100 * (o.priceUsd / entry.priceUsd - 1);
    if (!Number.isFinite(returnPct))
        return { ...base, state: 'invalid_first_receipt' };
    const friction = Object.fromEntries(STUDY.sizes.map(size => { const a = entry.execution?.[size], b = o.execution?.[size], bound = (q, side, at) => q?.mint === entry.mint && q.pair === entry.pool && q.quoteMint === entry.quoteMint && q.observedAt === at && q.expiresAt >= at && q.side === side && q.synthetic === entry.synthetic; const result = bound(a, 'buy', entry.at) && bound(b, 'sell', o.sourceAt) && exactTokens(a, b, entry.result.baseDecimals) ? executionScenario(a, b, size) : { state: 'unavailable', estimatedNetReturnPct: null }; if (result.state === 'estimated_not_executed' && (!Number.isFinite(result.estimatedNetReturnPct) || !Number.isFinite(result.scenarioFullExitLossPct)))
        return [size, { state: 'unavailable', estimatedNetReturnPct: null, quoteVsSpotReturnDifferencePoints: null }]; return [size, { ...result, quoteVsSpotReturnDifferencePoints: result.estimatedNetReturnPct === null ? null : returnPct - result.estimatedNetReturnPct }]; }));
    return { ...base, state: 'observed', returnPct, priceUsd: o.priceUsd, liquidityChangePct: entry.liquidityUsd > 0 ? finite(100 * (o.liquidityUsd / entry.liquidityUsd - 1)) : null, sourceAt: o.sourceAt, receivedAt: o.at, receiptHash: o.recordHash, breakout: entry.breakoutLevel !== null ? o.priceUsd >= entry.breakoutLevel : null, priorHighReclaim: entry.priorHigh !== null ? o.priceUsd >= entry.priorHigh : null, recoveryFailure: o.priceUsd < entry.priceUsd * STUDY.failurePriceMultiple || o.liquidityUsd < entry.liquidityUsd * STUDY.failureLiquidityMultiple, friction };
}
export function researchSummary(records, options = {}) {
    const v = replayResearch(records, options), paths = v.entries.map(e => { const outcomes = Object.fromEntries(Object.keys(STUDY.horizons).map(h => [h, endpoint(v, e, h)])), samples = Object.values(outcomes).filter(x => x.state === 'observed'); return { id: e.id, mint: e.mint, pool: e.pool, role: e.role, parent: e.parent, detectedAt: e.at, synthetic: e.synthetic, exploratory: e.exploratory, classification: e.result.primaryState, evidenceHash: e.inputHash, outcomes, sampledFavorablePct: samples.length ? Math.max(0, ...samples.map(x => x.returnPct)) : null, sampledAdversePct: samples.length ? Math.min(0, ...samples.map(x => x.returnPct)) : null, timeToObservedBreakoutMs: samples.find(x => x.breakout)?.sourceAt - e.at || null, firstObservedFailureMs: samples.find(x => x.recoveryFailure)?.sourceAt - e.at || null, completeIntraperiodExtrema: false }; });
    const cohorts = {};
    for (const label of ['synthetic', 'exploratory', 'prospective_unverified']) {
        const group = paths.filter(e => (e.synthetic ? 'synthetic' : e.exploratory ? 'exploratory' : 'prospective_unverified') === label), horizons = {};
        for (const h of Object.keys(STUDY.horizons)) {
            const stats = role => { const rows = group.filter(x => x.role === role), observed = rows.filter(x => x.outcomes[h].state === 'observed'), values = observed.map(x => x.outcomes[h].returnPct), matured = rows.filter(x => x.outcomes[h].due <= v.now).length, missing = rows.filter(x => !['observed', 'pending', 'awaiting'].includes(x.outcomes[h].state)).length; return { enrolled: rows.length, matured, observed: values.length, missing, pending: rows.length - matured, awaiting: matured - values.length - missing, meanPriceReturnPct: mean(values), medianPriceReturnPct: median(values), positiveObserved: values.filter(x => x > 0).length, thresholdCounts: Object.fromEntries([50, 100].map(t => [t, values.filter(x => x >= t).length])), observedRecoveries: observed.filter(x => x.outcomes[h].breakout).length, observedFailures: observed.filter(x => x.outcomes[h].recoveryFailure).length, missingAsFullLossMeanPct: matured ? finite((sum(values) - 100 * (matured - values.length)) / matured) : null, uncertainty: uncertainty(observed.map(x => ({ at: x.detectedAt, value: x.outcomes[h].returnPct }))), statuses: Object.fromEntries([...new Set(rows.map(x => x.outcomes[h].state))].sort().map(state => [state, rows.filter(x => x.outcomes[h].state === state).length])) }; };
            const controls = group.filter(x => x.role === 'control'), pairs = controls.map(c => ({ c, s: group.find(s => s.id === c.parent) })), both = pairs.filter(x => x.s?.outcomes[h].state === 'observed' && x.c.outcomes[h].state === 'observed'), spreads = both.map(x => x.s.outcomes[h].returnPct - x.c.outcomes[h].returnPct);
            horizons[h] = { signal: stats('signal'), control: stats('control'), matched: { matched: controls.length, unmatched: group.filter(x => x.role === 'signal').length - controls.length, jointlyObserved: both.length, meanSpreadPoints: mean(spreads), missingPairOutcomes: pairs.length - both.length } };
        }
        cohorts[label] = { count: group.length, horizons };
    }
    return { version: STUDY.version, protocolHash: PROTOCOL_HASH, head: v.head, anchored: v.anchored, observedAt: v.now, activate: false, genuineValidatedSamples: 0, conclusion: 'INSUFFICIENT EVIDENCE', plan: { targetSignals: [30, 50], targetIsNotStatisticalPower: true, postOutcomeSurvivorSelection: false }, coverage: { scans: v.scans, decisions: v.decisions.length, eligibility: v.decisions.map(d => ({ mint: d.mint, at: d.at, ...d.secondWaveEligibility })), failures: v.failures, firstDetections: v.firstDetections.map(e => ({ mint: e.mint, pool: e.pool, at: e.at, classification: e.result.primaryState, alreadyControl: v.entries.some(x => x.mint === e.mint && x.role === 'control') })) }, cohorts, paths, firstDetectionOutcomes: v.firstDetections.map(e => ({ mint: e.mint, at: e.at, alreadyControl: v.entries.some(x => x.mint === e.mint && x.role === 'control'), outcomes: Object.fromEntries(Object.keys(STUDY.horizons).map(h => [h, endpoint(v, e, h)])) })), limitations: ['No trading or fills; price returns and exact-size quote estimates are different quantities.', 'Thirty to fifty observations are a feasibility pilot, not enough by assertion to prove predictive power.', 'Controls that later recover, qualify, fail or disappear remain enrolled.', 'Missing-as-full-loss is a sensitivity assumption, not a measured loss.', 'WOFL is an exploratory case; no synthetic or unverified evidence is promoted to a genuine sample.'] };
}
const sum = a => a.reduce((x, y) => x + y, 0);
