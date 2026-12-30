import { isMint } from './contract.mjs';
import { uint, covered } from './wave-input.mjs';
import { INPUT_PROFILE, INTELLIGENCE_POLICY as P } from './wave-intelligence-policy.mjs';
export { uint, covered };
const need = (x, c) => { if (!x)
    throw Error(c); };
export const clock = x => Number.isSafeInteger(x) && x > 0;
export const money = x => Number.isFinite(x) && x >= 0 && x <= 1e15;
export const ratio = (a, b) => b > 0n ? Number(a * 100000000n / b) / 1e8 : null;
export const eventKey = e => e.signature + ':' + e.index;
function json(x, n = 0) { need(n < 24, 'input_depth'); if (x === null || typeof x === 'boolean' || typeof x === 'string')
    return; if (typeof x === 'number') {
    need(Number.isFinite(x), 'nonfinite');
    return;
} need(x && typeof x === 'object' && (Array.isArray(x) || Object.getPrototypeOf(x) === Object.prototype), 'input_shape'); for (const d of Object.values(Object.getOwnPropertyDescriptors(x))) {
    need('value' in d, 'accessor');
    json(d.value, n + 1);
} }
function signature(x) { if (typeof x !== 'string' || !/^[1-9A-HJ-NP-Za-km-z]{64,88}$/.test(x))
    return false; const b = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz'; let n = 0n; for (const c of x)
    n = n * 58n + BigInt(b.indexOf(c)); let bytes = 0; while (n) {
    bytes++;
    n >>= 8n;
} return bytes + x.match(/^1*/)[0].length === 64; }
export function validateIntelligence(s) {
    json(s);
    need(JSON.stringify(s).length <= P.maxBytes, 'input_size');
    need(s?.version === INPUT_PROFILE && s.sourceContract?.name === 'A_CONTRACT_PENDING' && s.sourceContract.commit === null, 'unreconciled_contract');
    need(typeof s.synthetic === 'boolean' && isMint(s.mint) && isMint(s.pool) && isMint(s.quoteMint) && s.quoteMint !== s.pool && s.mint !== s.pool && s.mint !== s.quoteMint && clock(s.asOf) && clock(s.start) && s.start < s.asOf, 'identity_clock');
    need(Number.isInteger(s.baseDecimals) && s.baseDecimals >= 0 && s.baseDecimals <= 18 && Number.isInteger(s.quoteDecimals) && s.quoteDecimals >= 0 && s.quoteDecimals <= 18, 'units');
    uint(s.supplyRaw);
    need(uint(s.supplyRaw) > 0n, 'supply');
    need(Array.isArray(s.evidence) && s.evidence.length > 0 && s.evidence.length <= 500, 'evidence');
    const receipts = new Map();
    for (const e of s.evidence) {
        need(e && typeof e.id === 'string' && /^[A-Za-z0-9_-]{1,80}$/.test(e.id) && !receipts.has(e.id) && ['transaction', 'account', 'market', 'coverage', 'relationship'].includes(e.kind) && e.mint === s.mint && (e.pool === null || isMint(e.pool)) && e.quoteMint === s.quoteMint && typeof e.source === 'string' && e.source.length > 0 && e.source.length <= 120 && /^[a-f0-9]{64}$/.test(e.bodySha256 ?? '') && clock(e.receivedAt) && e.receivedAt <= s.asOf && (e.sourceAt === null || clock(e.sourceAt) && e.sourceAt <= e.receivedAt) && e.synthetic === s.synthetic, 'receipt_identity_clock');
        receipts.set(e.id, e);
    }
    const refs = (x, kind, ts, pool = false) => { need(x && clock(x.knownAt) && x.knownAt <= s.asOf && clock(ts) && ts <= x.knownAt && Array.isArray(x.evidenceIds) && x.evidenceIds.length > 0 && x.evidenceIds.length <= 16, 'fact_receipt'); for (const id of x.evidenceIds) {
        const e = receipts.get(id);
        need(e && e.kind === kind && e.receivedAt <= x.knownAt && (!pool || e.pool === (pool === true ? s.pool : pool)), 'fact_provenance');
    } };
    refs(s.supply, 'account', s.supply.at);
    need(s.supply.raw === s.supplyRaw && s.supply.at <= s.asOf && s.asOf - s.supply.at <= P.endpointLagMs, 'supply_clock');
    need(Array.isArray(s.coverage) && s.coverage.length <= 500, 'coverage');
    for (const c of s.coverage) {
        need(['trades', 'movements', 'relationships'].includes(c.channel) && clock(c.start) && clock(c.end) && c.start < c.end && c.end <= s.asOf && typeof c.complete === 'boolean', 'coverage_interval');
        refs(c, 'coverage', c.end);
    }
    need(Array.isArray(s.actors) && s.actors.length <= P.maxAccounts, 'actors');
    const actors = new Map();
    for (const a of s.actors) {
        need(isMint(a.wallet) && !actors.has(a.wallet) && ['launch_linked', 'candidate', 'suspected_insider', 'exchange', 'router', 'lp', 'bot', 'ambiguous'].includes(a.classification) && ['distinct_observed', 'shared', 'unknown', 'not_applicable'].includes(a.funding) && ['early_whale', 'later_whale', 'other'].includes(a.cohort), 'actor');
        refs(a, 'relationship', a.at);
        actors.set(a.wallet, a);
    }
    need(Array.isArray(s.accounts) && s.accounts.length <= P.maxAccounts, 'accounts');
    const accounts = new Map();
    for (const a of s.accounts) {
        need(isMint(a.address) && !accounts.has(a.address) && actors.has(a.controller) && ['wallet', 'withdrawable_pool'].includes(a.kind), 'account_identity');
        need(a.kind !== 'withdrawable_pool' || isMint(a.pool), 'inventory_pool');
        refs(a, 'account', a.at);
        accounts.set(a.address, a);
    }
    need(Array.isArray(s.checkpoints) && s.checkpoints.length <= 100, 'checkpoints');
    let previous = 0;
    for (const p of s.checkpoints) {
        need(clock(p.at) && p.at >= s.start && p.at > previous && p.at <= s.asOf && typeof p.complete === 'boolean' && Array.isArray(p.balances), 'checkpoint');
        previous = p.at;
        refs(p, 'account', p.at);
        const seen = new Set();
        for (const b of p.balances) {
            need(accounts.has(b.account) && !seen.has(b.account), 'checkpoint_account');
            seen.add(b.account);
            uint(b.raw);
            if (b.sellableRaw !== null)
                need(uint(b.sellableRaw) <= uint(b.raw), 'sellability');
        }
        need(!p.complete || seen.size === accounts.size, 'checkpoint_coverage');
    }
    need(Array.isArray(s.trades) && Array.isArray(s.transfers) && s.trades.length + s.transfers.length <= P.maxEvents, 'events');
    const keys = new Set(), transactions = new Map();
    const event = (e, pool = true) => { need(clock(e.ts) && e.ts >= s.start && e.ts < s.asOf && Number.isSafeInteger(e.slot) && e.slot > 0 && signature(e.signature) && Number.isInteger(e.index) && e.index >= 0 && e.index < 1000, 'event_identity'); const key = eventKey(e); need(!keys.has(key), 'duplicate_instruction'); keys.add(key); const prior = transactions.get(e.signature); need(!prior || prior.ts === e.ts && prior.slot === e.slot, 'transaction_conflict'); transactions.set(e.signature, { ts: e.ts, slot: e.slot }); refs(e, 'transaction', e.ts, pool); };
    previous = 0;
    for (const t of s.trades) {
        event(t);
        need(t.ts >= previous && ['buy', 'sell'].includes(t.side) && accounts.get(t.account)?.controller === t.wallet && accounts.get(t.account)?.kind === 'wallet' && t.pool === s.pool, 'trade_identity_order');
        previous = t.ts;
        need(uint(t.baseRaw) > 0n && uint(t.quoteRaw) > 0n, 'trade_raw');
        need(t.usd === null || money(t.usd), 'usd');
        if (t.usd !== null) {
            need(t.usdPricing === 'same_time_quote_usd', 'unverified_pricing');
            refs({ knownAt: t.knownAt, evidenceIds: t.usdEvidenceIds }, 'market', t.ts, true);
            for (const id of t.usdEvidenceIds) {
                const e = receipts.get(id);
                need(e.sourceAt !== null && Math.abs(e.sourceAt - t.ts) <= P.endpointLagMs, 'price_clock');
            }
        }
    }
    previous = 0;
    for (const t of s.transfers) {
        event(t, t.kind === 'withdrawal' ? accounts.get(t.from)?.pool : false);
        need(t.ts >= previous && isMint(t.from) && isMint(t.to) && t.from !== t.to && (accounts.has(t.from) || accounts.has(t.to)) && ['transfer', 'withdrawal'].includes(t.kind) && uint(t.raw) > 0n, 'movement');
        previous = t.ts;
        if (t.kind === 'withdrawal')
            need(accounts.get(t.from)?.kind === 'withdrawable_pool', 'withdrawal_account');
    }
    need(Array.isArray(s.links) && s.links.length <= 1000, 'links');
    for (const l of s.links) {
        need(['shared_funder', 'synchronized'].includes(l.kind) && Array.isArray(l.wallets) && l.wallets.length >= 2 && l.wallets.length <= 50 && l.wallets.every(isMint), 'link');
        refs(l, 'relationship', l.at);
    }
    need(Array.isArray(s.market) && s.market.length <= P.maxPoints, 'market');
    previous = 0;
    for (const m of s.market) {
        need(clock(m.ts) && m.ts >= s.start && m.ts > previous && m.ts <= s.asOf && money(m.priceUsd) && m.priceUsd > 0 && money(m.liquidityUsd), 'market_point');
        previous = m.ts;
        refs(m, 'market', m.ts, true);
    }
    need(Array.isArray(s.holders) && s.holders.length <= 100, 'holders');
    previous = 0;
    for (const h of s.holders) {
        need(clock(h.at) && h.at > previous && h.at <= s.asOf && Number.isSafeInteger(h.count) && h.count >= 0 && ['complete_owner_census', 'provider_report', 'sample'].includes(h.basis) && typeof h.source === 'string' && h.source.length > 0 && h.source.length <= 120, 'holders');
        previous = h.at;
        refs(h, 'account', h.at);
    }
    const coverage = (channel, a, b) => covered(s.coverage.filter(c => c.channel === channel), a, b);
    return { s, actors, accounts, receipts, coverage };
}
// Reconstruct from the first complete anchor, then verify every later checkpoint.
// Same-owner withdrawals cancel in aggregate; transfers never become buys/sells.
export function ledger(c) {
    const { s, accounts } = c, anchor = s.checkpoints[0], issues = [];
    if (!anchor?.complete)
        return { positions: () => null, issues: ['missing_complete_anchor'], anchorAt: null };
    const movements = [...s.trades.map(t => ({ ts: t.ts, slot: t.slot, signature: t.signature, index: t.index, key: eventKey(t), changes: [[t.account, (t.side === 'buy' ? 1n : -1n) * uint(t.baseRaw)]] })), ...s.transfers.map(t => ({ ts: t.ts, slot: t.slot, signature: t.signature, index: t.index, key: eventKey(t), changes: [[t.from, -uint(t.raw)], [t.to, uint(t.raw)]] }))].sort((a, b) => a.ts - b.ts || a.slot - b.slot || a.signature.localeCompare(b.signature) || a.index - b.index);
    function positions(at) { if (at < anchor.at || !c.coverage('movements', anchor.at, at))
        return null; const balances = new Map(anchor.balances.map(b => [b.account, uint(b.raw)])); for (const t of movements) {
        if (t.ts < anchor.at || t.ts >= at)
            continue;
        for (const [account, delta] of t.changes)
            if (accounts.has(account)) {
                const raw = balances.get(account) + delta;
                if (raw < 0n)
                    return null;
                balances.set(account, raw);
            }
    } return balances; }
    for (const p of s.checkpoints.slice(1)) {
        const computed = positions(p.at);
        if (!computed || p.balances.some(b => computed.get(b.account) !== uint(b.raw)))
            issues.push('checkpoint_reconciliation_failed');
    }
    return { positions: at => issues.length ? null : positions(at), issues: [...new Set(issues)], anchorAt: anchor.at };
}
