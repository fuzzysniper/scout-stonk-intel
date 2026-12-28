import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PROTOCOL_DIGEST, HOUR, WSOL, atoms, mint, hash, source, evaluateSnapshot, discover } from '../../experiments/revival/evaluation/core.mjs';
import { cpmmOutput, trade, scenarios, excursions } from '../../experiments/revival/evaluation/execution.mjs';
import { TIME, snapshot, fakeMint, evidence, route } from '../../experiments/revival/evaluation/synthetic.mjs';

const clone = x => structuredClone(x);
const event = () => evaluateSnapshot(snapshot());
const asOf = TIME + 80 * HOUR;
const run = os => trade(event(), os, { asOf });
const throwsCode = (fn, code) => assert.throws(fn, new RegExp(code));

test('frozen protocol bytes and supplied checksum agree', () => {
  assert.equal(hash(readFileSync(new URL('../../experiments/revival/evaluation/protocol.json', import.meta.url))), PROTOCOL_DIGEST);
  assert.equal(readFileSync(new URL('../../experiments/revival/evaluation/protocol.sha256', import.meta.url), 'utf8').split(' ')[0], PROTOCOL_DIGEST);
});
test('exact 32-byte base58 identity, not ticker', () => {
  assert.ok(mint(WSOL)); assert.ok(mint(fakeMint(1)));
  for (const invalid of ['SOL', '', '0'.repeat(44), '1'.repeat(31), '1'.repeat(33), 'z'.repeat(44)]) assert.equal(mint(invalid), false);
});
for (const bad of ['-1', '+1', '01', '1.0', '1e4', 'NaN', '', 1, '9'.repeat(40)]) test(`lossless integer rejects ${JSON.stringify(bad)}`, () => throwsCode(() => atoms(bad), 'ATOMIC_UNITS'));
test('large atomic quantities never round through Number', () => assert.equal(atoms('18446744073709551615'), 18446744073709551615n));
test('known valid independently evaluated V0 signal', () => { const e = event(); assert.equal(e.qualifies, true); assert.equal(e.drawdown, 0.75); assert.equal(e.ageHours, 48); });

const invalidSnapshots = [
  ['schema', s => s.schema = 'future'], ['quote identity', s => s.quoteMint = fakeMint(2)],
  ['ticker as mint', s => s.mint = 'MEME'], ['wrong chain', s => s.chain = 'solana-devnet'],
  ['unverified pool', s => s.canonicalPoolVerified = false], ['FDV substitution', s => s.capBasis = 'fdv'],
  ['future ATH', s => s.peakAt = TIME + 1], ['peak known later', s => s.peakKnownAt = TIME + 1],
  ['unknown genesis', s => s.historyFromGenesis = false], ['missing bar', s => s.bars.pop()],
  ['noncontiguous bar', s => s.bars[0].start -= HOUR], ['revised bar', s => s.bars[1].revision = 1],
  ['incomplete bar', s => s.bars[6].complete = false], ['zero baseline', s => s.bars[2].volumeUsd = 0],
  ['negative baseline', s => s.bars[2].volumeUsd = -1], ['infinite cap', s => s.capUsd = Infinity],
  ['NaN cap', s => s.capUsd = NaN], ['quote-bar mismatch', s => s.bars[3].quoteMint = fakeMint(4)],
  ['bar pool mismatch', s => s.bars[3].pool = fakeMint(4)], ['late bar', s => s.bars[0].evidence.availableAt += 121000],
  ['future receipt', s => s.bars[6].evidence.availableAt = s.evaluatedAt + 1],
  ['open hour', s => s.hourEnd += 1], ['delayed evaluation', s => s.evaluatedAt = TIME + 120001],
  ['missing rights', s => s.evidence.rights.retention = false], ['missing provenance', s => s.evidence.payloadHash = 'bad'],
  ['zero close', s => s.bars[6].closeUsd = 0], ['peak below cap', s => s.priorPeakUsd = 100],
];
for (const [name, mutate] of invalidSnapshots) test(`discovery rejects ${name}`, () => { const s = snapshot(); mutate(s); assert.throws(() => evaluateSnapshot(s)); });
for (const [name, mutate] of [
  ['young', s => s.mintedAt += 1], ['old', s => s.mintedAt = TIME - 336 * HOUR - 1],
  ['low cap', s => s.capUsd = 24999], ['high cap', s => { s.capUsd = 250001; s.priorPeakUsd = 1000000; }],
  ['shallow', s => s.liquidityUsd = 14999], ['insufficient peak', s => { s.priorPeakUsd = 149999; s.capUsd = 25000; }],
  ['drawdown too deep', s => s.priorPeakUsd = 1000000], ['drawdown too small', s => s.capUsd = 100000],
  ['low last volume', s => s.bars[6].volumeUsd = 4999], ['not accelerated', s => s.bars[0].volumeUsd = 10000],
  ['flat return', s => s.bars[6].closeUsd = s.bars[6].openUsd],
]) test(`does not qualify ${name}`, () => { const s = snapshot(); mutate(s); assert.equal(evaluateSnapshot(s).qualifies, false); });
test('source clocks separate observed, received, available and evaluation', () => {
  const s = evidence(TIME); s.receivedAt = TIME + 2; s.availableAt = TIME + 1;
  throwsCode(() => source(s, TIME + 3), 'SOURCE_CLOCKS');
});
test('first event cannot be asserted from favorable partial history', () => {
  const s = snapshot(); s.mintedAt -= HOUR;
  const d = discover([s]); assert.equal(d.events.length, 0); assert.equal(d.rejected[0].code, 'FIRST_EVENT_HISTORY_GAP');
});
test('conflicting duplicate hours rejected together, not first favorable wins', () => {
  const s = snapshot(), d = discover([s, clone(s)]); assert.equal(d.events.length, 0); assert.equal(d.rejected.length, 2);
});
test('first event is one per mint; deterministic unsorted input', () => {
  const s = snapshot(), later = clone(s);
  for (const key of ['evaluatedAt', 'hourEnd']) later[key] += HOUR;
  later.evidence = evidence(later.hourEnd, 'later', 30000);
  later.bars.forEach(b => { b.start += HOUR; b.end += HOUR; b.evidence = evidence(b.end, 'bar', 30000); });
  assert.equal(discover([later, s]).events.length, 1);
  assert.equal(discover([later, s]).events[0].hourEnd, TIME);
});

