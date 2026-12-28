import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { HOUR, PROTOCOL_DIGEST, hash, evaluateSnapshot, discover, controls } from '../../experiments/revival/evaluation/core.mjs';
import { COVERAGE_VERSION, evaluateSnapshotCoverageV2, discoverCoverageV2 } from '../../experiments/revival/evaluation/coverage-v2.mjs';
import { trade } from '../../experiments/revival/evaluation/execution.mjs';
import { TIME, snapshot, evidence, fakeMint, route } from '../../experiments/revival/evaluation/synthetic.mjs';

const clone = x => structuredClone(x);
function next(s, volume = 2000) {
  const n = clone(s); n.hourEnd += HOUR; n.evaluatedAt += HOUR;
  n.evidence = evidence(n.hourEnd, 'next-snapshot', 30000);
  n.solRegimeEvidence = evidence(n.hourEnd, 'next-regime', 30000);
  const last = clone(s.bars[6]); last.start += HOUR; last.end += HOUR;
  last.volumeUsd = volume; last.closeUsd = last.openUsd * 1.02;
  last.evidence = evidence(last.end, 'next-bar', 30000);
  n.bars = [...clone(s.bars.slice(1)), last];
  return n;
}
function zeroHistory() {
  const first = snapshot(1, false); first.bars[6].volumeUsd = 0;
  const xs = [first];
  for (let i = 1; i <= 7; i++) xs.push(next(xs.at(-1), i === 7 ? 6000 : 2000));
  return xs;
}
const codes = d => d.rejected.map(r => r.code);

