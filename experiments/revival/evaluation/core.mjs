import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

export const PROTOCOL_DIGEST = '12dc6f9c346f52f06bd14ecf8fdaa4b4da93900cd7090ac2c69d0a45227b3747';
const bytes = readFileSync(new URL('./protocol.json', import.meta.url));
export const hash = value => createHash('sha256').update(value).digest('hex');
if (hash(bytes) !== PROTOCOL_DIGEST) throw new Error('PROTOCOL_MUTATION');
export const protocol = JSON.parse(bytes);
export const HOUR = 3_600_000;
export const DAY = 24 * HOUR;
export const WSOL = protocol.universe.canonicalQuote;
export const fail = code => { throw new Error(code); };
export function requireThat(condition, code) { if (!condition) fail(code); }
export function finite(n, min = 0, max = Number.MAX_SAFE_INTEGER) {
  return typeof n === 'number' && Number.isFinite(n) && n >= min && n <= max;
}
export const clock = n => Number.isSafeInteger(n) && n > 0;
export const digest = x => typeof x === 'string' && /^[0-9a-f]{64}$/.test(x);
export function mint(value) {
  if (typeof value !== 'string' || !/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(value)) return false;
  const alphabet = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
  let n = 0n;
  for (const c of value) n = n * 58n + BigInt(alphabet.indexOf(c));
  let length = 0;
  for (; n > 0n; n >>= 8n) length++;
  return length + (value.match(/^1*/)[0].length) === 32;
}
export function atoms(value) {
  requireThat(typeof value === 'string' && /^(0|[1-9][0-9]{0,38})$/.test(value), 'ATOMIC_UNITS');
  return BigInt(value);
}
export function source(s, asOf, kind) {
  requireThat(s && ['synthetic', 'retained'].includes(s.kind) && (!kind || s.kind === kind), 'SOURCE_KIND');
  requireThat(typeof s.id === 'string' && /^[a-zA-Z0-9._-]{1,80}$/.test(s.id) && digest(s.payloadHash), 'SOURCE_PROVENANCE');
  requireThat([s.observedAt, s.receivedAt, s.availableAt, asOf].every(clock) &&
    s.observedAt <= s.receivedAt && s.receivedAt <= s.availableAt && s.availableAt <= asOf, 'SOURCE_CLOCKS');
  requireThat(s.rights?.analysis === true && s.rights?.retention === true && s.rights?.derivatives === true &&
    typeof s.rights.reference === 'string' && /^[a-zA-Z0-9._-]{1,120}$/.test(s.rights.reference), 'RIGHTS_UNRESOLVED');
  return s;
}

