import { HOUR, WSOL, PROTOCOL_DIGEST, evaluateSnapshot, source, finite, clock, mint, requireThat } from './core.mjs';

export const COVERAGE_VERSION = 'revival-discovery-coverage/2';

/** Opt-in successor. The v1 validator and all of its original assertions remain intact. */
export function evaluateSnapshotCoverageV2(s) {
  try {
    return { state: 'COMPLETE', reason: null, evaluation: evaluateSnapshot(s) };
  } catch (error) {
    if (error.message !== 'NONPOSITIVE_BASELINE') throw error;
  }
  // V1 has already validated every original bar, unit, clock, identity and right.
  // Finish the validations after its baseline guard WITHOUT altering a source value.
  const last = s.bars[6];
  const meanVolume = s.bars.slice(0, 6).reduce((sum, b) => sum + b.volumeUsd / 6, 0);
  requireThat(finite(meanVolume) && finite(last.closeUsd / last.openUsd, Number.MIN_VALUE), 'DERIVED_UNITS');
  let regime = 'unknown';
  if (s.solRegimeEvidence !== undefined) {
    source(s.solRegimeEvidence, s.evaluatedAt, s.evidence.kind);
    requireThat(s.solRegimeEvidence.observedAt === s.hourEnd && finite(s.solSevenDayReturn, -1), 'REGIME_CLOCK_OR_UNITS');
    regime = s.solSevenDayReturn < 0 ? 'negative' : 'nonnegative';
  }
  const ageHours = (s.hourEnd - s.mintedAt) / HOUR;
  const drawdown = 1 - s.capUsd / s.priorPeakUsd;
  const eligible = ageHours >= 48 && ageHours <= 336 && s.capUsd >= 25000 && s.capUsd <= 250000 &&
    s.priorPeakUsd >= 150000 && drawdown >= 0.6 && drawdown <= 0.9 && s.liquidityUsd >= 15000;
  return { state: 'COMPLETE_NONQUALIFYING', reason: 'NONPOSITIVE_BASELINE', evaluation: {
    mint: s.mint, pool: s.pool, quoteMint: s.quoteMint, mintedAt: s.mintedAt, evaluatedAt: s.evaluatedAt, hourEnd: s.hourEnd,
    sourceKind: s.evidence.kind, payloadHash: s.evidence.payloadHash, eligible, qualifies: false,
    ageHours, capUsd: s.capUsd, liquidityUsd: s.liquidityUsd, drawdown, meanVolume,
    momentum: last.closeUsd / last.openUsd - 1, regime,
  } };
}

// Compare original receipts, including their provenance, independent of object-key order.
// Never refresh an old bar with a later, more favorable copy or newer availability clock.
function canonical(value, depth = 0) {
  requireThat(depth <= 8, 'MALFORMED_BAR_RECEIPT');
  if (value === null || typeof value !== 'object') {
    requireThat(['string', 'number', 'boolean'].includes(typeof value) || value === null, 'MALFORMED_BAR_RECEIPT');
    requireThat(typeof value !== 'number' || Number.isFinite(value), 'MALFORMED_BAR_RECEIPT');
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) return `[${value.map(v => canonical(v, depth + 1)).join(',')}]`;
  requireThat(Object.getPrototypeOf(value) === Object.prototype, 'MALFORMED_BAR_RECEIPT');
  return `{${Object.keys(value).sort().map(k => `${JSON.stringify(k)}:${canonical(value[k], depth + 1)}`).join(',')}}`;
}