test('integer constant product includes pool fee and impact', () => {
  assert.equal(cpmmOutput(100n, 1000n, 1000n, 0), 90n);
  assert.ok(cpmmOutput(100n, 1000n, 1000n, 30) <= 90n);
  assert.ok(cpmmOutput(500n, 1000n, 1000n, 30) / 5n < cpmmOutput(100n, 1000n, 1000n, 30));
});
test('modeled winning quote subtracts both legs, slippage, conversions and fees', () => {
  const t = run(route(event())); assert.equal(t.state, 'CLOSED'); assert.ok(t.netReturn < 1 && t.netReturn > 0.8);
  assert.match(t.executionBasis, /not a real/); assert.equal(t.receiptHashes.length, 2);
});
test('same reserves roundtrip loses money; not a free mid-price fill', () => assert.ok(run(route(event(), { multiplier: 1 })).netReturn < -0.02));
for (const [name, mutate, reason] of [
  ['wrong quote', o => o.quoteMint = fakeMint(5), 'EXECUTION_IDENTITY'],
  ['wrong pool', o => o.pool = fakeMint(5), 'EXECUTION_IDENTITY'],
  ['stale quote source', o => o.evidence.observedAt -= 30001, 'STALE_EXECUTION'],
  ['unsupported CLMM', o => o.poolType = 'clmm', 'UNSUPPORTED_EXECUTION'],
  ['unknown transfer fee', o => o.transferFeeBps = null, 'UNSUPPORTED_EXECUTION'],
  ['unchecked restrictions', o => o.restrictionsChecked = false, 'UNSUPPORTED_EXECUTION'],
  ['unknown fee', o => o.feeBps = null, 'AMBIGUOUS_FEES'],
  ['unknown conversion fee', o => o.conversionCostBps = null, 'AMBIGUOUS_FEES'],
  ['missing conversion', o => o.conversionEvidence = null, 'CONVERSION_DIRECTION'],
  ['nonexecutable conversion', o => o.conversionEvidence.executable = false, 'CONVERSION_NOT_EXECUTABLE'],
  ['stale conversion', o => o.conversionEvidence.source.observedAt -= 30001, 'CONVERSION_NOT_EXECUTABLE'],
  ['wrong quote size', o => o.quote.inputAtoms = '1', 'QUOTE_SIZE_MISMATCH'],
  ['fake quote success', o => o.quote.simulationPassed = false, 'NO_EXECUTABLE_QUOTE'],
  ['expired quote', o => o.quote.validUntil = o.at - 1, 'QUOTE_EXPIRY'],
  ['overlong validity', o => o.quote.validUntil += 1, 'QUOTE_EXPIRY'],
  ['manufactured amount', o => o.quote.outputAtoms = o.reserveToken, 'IMPOSSIBLE_OR_MANIPULATED_QUOTE'],
  ['impossible minimum', o => o.quote.minOutputAtoms = o.reserveToken, 'IMPOSSIBLE_OR_MANIPULATED_QUOTE'],
  ['missing source rights', o => o.evidence.rights.analysis = false, 'RIGHTS_UNRESOLVED'],
  ['future availability', o => o.evidence.availableAt = asOf + 1, 'SOURCE_CLOCKS'],
  ['underreserved costs', o => o.exitFeeReserveLamports = '0', 'EXIT_FEE_RESERVE'],
]) test(`entry rejects ${name}`, () => { const os = route(event()); mutate(os[0]); const t = run(os); assert.equal(t.state, 'ENTRY_INVALID'); assert.equal(t.reason, reason); assert.equal(t.netReturn, null); });
test('first bad observation cannot be skipped for better later fill', () => {
  const os = route(event()); const bad = clone(os[0]); bad.at--; bad.evidence.availableAt--; bad.quote.inputAtoms = '1';
  // Place both within the approved window, with the invalid one first.
  os[0].at += 10; os[0].evidence = evidence(os[0].at); bad.at += 1; bad.evidence = evidence(bad.at);
  const t = run([bad, ...os]); assert.equal(t.state, 'ENTRY_INVALID');
});
test('conflicting simultaneous executable observations fail closed', () => { const os = route(event()); assert.equal(run([os[0], clone(os[0]), os[1]]).reason, 'CONFLICTING_EXECUTION'); });
for (const delta of [-1, 300001]) test(`outside bounded availability ${delta}`, () => {
  const os = route(event()); os[0].at += delta; assert.equal(run(os).state, 'ENTRY_MISSING');
});
test('inclusive entry tolerance boundary, exit relative to actual entry', () => {
  const os = route(event()); for (const o of os) { o.at += 300000; o.evidence = evidence(o.at); o.conversionEvidence.source = evidence(o.at); o.quote.validUntil = o.at + 30000; }
  assert.equal(run(os).state, 'CLOSED');
});
test('confirmed rug is loss, not missing or removed from cohort', () => {
  const os = route(event()); Object.assign(os[1], { kind: 'failed', failure: 'confirmed-liquidity-removed', failureConfirmed: true, reserveQuote: '0' });
  const t = run(os); assert.equal(t.state, 'EXIT_FAILED'); assert.ok(t.netReturn < -0.99); assert.ok(t.netReturn >= -1);
});
test('unsupported rug allegation remains unknown', () => {
  const os = route(event()); Object.assign(os[1], { kind: 'failed', failure: 'confirmed-liquidity-removed', failureConfirmed: false });
  assert.equal(run(os).state, 'EXIT_INVALID');
});
test('missing exit is not a confirmed failure; full-loss sensitivity explicit', () => {
  const t = run(route(event()).slice(0, 1)); assert.equal(t.state, 'EXIT_MISSING'); assert.equal(t.netReturn, null);
  assert.equal(t.lowerBound, -1); assert.equal(t.upperBound, null);
});
test('immature observations censored, never substituted for exit', () => {
  assert.equal(trade(event(), route(event()).slice(0, 1), { asOf: TIME + HOUR }).state, 'EXIT_CENSORED');
});
test('failed entry preserves cash minus fees and never retries', () => {
  const os = route(event()); Object.assign(os[0], { kind: 'failed', failure: 'confirmed-unfillable', failureConfirmed: true });
  const t = run(os); assert.equal(t.state, 'ENTRY_FAILED'); assert.ok(t.netReturn < 0 && t.netReturn > -0.01);
});
test('exit fee cap is retained, not borrowed or ignored', () => {
  const os = route(event()); os[1].txFeeLamports = '2000000'; os[1].costComponents.other = '1900000'; assert.equal(run(os).reason, 'EXIT_COST_EXCEEDS_RESERVED_CAP');
});
test('large and small allocations require their own exact-size quotes', () => {
  for (const sizeUsd of [25, 100, 500]) assert.equal(trade(event(), route(event(), { sizeUsd }), { sizeUsd, asOf }).state, 'CLOSED');
  assert.equal(trade(event(), route(event()), { sizeUsd: 500, asOf }).reason, 'QUOTE_SIZE_MISMATCH');
});
test('predeclared horizons are executable when evidence exists', () => {
  for (const horizonHours of [1, 6, 24, 72]) assert.equal(trade(event(), route(event(), { horizonHours }), { horizonHours, asOf }).state, 'CLOSED');
  throwsCode(() => trade(event(), [], { asOf, horizonHours: 12 }), 'DECLARED_SCENARIO_ONLY');
});
test('detection delay comparisons do not reuse stale entry', () => {
  assert.equal(trade(event(), route(event()), { asOf, delaySeconds: 900 }).state, 'ENTRY_MISSING');
  assert.equal(trade(event(), route(event(), { delaySeconds: 900 }), { asOf, delaySeconds: 900 }).state, 'CLOSED');
});
test('secondary scenarios retain unsupported rather than invent quotes', () => {
  const results = scenarios(event(), route(event()), asOf); assert.equal(results.length, 17); assert.ok(results.some(x => x.state === 'ENTRY_INVALID'));
});
test('MAE/MFE use sampled executable evidence, never claim full path', () => {
  const os = route(event()), t = run(os), x = excursions(event(), t, os, asOf);
  assert.equal(x.observations, 1); assert.equal(x.completePath, false); assert.notEqual(x.mae, null);
  assert.equal(excursions(event(), t, [], asOf).mae, null);
});
