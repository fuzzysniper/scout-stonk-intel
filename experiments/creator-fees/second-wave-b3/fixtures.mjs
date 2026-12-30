// SYNTHETIC ONLY: no transaction, wallet performance, balance or price here was acquired.
import { fixture as parentFixture, rebalance, key, NOW } from '../second-wave-v2/fixtures.mjs';
import { INPUT } from './policy.mjs';
export { rebalance, key, NOW };
export function fixture() { return { version: INPUT, mode: 'synthetic', snapshot: parentFixture(), histories: [], fundingLinks: [], cohort: null }; }
export function receipt(s, id, kind, at, pool = null) {
  s.evidence.push({ id, kind, mint: s.mint, pool, quoteMint: s.quoteMint, source: 'SYNTHETIC B3 ONLY', bodySha256: 'b'.repeat(64), sourceAt: at, receivedAt: at, synthetic: true });
  return [id];
}
export function addTrade(s, wallet, side, ts, raw = '100000000', usd = 300) {
  const n = s.trades.length + s.transfers.length + 500, tx = 'extra_tx_' + n, price = 'extra_price_' + n;
  s.trades.push({ wallet, account: wallet, pool: s.pool, side, ts, slot: 200000 + Math.floor((ts - s.start) / 1000), signature: key(n, 64), index: 0, baseRaw: raw, quoteRaw: '1000000000', usd, usdPricing: 'same_time_quote_usd', usdEvidenceIds: receipt(s, price, 'market', ts, s.pool), knownAt: ts, evidenceIds: receipt(s, tx, 'transaction', ts, s.pool) });
  s.trades.sort((a, b) => a.ts - b.ts || a.slot - b.slot);
  return rebalance(s);
}
export function cohortFixture() {
  const input = fixture(), s = input.snapshot, shift = 21600000;
  s.start = NOW - 8 * 3600000;
  s.checkpoints[0].at = s.start;
  const accountRefs = receipt(s, 'early_accounts', 'account', s.start), relRefs = receipt(s, 'early_roles', 'relationship', s.start);
  for (const a of s.accounts) { a.at = s.start; a.knownAt = s.start; a.evidenceIds = accountRefs; }
  for (const a of s.actors) { a.at = s.start; a.knownAt = s.start; a.evidenceIds = relRefs; }
  s.checkpoints[0].knownAt = s.start; s.checkpoints[0].evidenceIds = accountRefs;
  for (const e of s.evidence.filter(e => /^price\d+$/.test(e.id))) { e.sourceAt -= shift; e.receivedAt = e.sourceAt; }
  let n = 0;
  for (const t of [...s.trades, ...s.transfers]) {
    t.ts -= shift; t.knownAt = t.ts;
    const pool = t.kind === 'withdrawal' ? s.accounts.find(a => a.address === t.from).pool : s.pool;
    t.evidenceIds = receipt(s, 'early_tx_' + n++, 'transaction', t.ts, pool);
  }
  const start = NOW - shift - 2700000, end = start + 900000;
  input.cohort = { start, end, at: end, knownAt: end, wallets: s.actors.filter(a => a.classification === 'candidate').map(a => a.wallet), evidenceIds: receipt(s, 'cohort', 'coverage', end) };
  s.coverage = ['trades', 'movements', 'relationships'].flatMap(channel => [end, end + 900000, end + 3600000, end + 21600000, NOW].map((target, i) => ({ channel, start: s.start, end: target, complete: true, knownAt: target, evidenceIds: receipt(s, 'cover_' + channel + i, 'coverage', target) })));
  return { ...input, snapshot: rebalance(s) };
}
