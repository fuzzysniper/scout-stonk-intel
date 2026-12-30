// EVERY event, price, account, linkage and receipt in this file is SYNTHETIC.
import { key } from '../second-wave/fixtures.mjs';
import { WSOL } from '../private-preview/lib/contract.mjs';
import { WOFL, INPUT_PROFILE } from '../private-preview/lib/wave-intelligence-policy.mjs';
export const NOW = 1798657200000; // fixed, unrelated to a captured live response
export { key };
export function fixture({ mint = key(900), synthetic = true } = {}) {
    const start = NOW - 4 * 3600000, pool = key(999), sourcePool = key(998), launch = key(1), buyers = [2, 3, 4, 5].map(n => key(n)), vault = key(100), baseDecimals = 6;
    const s = { version: INPUT_PROFILE, sourceContract: { name: 'A_CONTRACT_PENDING', commit: null }, synthetic, mint, pool, quoteMint: WSOL, asOf: NOW, start, baseDecimals, quoteDecimals: 9, supplyRaw: '1000000000000', evidence: [], coverage: [], actors: [], accounts: [], checkpoints: [], trades: [], transfers: [], links: [], market: [], holders: [] };
    const receipt = (id, kind, sourceAt = NOW, atPool = null) => { s.evidence.push({ id, kind, mint, pool: atPool, quoteMint: WSOL, source: 'SYNTHETIC ONLY', bodySha256: 'a'.repeat(64), receivedAt: NOW, sourceAt, synthetic }); return [id]; };
    const refs = { account: receipt('account', 'account'), coverage: receipt('coverage', 'coverage'), relationship: receipt('relationship', 'relationship'), market: receipt('market', 'market', NOW, pool), transaction: receipt('transaction', 'transaction', NOW, pool), withdrawal: receipt('withdrawal', 'transaction', NOW, sourcePool) };
    const fact = (x, kind) => ({ ...x, knownAt: NOW, evidenceIds: refs[kind] });
    s.supply = fact({ at: NOW, raw: s.supplyRaw }, 'account');
    s.coverage = ['trades', 'movements', 'relationships'].map(channel => fact({ channel, start, end: NOW, complete: true }, 'coverage'));
    for (const [i, wallet] of [launch, ...buyers].entries()) {
        s.actors.push(fact({ wallet, at: start, classification: i === 0 ? 'launch_linked' : 'candidate', funding: i === 0 ? 'not_applicable' : 'distinct_observed', cohort: i === 0 ? 'early_whale' : i === 1 ? 'later_whale' : 'other' }, 'relationship'));
        s.accounts.push(fact({ address: wallet, controller: wallet, kind: 'wallet', at: start }, 'account'));
    }
    s.accounts.push(fact({ address: vault, controller: launch, kind: 'withdrawable_pool', pool: sourcePool, at: start }, 'account'));
    const opening = [{ account: launch, raw: '10000000000', sellableRaw: '10000000000' }, ...buyers.map(account => ({ account, raw: '0', sellableRaw: '0' })), { account: vault, raw: '90000000000', sellableRaw: '90000000000' }];
    s.checkpoints.push(fact({ at: start, complete: true, balances: opening }, 'account'));
    let seq = 1;
    function trade(wallet, side, ts, tokens, usd) { const id = 'price' + seq; receipt(id, 'market', ts, pool); s.trades.push(fact({ wallet, account: wallet, pool, side, ts, slot: 100000 + Math.floor((ts - start) / 1000), signature: key(seq++, 64), index: 0, baseRaw: String(tokens * 1e6), quoteRaw: String(Math.round(usd / 100 * 1e9)), usd, usdPricing: 'same_time_quote_usd', usdEvidenceIds: [id] }, 'transaction')); }
    // A repeated withdrawal is an internal inventory relocation; only the later swap is distribution.
    for (let i = 0; i < 3; i++) {
        const ts = NOW - (3 - i) * 900000 + 60000;
        s.transfers.push(fact({ kind: 'withdrawal', from: vault, to: launch, raw: '1000000000', ts, slot: 100000 + Math.floor((ts - start) / 1000), signature: key(100 + i, 64), index: 0 }, 'withdrawal'));
        trade(launch, 'sell', ts + 1000, [1000, 700, 400][i], [3000, 2100, 1200][i]);
        for (let j = 0; j < buyers.length; j++)
            trade(buyers[j], 'buy', ts + 60000 + j * 20000, [300, 400, 600][i], [900, 1200, 1800][i]);
    }
    for (let minute = 0; minute <= 240; minute++) {
        const ts = start + minute * 60000;
        let price = minute < 60 ? 3 + minute / 15 : minute < 180 ? 7 - (minute - 60) / 30 : 3 + (minute % 5) * .002;
        if (minute >= 225)
            price = 3 + (minute - 225) * .005;
        s.market.push(fact({ ts, priceUsd: price, liquidityUsd: 50000 }, 'market'));
    }
    s.holders = [fact({ at: start, count: 100, basis: 'provider_report', source: 'SYNTHETIC' }, 'account'), fact({ at: NOW, count: 110, basis: 'provider_report', source: 'SYNTHETIC' }, 'account')];
    rebalance(s);
    return s;
}
export function rebalance(s) { const first = s.checkpoints[0], positions = new Map(first.balances.map(b => [b.account, BigInt(b.raw)])); for (const t of s.trades)
    positions.set(t.account, positions.get(t.account) + (t.side === 'buy' ? 1n : -1n) * BigInt(t.baseRaw)); for (const t of s.transfers) {
    if (positions.has(t.from))
        positions.set(t.from, positions.get(t.from) - BigInt(t.raw));
    if (positions.has(t.to))
        positions.set(t.to, positions.get(t.to) + BigInt(t.raw));
} s.checkpoints = s.checkpoints.filter(p => p.at !== s.asOf); s.checkpoints.push({ at: s.asOf, complete: true, balances: [...positions].map(([account, n]) => ({ account, raw: n.toString(), sellableRaw: n.toString() })), knownAt: s.asOf, evidenceIds: ['account'] }); return s; }
export function woflSynthetic() { return fixture({ mint: WOFL }); }