test('all accepted source/tests/docs and frozen protocol remain byte-identical to 5d396ea9', () => {
  const base = '5d396ea9d83eaba187224a6faf55ca54e0823ea0';
  const paths = execFileSync('git', ['ls-tree', '-r', '--name-only', base, 'experiments/revival/evaluation', 'tests/revival-evaluation'], { encoding: 'utf8' }).trim().split('\n');
  for (const path of paths) assert.equal(hash(readFileSync(path)), hash(execFileSync('git', ['show', `${base}:${path}`])), path);
  assert.equal(hash(readFileSync('experiments/revival/evaluation/protocol.json')), PROTOCOL_DIGEST);
});
test('versioned opt-in successor fixes known-zero coverage; original regression still holds', () => {
  const first = snapshot(1, false); first.bars[0].volumeUsd = 0;
  const later = next(first, 6000), xs = [first, later];
  assert.deepEqual(codes(discover(xs)), ['NONPOSITIVE_BASELINE', 'FIRST_EVENT_HISTORY_GAP']);
  const d = discoverCoverageV2(xs);
  assert.equal(d.schema, COVERAGE_VERSION); assert.equal(d.protocolDigest, PROTOCOL_DIGEST);
  assert.equal(d.completeCount, 2); assert.equal(d.events.length, 1); assert.equal(d.events[0].hourEnd, later.hourEnd);
  assert.equal(d.events[0].evaluatedAt, later.evaluatedAt); assert.deepEqual(d.rejected, []);
  assert.equal(d.receipts[0].state, 'COMPLETE_NONQUALIFYING'); assert.equal(d.receipts[0].code, 'NONPOSITIVE_BASELINE');
});
for (let i = 0; i < 6; i++) test(`observed zero baseline slot ${i} is complete but cannot qualify`, () => {
  const s = snapshot(); s.bars[i].volumeUsd = 0;
  const r = evaluateSnapshotCoverageV2(s), d = discoverCoverageV2([s]);
  assert.equal(r.state, 'COMPLETE_NONQUALIFYING'); assert.equal(r.evaluation.qualifies, false);
  assert.equal(r.evaluation.eligible, true); assert.equal(d.coverage, 1); assert.equal(d.events.length, 0);
  assert.deepEqual(d.receipts[0].snapshot, s);
});
test('all-zero baseline preserves observed mean zero without inventing activity', () => {
  const s = snapshot(); s.bars.slice(0, 6).forEach(b => b.volumeUsd = 0);
  const r = evaluateSnapshotCoverageV2(s); assert.equal(r.evaluation.meanVolume, 0); assert.equal(r.evaluation.qualifies, false);
});
test('six immediately preceding positive complete hours required before later signal; last zero is also covered', () => {
  const xs = zeroHistory(), before = clone(xs), d = discoverCoverageV2(xs);
  assert.equal(d.completeCount, 8); assert.equal(d.events.length, 1); assert.equal(d.events[0].hourEnd, TIME + 7 * HOUR);
  assert.ok(d.evaluated.slice(0, 7).every(e => e.qualifies === false)); assert.equal(d.evaluated[7].meanVolume, 2000);
  assert.deepEqual(d.rejected, []); assert.deepEqual(xs, before); assert.deepEqual(d.receipts.map(r => r.snapshot), xs);
});
test('valid current zero stays complete non-signal using original evaluator', () => {
  const s = snapshot(); s.bars[6].volumeUsd = 0;
  const r = evaluateSnapshotCoverageV2(s); assert.equal(r.state, 'COMPLETE');
  assert.equal(r.evaluation.qualifies, false); assert.deepEqual(r.evaluation, evaluateSnapshot(s));
});
for (const [name, mutate] of [
  ['missing volume', s => delete s.bars[2].volumeUsd], ['unavailable volume', s => s.bars[2].volumeUsd = null],
  ['negative volume', s => s.bars[2].volumeUsd = -1], ['NaN volume', s => s.bars[2].volumeUsd = NaN],
  ['missing bar', s => s.bars.splice(2, 1)], ['incomplete bar', s => s.bars[2].complete = false],
]) test(`${name} is a coverage gap, not observed zero`, () => {
  const xs = zeroHistory(); mutate(xs[2]); const d = discoverCoverageV2(xs);
  assert.equal(d.events.length, 0); assert.equal(d.receipts[2].state, 'GAP');
  assert.ok(codes(d).includes('FIRST_EVENT_HISTORY_GAP')); assert.ok(d.gaps.at(-1).missingHours.includes(xs[2].hourEnd));
});
test('absent prior evaluation remains gap even when later overlapping bars exist', () => {
  const xs = zeroHistory(); const missing = xs.splice(3, 1)[0]; const d = discoverCoverageV2(xs);
  assert.equal(d.events.length, 0); assert.ok(codes(d).includes('FIRST_EVENT_HISTORY_GAP'));
  assert.ok(d.gaps[0].missingHours.includes(missing.hourEnd));
  assert.ok(d.coverage <= 1); assert.match(d.coverageMeaning, /not universe coverage/);
});
test('late original bar remains unusable after zero rolls out', () => {
  const xs = zeroHistory(); xs[0].bars[0].evidence.availableAt += 120001;
  const d = discoverCoverageV2(xs); assert.equal(d.receipts[0].code, 'LATE_BAR');
  assert.equal(d.events.length, 0); assert.ok(codes(d).includes('FIRST_EVENT_HISTORY_GAP'));
  assert.deepEqual(d.receipts[0].snapshot, xs[0]);
});
for (const [name, mutate] of [
  ['late evaluation', s => s.evaluatedAt = s.hourEnd + 120001],
  ['future availability', s => s.evidence.availableAt = s.evaluatedAt + 1],
  ['malformed units', s => s.bars[0].volumeUsd = null],
  ['unavailable rights', s => s.evidence.rights.retention = false],
]) test(`${name}: a favorable same-hour replacement is rejected, both receipts retained`, () => {
  const first = snapshot(1, false); first.bars[0].volumeUsd = 0;
  const repair = clone(first); mutate(first);
  for (const xs of [[first, repair], [repair, first]]) {
    const d = discoverCoverageV2([...xs, next(repair, 6000)]);
    assert.equal(d.events.length, 0); assert.deepEqual(d.receipts.slice(0, 2).map(r => r.snapshot), xs);
    assert.equal(codes(d).filter(c => c === 'DUPLICATE_HOUR').length, 2);
    assert.ok(codes(d).includes('FIRST_EVENT_HISTORY_GAP'));
  }
});
test('later snapshot cannot replace a zero in an overlapping bar with positive activity', () => {
  const xs = zeroHistory(); xs[1].bars[5].volumeUsd = 2000;
  const d = discoverCoverageV2(xs); assert.equal(d.events.length, 0);
  assert.ok(codes(d).includes('BAR_RECEIPT_CONFLICT')); assert.equal(d.receipts[0].snapshot.bars[6].volumeUsd, 0);
});
test('later snapshot cannot repair malformed original bar evidence or its availability clock', () => {
  for (const mutate of [s => s.bars[6].evidence.availableAt += 120001, s => s.bars[6].volumeUsd = null]) {
    const xs = zeroHistory(); mutate(xs[0]); const d = discoverCoverageV2(xs);
    assert.equal(d.events.length, 0); assert.ok(codes(d).includes('BAR_RECEIPT_CONFLICT'));
    assert.deepEqual(d.receipts[0].snapshot, xs[0]);
  }
});
test('conflicting provenance stays conflict even when numeric values agree', () => {
  const xs = zeroHistory(); xs[1].bars[5].evidence.payloadHash = hash('different original body');
  const d = discoverCoverageV2(xs); assert.equal(d.events.length, 0); assert.ok(codes(d).includes('BAR_RECEIPT_CONFLICT'));
});
test('unchanged repeated original bars survive object-key reordering and reversed input order', () => {
  const xs = zeroHistory(); xs[1].bars[0] = Object.fromEntries(Object.entries(xs[1].bars[0]).reverse());
  const d = discoverCoverageV2(xs), reversed = discoverCoverageV2([...xs].reverse());
  assert.equal(d.events.length, 1); assert.deepEqual(reversed.events, d.events); assert.deepEqual(d.rejected, []);
});
for (const [name, mutate, code] of [
  ['bad regime clock', s => s.solRegimeEvidence.observedAt--, 'REGIME_CLOCK_OR_UNITS'],
  ['bad regime rights', s => s.solRegimeEvidence.rights.analysis = false, 'RIGHTS_UNRESOLVED'],
  ['bad regime value', s => s.solSevenDayReturn = null, 'REGIME_CLOCK_OR_UNITS'],
  ['overflowed price return', s => { s.bars[6].openUsd = Number.MIN_VALUE; s.bars[6].closeUsd = 1; }, 'DERIVED_UNITS'],
]) test(`zero cannot hide validation after v1 baseline guard: ${name}`, () => {
  const s = snapshot(); s.bars[0].volumeUsd = 0; mutate(s);
  assert.throws(() => evaluateSnapshotCoverageV2(s), new RegExp(code));
});
for (const [name, mutate] of [
  ['qualifying', () => {}], ['too young', s => s.mintedAt++], ['too old', s => s.mintedAt -= 289 * HOUR],
  ['low cap', s => s.capUsd = 24999], ['high cap', s => { s.capUsd = 250001; s.priorPeakUsd = 1000000; }],
  ['shallow liquidity', s => s.liquidityUsd = 14999], ['low peak', s => { s.priorPeakUsd = 149999; s.capUsd = 25000; }],
  ['flat price', s => s.bars[6].closeUsd = s.bars[6].openUsd], ['negative price', s => s.bars[6].closeUsd /= 2],
  ['low current volume', s => s.bars[6].volumeUsd = 4999], ['no acceleration', s => s.bars[0].volumeUsd = 50000],
  ['deep drawdown', s => s.priorPeakUsd = 1000000], ['shallow drawdown', s => s.capUsd = 100000],
]) test(`frozen positive-baseline parity and zero cannot rescue ${name}`, () => {
  const s = snapshot(); mutate(s); const before = evaluateSnapshot(s);
  assert.deepEqual(evaluateSnapshotCoverageV2(s).evaluation, before);
  s.bars[0].volumeUsd = 0; const zero = evaluateSnapshotCoverageV2(s).evaluation;
  assert.equal(zero.eligible, before.eligible); assert.equal(zero.qualifies, false);
});
test('original identity, source, revision and price guards still reject on zero path', () => {
  const mutations = [s => s.capBasis = 'fdv', s => s.quoteMint = fakeMint(123), s => s.bars[0].revision = 1,
    s => s.peakKnownAt = s.hourEnd + 1, s => s.historyFromGenesis = false,
    s => s.bars[6].closeUsd = 0, s => s.evidence.payloadHash = 'bad'];
  for (const mutate of mutations) {
    const s = snapshot(); s.bars[1].volumeUsd = 0; mutate(s);
    assert.throws(() => evaluateSnapshotCoverageV2(s)); assert.equal(discoverCoverageV2([s]).completeCount, 0);
  }
});
test('changing mint age or source kind cannot reset earlier history requirements', () => {
  for (const mutate of [s => s.mintedAt += HOUR, s => s.evidence.kind = 'retained']) {
    const xs = zeroHistory(); mutate(xs.at(-1)); const d = discoverCoverageV2(xs);
    assert.equal(d.events.length, 0); assert.ok(codes(d).includes('MINT_HISTORY_CONFLICT'));
  }
});
test('unattributable first receipt holds first-event admission rather than silently dropping history', () => {
  for (const bad of [null, {}, { mint: 'ticker', hourEnd: TIME }, { ...snapshot(), hourEnd: null }]) {
    const d = discoverCoverageV2([bad, snapshot()]); assert.equal(d.events.length, 0);
    assert.ok(codes(d).includes('UNATTRIBUTABLE_RECEIPT')); assert.ok(codes(d).includes('UNATTRIBUTABLE_HISTORY'));
    assert.deepEqual(d.receipts[0].snapshot, bad);
  }
});
test('first qualifying event stays unique across later events and pool changes', () => {
  const xs = zeroHistory(); const later = next(xs.at(-1), 20000);
  later.pool = fakeMint(444); later.bars.forEach(b => b.pool = later.pool); xs.push(later);
  const d = discoverCoverageV2(xs); assert.equal(d.events.length, 1); assert.equal(d.events[0].hourEnd, TIME + 7 * HOUR);
});
test('known nonqualifying zero can remain a point-in-time control; no fabricated signal or future filter', () => {
  const control = snapshot(9); control.bars[0].volumeUsd = 0;
  const d = discoverCoverageV2([snapshot(), control]), c = controls(d.events, d.evaluated);
  assert.equal(c[0].matched.mint, control.mint); assert.equal(c[0].matched.qualifies, false);
});
test('successor event feeds unchanged economic engine with original detection and receipt clocks', () => {
  const d = discoverCoverageV2(zeroHistory()), e = d.events[0], quotes = route(e);
  const t = trade(e, quotes, { asOf: TIME + 90 * HOUR }); assert.equal(t.state, 'CLOSED');
  assert.equal(t.detectedAt, e.evaluatedAt); assert.equal(t.entryAt, e.evaluatedAt + 300000);
  assert.equal(t.exitAt, t.entryAt + 24 * HOUR); assert.equal(t.sizeUsd, 100);
  assert.deepEqual(t.receiptHashes, quotes.map(q => q.evidence.payloadHash));
  assert.equal(d.sourceGo, false); assert.equal(d.activate, false); assert.equal(d.contractCompatibility, 'PENDING_A_EXACT_CONTRACT');
});
test('receipt snapshots do not alias caller memory; no input mutation or favorable replacement', () => {
  const xs = zeroHistory(), before = clone(xs), d = discoverCoverageV2(xs);
  d.receipts[0].snapshot.bars[6].volumeUsd = 99999; assert.deepEqual(xs, before);
});
test('bounded empty replay is not a genuine sample or A integration', () => {
  const d = discoverCoverageV2([]); assert.equal(d.coverage, 0); assert.equal(d.events.length, 0);
  assert.equal(d.activate, false); assert.equal(d.sourceGo, false);
  assert.throws(() => discoverCoverageV2(null), /INPUT_BOUND/);
  assert.throws(() => discoverCoverageV2(Array(100001)), /INPUT_BOUND/);
});