// Independent wire adapter: no import from A's implementation, no network or enrollment.
export function evaluateSnapshot(s) {
  requireThat(s?.schema === 'revival-evaluation-snapshot/1', 'SNAPSHOT_SCHEMA');
  requireThat(mint(s.mint) && mint(s.pool) && s.mint !== WSOL && s.quoteMint === WSOL, 'EXACT_IDENTITY');
  requireThat(clock(s.evaluatedAt) && clock(s.hourEnd) && s.hourEnd % HOUR === 0 &&
    s.evaluatedAt >= s.hourEnd && s.evaluatedAt - s.hourEnd <= 120_000, 'EVALUATION_CLOCK');
  source(s.evidence, s.evaluatedAt);
  requireThat(s.evidence.observedAt === s.hourEnd, 'SNAPSHOT_CLOCK');
  requireThat(s.chain === 'solana-mainnet' && s.origin === 'pump.fun' && s.graduated === true &&
    s.canonicalPoolVerified === true && s.capBasis === 'circulating_market_cap', 'UNIVERSE_IDENTITY');
  requireThat(clock(s.mintedAt) && s.mintedAt < s.hourEnd && clock(s.peakAt) && s.peakAt < s.hourEnd &&
    clock(s.peakKnownAt) && s.peakAt <= s.peakKnownAt && s.peakKnownAt <= s.hourEnd, 'PEAK_OR_AGE_CLOCK');
  for (const x of [s.capUsd, s.priorPeakUsd, s.liquidityUsd]) requireThat(finite(x, Number.MIN_VALUE), 'UNITS');
  requireThat(s.priorPeakUsd >= s.capUsd, 'PEAK_BELOW_CURRENT');
  requireThat(s.historyFromGenesis === true, 'FIRST_EVENT_COVERAGE_UNPROVEN');
  requireThat(Array.isArray(s.bars) && s.bars.length === 7, 'HOUR_COVERAGE');
  for (let i = 0; i < 7; i++) {
    const b = s.bars[i];
    requireThat(b?.start === s.hourEnd - (7 - i) * HOUR && b.end === b.start + HOUR &&
      b.complete === true && b.revision === 0 && b.quoteMint === WSOL && b.mint === s.mint &&
      b.pool === s.pool, 'BAR_IDENTITY_OR_SEQUENCE');
    requireThat(finite(b.volumeUsd) && finite(b.openUsd, Number.MIN_VALUE) && finite(b.closeUsd, Number.MIN_VALUE), 'BAR_UNITS');
    source(b.evidence, s.evaluatedAt, s.evidence.kind);
    requireThat(b.evidence.observedAt === b.end && b.evidence.availableAt <= b.end + 120_000, 'LATE_BAR');
  }
  const ageHours = (s.hourEnd - s.mintedAt) / HOUR;
  const drawdown = 1 - s.capUsd / s.priorPeakUsd;
  const last = s.bars[6];
  const baseline = s.bars.slice(0, 6).map(b => b.volumeUsd);
  requireThat(baseline.every(v => v > 0), 'NONPOSITIVE_BASELINE');
  const meanVolume = baseline.reduce((a, b) => a + b, 0) / 6;
  requireThat(finite(meanVolume, Number.MIN_VALUE) && finite(last.closeUsd / last.openUsd, Number.MIN_VALUE), 'DERIVED_UNITS');
  const eligible = ageHours >= 48 && ageHours <= 336 && s.capUsd >= 25000 && s.capUsd <= 250000 &&
    s.priorPeakUsd >= 150000 && drawdown >= 0.6 && drawdown <= 0.9 && s.liquidityUsd >= 15000;
  let regime = 'unknown';
  if (s.solRegimeEvidence !== undefined) {
    source(s.solRegimeEvidence, s.evaluatedAt, s.evidence.kind);
    requireThat(s.solRegimeEvidence.observedAt === s.hourEnd && finite(s.solSevenDayReturn, -1), 'REGIME_CLOCK_OR_UNITS');
    regime = s.solSevenDayReturn < 0 ? 'negative' : 'nonnegative';
  }
  return { mint: s.mint, pool: s.pool, quoteMint: s.quoteMint, mintedAt: s.mintedAt, evaluatedAt: s.evaluatedAt, hourEnd: s.hourEnd,
    sourceKind: s.evidence.kind, payloadHash: s.evidence.payloadHash,
    eligible, qualifies: eligible && last.volumeUsd >= 5000 && last.volumeUsd >= 2 * meanVolume && last.closeUsd > last.openUsd,
    ageHours, capUsd: s.capUsd, liquidityUsd: s.liquidityUsd, drawdown, meanVolume,
    momentum: last.closeUsd / last.openUsd - 1, regime };
}