/** Pure bounded batch replay. Complete ORIGINAL intake must be supplied; no persistence/authenticity claim. */
export function discoverCoverageV2(snapshots) {
  requireThat(Array.isArray(snapshots) && snapshots.length <= 100_000, 'INPUT_BOUND');
  const receipts = structuredClone(snapshots).map((snapshot, index) => ({ index, snapshot, state: 'GAP', code: null }));
  const hours = new Map(), bars = new Map(), identities = new Map();
  const duplicateHours = new Set(), conflictingBars = new Set(), conflictingMints = new Set();
  const keys = new Map();
  let unattributable = false;
  for (const r of receipts) {
    const s = r.snapshot;
    if (!mint(s?.mint) || !clock(s?.hourEnd) || s.hourEnd % HOUR !== 0) {
      r.code = 'UNATTRIBUTABLE_RECEIPT'; unattributable = true; continue;
    }
    const hourKey = `${s.mint}:${s.hourEnd}`;
    if (hours.has(hourKey)) duplicateHours.add(hourKey);
    hours.set(hourKey, true);
    const identity = JSON.stringify([s.mintedAt, s.evidence?.kind]);
    if (identities.has(s.mint) && identities.get(s.mint) !== identity) conflictingMints.add(s.mint);
    identities.set(s.mint, identity);
    const receiptKeys = [];
    // Anchor even a malformed first bar to its expected slot, rather than trusting its own timestamp.
    if (Array.isArray(s.bars) && s.bars.length === 7 && mint(s.pool)) {
      s.bars.forEach((b, i) => {
        const key = `${s.mint}:${s.pool}:${WSOL}:${s.hourEnd - (6 - i) * HOUR}`;
        receiptKeys.push(key);
        try {
          const bytes = canonical(b);
          if (bars.has(key) && bars.get(key) !== bytes) conflictingBars.add(key);
          if (!bars.has(key)) bars.set(key, bytes);
        } catch { conflictingBars.add(key); }
      });
    }
    keys.set(r.index, receiptKeys);
  }
  const ordered = [...receipts].sort((a, b) =>
    (clock(a.snapshot?.evaluatedAt) ? a.snapshot.evaluatedAt : Infinity) -
    (clock(b.snapshot?.evaluatedAt) ? b.snapshot.evaluatedAt : Infinity) ||
    String(a.snapshot?.mint).localeCompare(String(b.snapshot?.mint)) || a.index - b.index);
  const events = [], evaluated = [], rejected = [], gaps = [], covered = new Map(), seenMints = new Set();
  for (const r of ordered) {
    const s = r.snapshot;
    try {
      requireThat(!r.code, r.code);
      requireThat(!duplicateHours.has(`${s.mint}:${s.hourEnd}`), 'DUPLICATE_HOUR');
      requireThat(!conflictingMints.has(s.mint), 'MINT_HISTORY_CONFLICT');
      requireThat(!(keys.get(r.index) ?? []).some(k => conflictingBars.has(k)), 'BAR_RECEIPT_CONFLICT');
      const result = evaluateSnapshotCoverageV2(s), e = result.evaluation;
      r.state = result.state; r.code = result.reason; evaluated.push(e);
      if (!covered.has(e.mint)) covered.set(e.mint, new Set());
      covered.get(e.mint).add(e.hourEnd);
      if (e.qualifies && !seenMints.has(e.mint)) {
        requireThat(!unattributable, 'UNATTRIBUTABLE_HISTORY');
        const first = Math.ceil((e.mintedAt + 48 * HOUR) / HOUR) * HOUR;
        const missing = [];
        for (let hour = first; hour <= e.hourEnd; hour += HOUR)
          if (!covered.get(e.mint).has(hour)) missing.push(hour);
        if (missing.length) gaps.push({ mint: e.mint, candidateHour: e.hourEnd, missingHours: missing });
        requireThat(missing.length === 0, 'FIRST_EVENT_HISTORY_GAP');
        events.push(e); seenMints.add(e.mint);
      }
    } catch (error) {
      // Keep a complete candidate complete even when earlier history prevents first-event admission.
      if (r.state === 'GAP') r.code = error.message;
      rejected.push({ mint: mint(s?.mint) ? s.mint : null, hourEnd: clock(s?.hourEnd) ? s.hourEnd : null,
        receiptIndex: r.index, code: error.message });
    }
  }
  return { schema: COVERAGE_VERSION, protocolDigest: PROTOCOL_DIGEST, sourceGo: false, activate: false,
    contractCompatibility: 'PENDING_A_EXACT_CONTRACT', events, evaluated, rejected, receipts, gaps,
    evaluatedCount: snapshots.length, completeCount: evaluated.length,
    coverage: snapshots.length ? evaluated.length / snapshots.length : 0,
    coverageMeaning: 'complete supplied evaluation receipts only; missing hours remain gaps; not universe coverage' };
}
