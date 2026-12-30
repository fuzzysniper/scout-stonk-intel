// ALL trading activity, fees, accounts, prices and relationships here are SYNTHETIC.
import { key } from '../second-wave/fixtures.mjs';
import { INPUT, STONK, WSOL, NATIVE, PROGRAM } from './policy.mjs';
export { key };
export const START = 1798657200000;
export const baseMint = i => key(1000 + i), pool = i => key(2000 + i), account = i => key(3000 + i);
const atomPrice = n => String(BigInt(n) * 1000000000000n);
export function receipt(s, id, kind, at, receivedAt = at) {
    s.evidence.push({ id, wallet: s.wallet, kind, source: 'SYNTHETIC ONLY', sha256: 'a'.repeat(64), receivedAt, sourceAt: at, synthetic: s.synthetic });
    return [id];
}
export function addTx(s, actions, { at = START + 10000, success = true, feeLamports = '1000000', quotePrice = 2, knownAt = at + 1000 } = {}) {
    const n = s.transactions.length + 1, evidenceIds = receipt(s, 'tx_' + n, 'transaction', at, knownAt);
    const feeFxId = 'fee_' + n;
    s.fx.push({ id: feeFxId, asset: NATIVE, at, knownAt, usdAtomsPerUnit: atomPrice(100), evidenceIds: receipt(s, feeFxId, 'price', at, knownAt) });
    for (const [i, a] of actions.entries())
        if (a.kind === 'swap') {
            a.fxId = 'q_' + n + '_' + i;
            s.fx.push({ id: a.fxId, asset: a.quoteMint, at, knownAt, usdAtomsPerUnit: atomPrice(a.quoteMint === WSOL ? 100 : quotePrice), evidenceIds: receipt(s, a.fxId, 'price', at, knownAt) });
        }
    const tx = { signature: key(n, 64), slot: Math.floor(at / 1000), transactionIndex: 0, ts: at, knownAt, finality: 'finalized', success, feePayer: s.wallet, feeLamports, extraOwnerFeeLamports: '0', ownerCostsComplete: true, rentDepositedLamports: '0', rentRefundedLamports: '0', feeFxId, evidenceIds, actions };
    s.transactions.push(tx);
    return tx;
}
export function swap(i, side, baseRaw = '100000000', quoteRaw = '10000000000', quoteMint = STONK, index = 0) {
    return { kind: 'swap', index, consumedIndices: [index, index + 1], normalization: 'net_wallet_swap', quoteIncludesProtocolFees: true, mint: baseMint(i), quoteMint, account: account(i), pool: pool(i), side, baseRaw, quoteRaw };
}
export function history({ wallet = key(100), outcomes = [2, .5, 1.2], synthetic = true } = {}) {
    const asOf = START + (outcomes.length + 1) * 600000;
    const s = { version: INPUT, adapter: { name: 'A_CONTRACT_PENDING', commit: null }, wallet, start: START, asOf, synthetic, assets: [], accounts: [], transactions: [], ending: [], fx: [], evidence: [], marks: [], tokenHistory: [] };
    const accountIds = receipt(s, 'accounts', 'account', START), coverIds = receipt(s, 'coverage', 'coverage', asOf), relationIds = receipt(s, 'relationship', 'relationship', START);
    s.coverage = { from: START, to: asOf, signaturesComplete: true, transactionsComplete: true, closedAccountsComplete: true, accountsComplete: true, openingInventoryVerified: true, paginationExhausted: true, gaps: [], knownAt: asOf, evidenceIds: coverIds };
    s.relationship = { role: 'candidate', funding: 'distinct_observed', links: [], at: START, knownAt: START, evidenceIds: relationIds };
    s.assets.push(...[STONK, WSOL].map(mint => ({ mint, role: 'quote', decimals: 9, program: PROGRAM, extensionsVerified: true, at: START, knownAt: START, evidenceIds: accountIds })));
    for (const [i, outcome] of outcomes.entries()) {
        s.assets.push({ mint: baseMint(i), role: 'position', decimals: 6, program: PROGRAM, extensionsVerified: true, at: START, knownAt: START, evidenceIds: accountIds });
        s.accounts.push({ address: account(i), mint: baseMint(i), owner: wallet, openingRaw: '0', initialActive: true, knownAt: START, evidenceIds: accountIds });
        const entry = START + (i + 1) * 600000, exit = entry + 300000;
        addTx(s, [swap(i, 'buy')], { at: entry });
        if (outcome !== null)
            addTx(s, [swap(i, 'sell', '100000000', String(Math.round(outcome * 1e10)))], { at: exit });
        const launch = { at: START - 3600000, knownAt: START, evidenceIds: receipt(s, 'launch_' + i, 'history', START - 3600000, START) };
        const prices = [entry - 1000, entry + 120000].map((at, j) => ({ at, knownAt: at, pool: pool(i), quoteMint: STONK, usdAtomsPerUnit: j === 0 ? '400000000000' : '500000000000', evidenceIds: receipt(s, 'price_' + i + '_' + j, 'price', at) }));
        s.tokenHistory.push({ mint: baseMint(i), launch, prices });
    }
    reconcile(s);
    return s;
}
export function reconcile(s) {
    const balances = new Map(s.accounts.map(a => [a.address, BigInt(a.openingRaw)])), active = new Map(s.accounts.map(a => [a.address, a.initialActive]));
    s.transactions.sort((a, b) => a.ts - b.ts || a.slot - b.slot || a.transactionIndex - b.transactionIndex);
    for (const t of s.transactions)
        if (t.success)
            for (const a of t.actions) {
                if (a.kind === 'swap')
                    balances.set(a.account, balances.get(a.account) + (a.side === 'buy' ? 1n : -1n) * BigInt(a.baseRaw));
                if (a.kind === 'transfer') {
                    if (balances.has(a.from))
                        balances.set(a.from, balances.get(a.from) - BigInt(a.raw));
                    if (balances.has(a.to))
                        balances.set(a.to, balances.get(a.to) + BigInt(a.raw));
                }
                if (a.kind === 'open_account')
                    active.set(a.account, true);
                if (a.kind === 'close_account')
                    active.set(a.account, false);
            }
    const id = 'ending';
    s.evidence = s.evidence.filter(e => e.id !== id);
    receipt(s, id, 'account', s.asOf);
    s.ending = [...balances].map(([account, n]) => ({ account, raw: n.toString(), exists: active.get(account), knownAt: s.asOf, evidenceIds: [id] }));
    return s;
}
