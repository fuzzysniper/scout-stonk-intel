import { isMint } from '../private-preview/lib/contract.mjs';
import { INPUT, POLICY as P, PROGRAM, PROGRAM_2022, STONK, WSOL, NATIVE } from './policy.mjs';
import { need, raw, r } from './math.mjs';
export { isMint };
export const clock = n => Number.isSafeInteger(n) && n > 0;
export function plain(x, depth = 0) {
    need(depth < 24, 'INPUT_DEPTH');
    if (x === null || typeof x === 'boolean' || typeof x === 'string')
        return;
    if (typeof x === 'number') {
        need(Number.isFinite(x), 'NONFINITE');
        return;
    }
    need(x && typeof x === 'object' && Object.getPrototypeOf(x) === (Array.isArray(x) ? Array.prototype : Object.prototype), 'INPUT_SHAPE');
    for (const d of Object.values(Object.getOwnPropertyDescriptors(x))) {
        need('value' in d, 'ACCESSOR');
        plain(d.value, depth + 1);
    }
}
function sig(x) {
    if (typeof x !== 'string' || !/^[1-9A-HJ-NP-Za-km-z]{64,88}$/.test(x))
        return false;
    const alphabet = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
    let n = 0n, bytes = 0;
    for (const c of x)
        n = n * 58n + BigInt(alphabet.indexOf(c));
    while (n) {
        bytes++;
        n >>= 8n;
    }
    return bytes + x.match(/^1*/)[0].length === 64;
}
export function validateHistory(s) {
    plain(s);
    need(new TextEncoder().encode(JSON.stringify(s)).byteLength <= P.maxBytes, 'INPUT_SIZE');
    need(s?.version === INPUT && s.adapter?.name === P.sourceAdapter && s.adapter.commit === null, 'UNPINNED_CONTRACT');
    need(typeof s.synthetic === 'boolean' && isMint(s.wallet) && clock(s.start) && clock(s.asOf) && s.start < s.asOf, 'IDENTITY_CLOCK');
    const receipts = new Map();
    need(Array.isArray(s.evidence) && s.evidence.length <= P.maxReceipts, 'RECEIPTS');
    for (const e of s.evidence) {
        need(e && /^[A-Za-z0-9_-]{1,80}$/.test(e.id ?? '') && !receipts.has(e.id) && e.wallet === s.wallet && e.synthetic === s.synthetic && ['transaction', 'account', 'coverage', 'price', 'relationship', 'history'].includes(e.kind) && typeof e.source === 'string' && e.source.length > 0 && e.source.length <= 120 && /^[a-f0-9]{64}$/.test(e.sha256 ?? '') && clock(e.receivedAt) && e.receivedAt <= s.asOf && (e.sourceAt === null || clock(e.sourceAt) && e.sourceAt <= e.receivedAt), 'RECEIPT');
        receipts.set(e.id, e);
    }
    function refs(x, kind, at) {
        need(x && clock(at) && clock(x.knownAt) && x.knownAt >= at && x.knownAt <= s.asOf && Array.isArray(x.evidenceIds) && x.evidenceIds.length > 0 && x.evidenceIds.length <= 16, 'FACT_CLOCK');
        for (const id of x.evidenceIds) {
            const e = receipts.get(id);
            need(e && e.kind === kind && e.receivedAt <= x.knownAt, 'FACT_RECEIPT');
        }
    }
    const assets = new Map();
    need(Array.isArray(s.assets) && s.assets.length <= P.maxAssets, 'ASSETS');
    for (const a of s.assets) {
        need(isMint(a.mint) && !assets.has(a.mint) && Number.isInteger(a.decimals) && a.decimals >= 0 && a.decimals <= 18 && [PROGRAM, PROGRAM_2022].includes(a.program) && ['position', 'quote'].includes(a.role) && typeof a.extensionsVerified === 'boolean', 'ASSET_IDENTITY');
        if ([STONK, WSOL].includes(a.mint))
            need(a.decimals === 9 && a.program === PROGRAM, 'KNOWN_QUOTE_UNITS');
        refs(a, 'account', a.at);
        assets.set(a.mint, a);
    }
    const accounts = new Map();
    need(Array.isArray(s.accounts) && s.accounts.length <= P.maxAccounts, 'ACCOUNTS');
    for (const a of s.accounts) {
        need(isMint(a.address) && !accounts.has(a.address) && a.owner === s.wallet && assets.get(a.mint)?.role === 'position' && typeof a.initialActive === 'boolean', 'ACCOUNT_IDENTITY');
        raw(a.openingRaw);
        need(a.initialActive || a.openingRaw === '0', 'CLOSED_OPENING');
        refs(a, 'account', s.start);
        accounts.set(a.address, a);
    }
    const coverage = s.coverage;
    need(coverage?.from === s.start && coverage.to === s.asOf && Array.isArray(coverage.gaps) && coverage.gaps.length <= 100 && coverage.gaps.every(x => /^[A-Z_]{1,80}$/.test(x)), 'COVERAGE');
    for (const k of ['signaturesComplete', 'transactionsComplete', 'closedAccountsComplete', 'accountsComplete', 'openingInventoryVerified', 'paginationExhausted'])
        need(typeof coverage[k] === 'boolean', 'COVERAGE_FLAG');
    refs(coverage, 'coverage', s.asOf);
    const complete = ['signaturesComplete', 'transactionsComplete', 'closedAccountsComplete', 'accountsComplete', 'openingInventoryVerified', 'paginationExhausted'].every(k => coverage[k]) && coverage.gaps.length === 0;
    need(Array.isArray(s.retainedWindows ?? []) && (s.retainedWindows ?? []).length <= 100, 'RETAINED_WINDOWS');
    for (const w of s.retainedWindows ?? []) {
        need(clock(w.start) && clock(w.end) && w.start < w.end && w.start >= s.start && w.end <= s.asOf && typeof w.complete === 'boolean', 'RETAINED_WINDOW');
        refs(w, 'coverage', w.end);
    }
    const fx = new Map();
    need(Array.isArray(s.fx) && s.fx.length <= P.maxReceipts, 'FX');
    for (const q of s.fx) {
        need(/^[A-Za-z0-9_-]{1,80}$/.test(q.id ?? '') && !fx.has(q.id) && (q.asset === NATIVE || assets.has(q.asset)) && /^[1-9][0-9]{0,27}$/.test(q.usdAtomsPerUnit ?? '') && clock(q.at), 'FX_IDENTITY');
        refs(q, 'price', q.at);
        need(q.evidenceIds.every(id => receipts.get(id).sourceAt === q.at), 'FX_SOURCE_CLOCK');
        fx.set(q.id, q);
    }
    const convert = (amount, asset, at, id) => {
        const q = fx.get(id), a = asset === NATIVE ? { decimals: 9 } : assets.get(asset);
        if (!q || q.asset !== asset || q.at > at || at - q.at > P.priceLagMs || !a)
            return null;
        return r(amount * BigInt(q.usdAtomsPerUnit), 10n ** BigInt(a.decimals));
    };
    need(Array.isArray(s.transactions) && s.transactions.length <= P.maxTransactions, 'TRANSACTIONS');
    const listed = coverage.listedSignatureCount ?? null;
    need(listed === null || Number.isSafeInteger(listed) && listed >= s.transactions.length && (!complete || listed === s.transactions.length), 'COVERAGE_COUNT_CONFLICT');
    const seen = new Set();
    let prior = null;
    for (const t of s.transactions) {
        need(sig(t.signature) && !seen.has(t.signature) && Number.isSafeInteger(t.slot) && t.slot > 0 && Number.isSafeInteger(t.transactionIndex) && t.transactionIndex >= 0 && clock(t.ts) && t.ts >= s.start && t.ts < s.asOf && typeof t.success === 'boolean' && t.finality === 'finalized', 'TRANSACTION_IDENTITY');
        need(!prior || t.ts >= prior.ts && (t.slot > prior.slot || t.slot === prior.slot && t.transactionIndex > prior.transactionIndex), 'TRANSACTION_ORDER');
        prior = t;
        seen.add(t.signature);
        refs(t, 'transaction', t.ts);
        raw(t.feeLamports);
        need(isMint(t.feePayer) && typeof t.ownerCostsComplete === 'boolean', 'FEE_ATTRIBUTION');
        raw(t.extraOwnerFeeLamports);
        for (const field of ['rentDepositedLamports', 'rentRefundedLamports'])
            if (t[field] !== null)
                raw(t[field]);
        need(Array.isArray(t.actions) && t.actions.length <= P.maxActions && (t.success || t.actions.length === 0), 'FAILED_EFFECTS');
        const used = new Set();
        let index = -1;
        for (const a of t.actions) {
            need(Number.isInteger(a.index) && a.index > index && a.index < 1000 && ['swap', 'transfer', 'open_account', 'close_account'].includes(a.kind), 'ACTION');
            index = a.index;
            const indices = a.kind === 'swap' ? a.consumedIndices : [a.index];
            need(Array.isArray(indices) && indices.length > 0 && indices.length <= 32 && indices.includes(a.index) && indices.every(i => Number.isInteger(i) && i >= 0 && i < 1000 && !used.has(i)) && new Set(indices).size === indices.length, 'ROUTE_DUPLICATION');
            for (const i of indices)
                used.add(i);
            if (a.kind === 'swap') {
                need(a.normalization === 'net_wallet_swap' && a.quoteIncludesProtocolFees === true && ['buy', 'sell'].includes(a.side) && assets.get(a.mint)?.role === 'position' && assets.get(a.quoteMint)?.role === 'quote' && a.mint !== a.quoteMint && accounts.get(a.account)?.mint === a.mint && isMint(a.pool) && raw(a.baseRaw) > 0n && raw(a.quoteRaw) > 0n, 'SWAP_SCOPE');
            }
            else if (a.kind === 'transfer') {
                need(assets.get(a.mint)?.role === 'position' && isMint(a.from) && isMint(a.to) && a.from !== a.to && (accounts.has(a.from) || accounts.has(a.to)) && raw(a.raw) > 0n && [a.from, a.to].every(x => !accounts.has(x) || accounts.get(x).mint === a.mint), 'TRANSFER_SCOPE');
            }
            else
                need(accounts.has(a.account) && accounts.get(a.account).mint === a.mint, 'ACCOUNT_EVENT');
        }
    }
    need(Array.isArray(s.ending) && s.ending.length === accounts.size, 'ENDING_COVERAGE');
    const endSeen = new Set();
    for (const a of s.ending) {
        need(accounts.has(a.account) && !endSeen.has(a.account) && typeof a.exists === 'boolean', 'ENDING_ACCOUNT');
        raw(a.raw);
        need(a.exists || a.raw === '0', 'CLOSED_ENDING');
        refs(a, 'account', s.asOf);
        endSeen.add(a.account);
    }
    need(Array.isArray(s.marks) && s.marks.length <= P.maxAssets, 'MARKS');
    const marks = new Set();
    for (const m of s.marks) {
        need(assets.get(m.mint)?.role === 'position' && !marks.has(m.mint) && isMint(m.pool) && assets.get(m.quoteMint)?.role === 'quote' && clock(m.at) && /^[1-9][0-9]{0,27}$/.test(m.usdAtomsPerUnit ?? '') && m.basis === 'reported_spot_not_fill', 'MARK');
        refs(m, 'price', m.at);
        need(m.evidenceIds.every(id => receipts.get(id).sourceAt === m.at), 'MARK_SOURCE_CLOCK');
        marks.add(m.mint);
    }
    need(Array.isArray(s.tokenHistory) && s.tokenHistory.length <= P.maxAssets, 'TOKEN_HISTORY');
    const histories = new Set();
    for (const h of s.tokenHistory) {
        need(assets.get(h.mint)?.role === 'position' && !histories.has(h.mint) && Array.isArray(h.prices) && h.prices.length <= 500, 'TOKEN_HISTORY_IDENTITY');
        histories.add(h.mint);
        if (h.launch)
            refs(h.launch, 'history', h.launch.at);
        let last = 0;
        for (const p of h.prices) {
            need(clock(p.at) && p.at > last && isMint(p.pool) && assets.get(p.quoteMint)?.role === 'quote' && /^[1-9][0-9]{0,27}$/.test(p.usdAtomsPerUnit ?? ''), 'HISTORICAL_PRICE');
            refs(p, 'price', p.at);
            need(p.evidenceIds.every(id => receipts.get(id).sourceAt === p.at), 'PRICE_SOURCE_CLOCK');
            last = p.at;
        }
    }
    const rel = s.relationship;
    need(rel && ['candidate', 'launch_linked', 'suspected_insider', 'router', 'exchange', 'lp', 'bot', 'fee_recipient', 'ambiguous'].includes(rel.role) && ['distinct_observed', 'shared', 'unknown'].includes(rel.funding) && Array.isArray(rel.links) && rel.links.length <= 100 && rel.links.every(l => isMint(l.wallet) && ['shared_funder', 'synchrony', 'shared_infrastructure', 'fee_distribution'].includes(l.kind)), 'RELATIONSHIP');
    refs(rel, 'relationship', rel.at);
    return { s, assets, accounts, receipts, complete, convert };
}
