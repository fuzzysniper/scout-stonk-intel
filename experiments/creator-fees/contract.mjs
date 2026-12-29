// Creator Fee Evidence v0.1 — offline-only. Never upgrades supplied references to proof.
export const CONTRACT = 'creator-fees/0.1';
export const STATUSES = ['VERIFIED', 'CONTRADICTED', 'UNKNOWN', 'STALE'];
export const WSOL = 'So11111111111111111111111111111111111111112';
export const FREENET = '4fLuSiBTiMsJRmYqnY5sGuVsaDR7UwRt3cZTur4npump';
const B58 = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
export function isMint(value) {
  if (typeof value !== 'string' || value.length < 32 || value.length > 44) return false;
  let n = 0n;
  for (const ch of value) { const d = B58.indexOf(ch); if (d < 0) return false; n = n * 58n + BigInt(d); }
  let bytes = 0; while (n > 0n) { bytes++; n >>= 8n; }
  return bytes + (value.match(/^1*/)?.[0].length || 0) === 32;
}
export function uint(value) {
  if (typeof value !== 'string' || !/^(0|[1-9][0-9]*)$/.test(value)) throw Error('Unsigned integer string required');
  return BigInt(value);
}
export function decimal(value, places = 9) {
  if (value === null || value === undefined) return 'Unknown';
  const n = uint(value), base = 10n ** BigInt(places);
  const fraction = (n % base).toString().padStart(places, '0').replace(/0+$/, '');
  return (n / base).toString() + (fraction ? '.' + fraction : '');
}
export function validateAllocation(recipients) {
  if (!Array.isArray(recipients) || recipients.length < 1 || recipients.length > 10) return false;
  const keys = new Set();
  for (const r of recipients) {
    if (!isMint(r.address) || keys.has(r.address) || !Number.isInteger(r.bps) || r.bps <= 0 || r.bps > 10000) return false;
    keys.add(r.address);
  }
  return recipients.reduce((s,r) => s + r.bps, 0) === 10000;
}
export function apportion(amount, recipients) {
  if (!validateAllocation(recipients)) throw Error('Invalid shareholder allocation');
  const total = uint(amount);
  const shares = recipients.map(r => ({address:r.address, amount:(total * BigInt(r.bps) / 10000n).toString()}));
  const remainder = total - shares.reduce((s,r) => s + BigInt(r.amount), 0n);
  return {shares, remainder:remainder.toString(), scope:'Floor calculation only; no assumption about protocol remainder payout.'};
}
export function nativeClaimable(lamports, rentExemptMinimum) {
  if (lamports === null || rentExemptMinimum === null) return null;
  const n = uint(lamports), rent = uint(rentExemptMinimum);
  if (n < rent) throw Error('Balance below rent minimum');
  return (n-rent).toString();
}
// Caller must supply reviewed transfer classification. Unclassified transfers make totals unavailable.
export function distributionTotal(events) {
  const seen = new Map(); let total = 0n;
  for (const e of events) {
    if (!e.id || !['internal','distribution'].includes(e.kind) || e.unit !== 'lamports' || e.failed !== false) throw Error('Unclassified or unsuccessful transfer');
    const amount = uint(e.amount);
    const identity = JSON.stringify([e.kind,e.amount,e.unit,e.failed]);
    if (seen.has(e.id)) { if (seen.get(e.id) !== identity) throw Error('Conflicting duplicate'); continue; }
    seen.set(e.id,identity);
    if (e.kind === 'distribution') total += amount;
  }
  return {amount:total.toString(),scope:'Observed classified transfers only; not lifetime generated fees.'};
}
export function settlementDifference(grossCents, netCents) {
  if (grossCents === null || netCents === null) return null;
  const gross = uint(grossCents), net = uint(netCents);
  if (net > gross) throw Error('Net exceeds gross');
  return (gross-net).toString();
}
export function validateReport(report) {
  if (!report || report.version !== CONTRACT || !['synthetic','supplied-reference'].includes(report.mode)) throw Error('Offline evidence mode required');
  if (!isMint(report.mint) || typeof report.name !== 'string') throw Error('Invalid identity');
  if (!Array.isArray(report.receipts) || !Array.isArray(report.claims)) throw Error('Missing evidence lists');
  const refs = new Map();
  for (const r of report.receipts) {
    if (!r.id || refs.has(r.id) || r.sourceType !== report.mode || !r.scope || !r.reference ||
        !['date','second','unknown'].includes(r.precision) || typeof r.stale !== 'boolean') throw Error('Invalid receipt');
    if (r.observedAt !== null && !Number.isFinite(Date.parse(r.observedAt))) throw Error('Invalid observation time');
    if (r.slot !== null && (typeof r.slot !== 'string' || !/^[0-9]+$/.test(r.slot))) throw Error('Invalid slot');
    if (r.expiresAt !== null && !Number.isFinite(Date.parse(r.expiresAt))) throw Error('Invalid expiry');
    refs.set(r.id,r);
  }
  const claims = new Set();
  for (const c of report.claims) {
    if (!c.id || claims.has(c.id) || typeof c.text !== 'string' || !['supports','contradicts','unknown'].includes(c.relation) ||
      !Array.isArray(c.receiptIds) || c.receiptIds.some(id=>!refs.has(id))) throw Error('Invalid claim evidence');
    claims.add(c.id);
  }
  for (const m of report.metrics) {
    if (!m.label || !['SOL','USD','WSOL','count'].includes(m.unit) || !Array.isArray(m.receiptIds) || m.receiptIds.some(id=>!refs.has(id))) throw Error('Invalid metric');
    if (m.value !== null) uint(m.value);
  }
  return report;
}
export function project(report, asOf) {
  validateReport(report);
  if (!Number.isFinite(Date.parse(asOf))) throw Error('Explicit evaluation clock required');
  const now = Date.parse(asOf), refs = new Map(report.receipts.map(r=>[r.id,r]));
  function stale(ids) { return ids.some(id=>{const r=refs.get(id);return r.stale || (r.expiresAt !== null && Date.parse(r.expiresAt)<=now);}); }
  function usable(ids) { return ids.length > 0 && ids.every(id => {
    const r=refs.get(id); return r.observedAt !== null && Date.parse(r.observedAt)<=now && r.precision!=='unknown';
  }); }
  const claims=report.claims.map(c=>({...c,status:stale(c.receiptIds)?'STALE':
    report.mode==='supplied-reference' || !usable(c.receiptIds) || c.relation==='unknown' ? 'UNKNOWN':
    c.relation==='contradicts'?'CONTRADICTED':'VERIFIED'}));
  const priority = {CONTRADICTED:0,STALE:1,UNKNOWN:2,VERIFIED:3};
  claims.sort((a,b)=>priority[a.status]-priority[b.status]);
  const metrics=report.metrics.map(m=>({...m,status:stale(m.receiptIds)?'STALE':
    m.value===null || report.mode==='supplied-reference' || !usable(m.receiptIds)?'UNKNOWN':'VERIFIED'}));
  return {...report,claims,metrics,asOf,notice:report.mode==='synthetic'
    ? 'DEMO / SYNTHETIC · fictional evidence, never live'
    : report.receipts.length===0 ? 'MANUAL INPUT · NO LIVE VERIFICATION'
    : 'SUPPLIED HISTORICAL REFERENCE · not independently verified · not current'};
}