export function discover(snapshots) {
  requireThat(Array.isArray(snapshots) && snapshots.length <= 100_000, 'INPUT_BOUND');
  const seenHours = new Set(), seenMints = new Set(), events = [], rejected = [], evaluated = [];
  const ordered = [...snapshots].sort((a, b) => a.evaluatedAt - b.evaluatedAt || String(a.mint).localeCompare(String(b.mint)));
  const conflicts = new Set();
  for (const s of ordered) {
    const key = `${s.mint}:${s.hourEnd}`;
    if (seenHours.has(key)) conflicts.add(key);
    seenHours.add(key);
  }
  for (const s of ordered) {
    try {
      requireThat(!conflicts.has(`${s.mint}:${s.hourEnd}`), 'DUPLICATE_HOUR');
      const e = evaluateSnapshot(s); evaluated.push(e);
      if (e.qualifies && !seenMints.has(e.mint)) {
        const firstPossibleHour = Math.ceil((e.mintedAt + 48 * HOUR) / HOUR) * HOUR;
        const previous = new Set(evaluated.filter(p => p.mint === e.mint && p.evaluatedAt <= e.evaluatedAt).map(p => p.hourEnd));
        for (let hour = firstPossibleHour; hour <= e.hourEnd; hour += HOUR)
          requireThat(previous.has(hour), 'FIRST_EVENT_HISTORY_GAP');
        events.push(e); seenMints.add(e.mint);
      }
    } catch (error) { rejected.push({ mint: mint(s?.mint) ? s.mint : null, code: error.message }); }
  }
  return { events, evaluated, rejected, evaluatedCount: snapshots.length,
    coverage: snapshots.length ? evaluated.length / snapshots.length : 0,
    coverageMeaning: 'supplied observations only; not full market or missing-hour coverage' };
}

export function controls(events, universe, seed = protocol.estimands.randomSeed) {
  const used = { matched: new Set(), momentum: new Set(), random: new Set() };
  const primaryRoles = new Set();
  return [...events].sort((a, b) => a.evaluatedAt - b.evaluatedAt || a.mint.localeCompare(b.mint)).map(e => {
    const candidates = universe.filter(c => c.eligible && !c.qualifies && c.hourEnd === e.hourEnd &&
      c.evaluatedAt <= e.evaluatedAt && c.mint !== e.mint);
    const ratio = (a, b) => Math.max(a / b, b / a);
    const close = c => ratio(c.ageHours, e.ageHours) <= 2 && ratio(c.capUsd, e.capUsd) <= 1.5 &&
      ratio(c.liquidityUsd, e.liquidityUsd) <= 1.5 && Math.abs(c.drawdown - e.drawdown) <= 0.1;
    const distance = c => Math.abs(Math.log(c.ageHours / e.ageHours)) + Math.abs(Math.log(c.capUsd / e.capUsd)) +
      Math.abs(Math.log(c.liquidityUsd / e.liquidityUsd)) + Math.abs(c.drawdown - e.drawdown) / 0.1;
    const unique = [...new Map(candidates.map(c => [c.mint, c])).values()];
    const pick = (key, list) => {
      const found = list.find(c => !used[key].has(c.mint));
      if (found) used[key].add(found.mint);
      return found ? { ...found, evaluatedAt: e.evaluatedAt } : null;
    };
    const matched = primaryRoles.has(e.mint) ? null : pick('matched', unique.filter(c => close(c) && !primaryRoles.has(c.mint))
      .sort((a, b) => distance(a) - distance(b) || a.mint.localeCompare(b.mint)));
    if (matched) { primaryRoles.add(e.mint); primaryRoles.add(matched.mint); }
    return { signal: e, matched, unmatchedReason: matched ? null : primaryRoles.has(e.mint) ? 'PRIOR_PRIMARY_ROLE' : 'NO_PREDECLARED_MATCH',
      momentum: pick('momentum', unique.filter(c => c.momentum > 0).sort((a, b) => b.momentum - a.momentum || a.mint.localeCompare(b.mint))),
      random: pick('random', unique.sort((a, b) => hash(`${seed}:${e.mint}:${e.hourEnd}:${a.mint}`).localeCompare(hash(`${seed}:${e.mint}:${e.hourEnd}:${b.mint}`)))), cashReturn: 0 };
  });
}
