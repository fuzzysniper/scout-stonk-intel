import test from 'node:test';
import assert from 'node:assert/strict';
import { HOUR, evaluateSnapshot, discover } from '../../experiments/revival/evaluation/core.mjs';
import { cpmmOutput, trade, excursions } from '../../experiments/revival/evaluation/execution.mjs';
import { metrics } from '../../experiments/revival/evaluation/analysis.mjs';
import { TIME, snapshot, evidence, fakeMint, route } from '../../experiments/revival/evaluation/synthetic.mjs';

const asOf = TIME + 80 * HOUR;
function nextHour(s, hours = 1) {
  const out = structuredClone(s), delta = hours * HOUR;
  out.evaluatedAt += delta; out.hourEnd += delta;
  out.evidence = evidence(out.hourEnd, 'later-snapshot', 30000);
  out.solRegimeEvidence = evidence(out.hourEnd, 'later-regime', 30000);
  if (hours === 1) {
    const last = structuredClone(s.bars[6]); last.start += HOUR; last.end += HOUR;
    last.evidence = evidence(last.end, 'later-bar', 30000);
    out.bars = [...structuredClone(s.bars.slice(1)), last];
  } else for (const b of out.bars) { b.start += delta; b.end += delta; b.evidence = evidence(b.end, 'later-bar', 30000); }
  return out;
}
function repriceSell(o, quoteReserve, at = o.at) {
  o.at = at; o.evidence = evidence(at, 'synthetic-exit'); o.conversionEvidence.source = evidence(at, 'synthetic-conversion');
  o.reserveQuote = quoteReserve.toString(); o.quote.validUntil = at + 30000;
  const output = cpmmOutput(BigInt(o.quote.inputAtoms), BigInt(o.reserveToken), quoteReserve, o.feeBps);
  o.quote.outputAtoms = output.toString(); o.quote.minOutputAtoms = (output * 99n / 100n).toString();
  return o;
}

test('holder count can rise while price collapses; no holder input rescues eligibility', () => {
  const s = snapshot(); s.holderCount = 10000; s.previousHolderCount = 100;
  s.bars[6].closeUsd = s.bars[6].openUsd / 10;
  assert.equal(evaluateSnapshot(s).qualifies, false);
  const e = evaluateSnapshot(snapshot()), os = route(e); os[1].holderCount = 10000;
  repriceSell(os[1], 10_000_000_000n);
  const outcome = trade(e, os, { asOf }); assert.equal(outcome.state, 'CLOSED'); assert.ok(outcome.netReturn < -0.9);
});
test('high turnover does not compensate for liquidity below the frozen floor', () => {
  const s = snapshot(); s.bars[6].volumeUsd = 1_000_000; s.liquidityUsd = 14999;
  assert.equal(evaluateSnapshot(s).qualifies, false);
  s.liquidityUsd = 15000;
  assert.equal(evaluateSnapshot(s).qualifies, true); // No new trend/holder veto is silently added to V0.
});
test('screener disappearance retains the already-entered mint as missing exit, not an observed rug or dropped winner', () => {
  const e = evaluateSnapshot(snapshot()), os = route(e);
  const t = trade(e, [os[0]], { asOf });
  assert.equal(t.state, 'EXIT_MISSING'); assert.equal(t.netReturn, null);
  const m = metrics([t]); assert.equal(m.attempts, 1); assert.equal(m.unknown, 1); assert.equal(m.fullLossSensitivityMean, -1);
});
test('above-cap observation disqualifies a new signal but never removes an existing position', () => {
  const s = snapshot(), later = nextHour(s); later.capUsd = 250001; later.priorPeakUsd = 1_000_000;
  const d = discover([s, later]); assert.equal(d.events.length, 1); assert.equal(d.evaluated[1].qualifies, false);
  const t = trade(d.events[0], route(d.events[0]), { asOf }); assert.equal(t.state, 'CLOSED');
});
test('above-age observation cannot create a replacement event or erase the original', () => {
  const s = snapshot(), old = nextHour(s, 289);
  assert.equal(evaluateSnapshot(old).qualifies, false);
  const d = discover([s, old]); assert.equal(d.events.length, 1); assert.equal(d.events[0].mint, s.mint);
});
test('temporary overnight rally cannot substitute its high for the predeclared 24-hour exit', () => {
  const e = evaluateSnapshot(snapshot()), os = route(e);
  const rally = repriceSell(structuredClone(os[1]), 400_000_000_000n, os[0].at + 6 * HOUR);
  repriceSell(os[1], 50_000_000_000n);
  const t = trade(e, [os[0], rally, os[1]], { asOf });
  assert.equal(t.state, 'CLOSED'); assert.ok(t.netReturn < -0.5);
  const x = excursions(e, t, [rally, os[1]], asOf);
  assert.ok(x.mfe > 0); assert.ok(x.mae < 0); assert.equal(x.completePath, false);
});
test('same mint with simultaneous changing pools conflicts, not two signals', () => {
  const a = snapshot(), b = structuredClone(a); b.pool = fakeMint(700); b.bars.forEach(x => x.pool = b.pool);
  const d = discover([a, b]); assert.equal(d.events.length, 0); assert.equal(d.rejected.length, 2);
  assert.ok(d.rejected.every(x => x.code === 'DUPLICATE_HOUR'));
});
test('same mint moving pools across hours remains one first event; original entry cannot silently exit through new pool', () => {
  const a = snapshot(), b = nextHour(a); b.pool = fakeMint(701); b.bars.forEach(x => x.pool = b.pool);
  const d = discover([a, b]); assert.equal(d.events.length, 1);
  const os = route(d.events[0]); os[1].pool = b.pool;
  const t = trade(d.events[0], os, { asOf }); assert.equal(t.state, 'EXIT_INVALID'); assert.equal(t.reason, 'EXECUTION_IDENTITY');
});
test('genuinely observed zero last-hour volume is a known non-signal; absent volume is invalid, never zero-filled', () => {
  const zero = snapshot(); zero.bars[6].volumeUsd = 0;
  const known = discover([zero]); assert.equal(known.evaluated.length, 1); assert.equal(known.rejected.length, 0); assert.equal(known.events.length, 0);
  const missing = snapshot(); delete missing.bars[6].volumeUsd;
  const unknown = discover([missing]); assert.equal(unknown.evaluated.length, 0); assert.equal(unknown.rejected[0].code, 'BAR_UNITS');
});
test('known limitation: a zero baseline is distinguished from missing data but the current history checker still rejects later coverage', () => {
  const prior = snapshot(1, false); prior.bars[0].volumeUsd = 0;
  const later = nextHour(prior); later.bars[6].volumeUsd = 6000;
  const d = discover([prior, later]);
  assert.deepEqual(d.rejected.map(r => r.code), ['NONPOSITIVE_BASELINE', 'FIRST_EVENT_HISTORY_GAP']);
  assert.equal(d.events.length, 0);
  // Regression records HOLD, not acceptance. A separate reviewed coverage/nonqualification correction is required.
});
