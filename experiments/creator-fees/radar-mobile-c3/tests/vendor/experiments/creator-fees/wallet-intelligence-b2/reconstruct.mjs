import { validateHistory } from './input.mjs';
import { VERSION, POLICY as P, NATIVE, PROGRAM_2022, STONK, WSOL } from './policy.mjs';
import { need, raw, r, add, sub, times, sum, number, usd, finite } from './math.mjs';
export function modelHistory(input) {
    const c = validateHistory(input), { s } = c;
    const balances = new Map([...c.accounts.values()].map(a => [a.address, raw(a.openingRaw)]));
    const active = new Map([...c.accounts.values()].map(a => [a.address, a.initialActive]));
    const positions = [], current = new Map(), flows = [];
    let feeTotal = 0n, networkFeeTotal = 0n, rentDeposited = 0n, rentRefunded = 0n, unallocatedFeeRaw = 0n, unallocatedFeeUsd = r(), failedTransactions = 0, closedSequence = 0;
    const start = (mint, t, reason = null) => {
        const p = { id: s.wallet + ':' + mint + ':' + t.signature + ':' + t.index, mint, openedAt: t.ts, firstKnownAt: t.knownAt, closedAt: null, boughtRaw: 0n, soldRaw: 0n, inventoryRaw: 0n, lots: [], boughtUsd: r(), saleBasisUsd: r(), netProceedsUsd: r(), allocatedFeesUsd: r(), realizedUsd: r(), reasons: new Set(reason ? [reason] : []), quoteFlows: new Map(), buys: [], sells: [], pools: new Set(), evidenceIds: new Set(), transferredInRaw: 0n, transferredOutRaw: 0n };
        if (!c.complete)
            p.reasons.add('INCOMPLETE_HISTORY');
        if (c.assets.get(mint).program === PROGRAM_2022 && !c.assets.get(mint).extensionsVerified)
            p.reasons.add('TOKEN_2022_EXTENSIONS_UNVERIFIED');
        positions.push(p);
        current.set(mint, p);
        return p;
    };
    const accountDelta = (account, delta) => { need(active.get(account) === true, 'ACCOUNT_NOT_OPEN'); const n = balances.get(account) + delta; need(n >= 0n && n <= 18446744073709551615n, 'BALANCE_RECONCILIATION'); balances.set(account, n); };
    const take = (p, quantity) => {
        need(p && p.inventoryRaw >= quantity, 'UNMATCHED_EXIT');
        let remaining = quantity, cost = r();
        while (remaining > 0n) {
            const lot = p.lots[0];
            need(lot && lot.raw > 0n, 'LOT_RECONCILIATION');
            const q = remaining < lot.raw ? remaining : lot.raw, basis = times(lot.cost, q, lot.raw);
            cost = add(cost, basis);
            lot.cost = sub(lot.cost, basis);
            lot.raw -= q;
            remaining -= q;
            if (lot.raw === 0n)
                p.lots.shift();
        }
        p.inventoryRaw -= quantity;
        return cost;
    };
    const finish = (p, at) => { if (p.inventoryRaw === 0n) {
        p.closedAt = at;
        p.closedSequence = closedSequence++;
        current.delete(p.mint);
    } };
    for (const a of c.accounts.values())
        if (raw(a.openingRaw) > 0n) {
            const p = current.get(a.mint) ?? start(a.mint, { signature: 'opening', index: 0, ts: s.start, knownAt: a.knownAt }, 'OPENING_COST_UNKNOWN');
            p.inventoryRaw += raw(a.openingRaw);
            p.lots.push({ raw: raw(a.openingRaw), cost: null });
        }
    for (const t of s.transactions) {
        const fee = (t.feePayer === s.wallet ? raw(t.feeLamports) : 0n) + raw(t.extraOwnerFeeLamports), feeUsd = t.ownerCostsComplete ? fee === 0n ? r() : c.convert(fee, NATIVE, t.ts, t.feeFxId) : null;
        networkFeeTotal += raw(t.feeLamports);
        rentDeposited = rentDeposited === null || t.rentDepositedLamports === null ? null : rentDeposited + raw(t.rentDepositedLamports);
        rentRefunded = rentRefunded === null || t.rentRefundedLamports === null ? null : rentRefunded + raw(t.rentRefundedLamports);
        feeTotal += fee;
        const swaps = t.success ? t.actions.filter(a => a.kind === 'swap') : [];
        if (!swaps.length) {
            unallocatedFeeRaw += fee;
            unallocatedFeeUsd = add(unallocatedFeeUsd, feeUsd);
        }
        if (!t.success) {
            failedTransactions++;
            continue;
        }
        const perSwapFee = swaps.length ? times(feeUsd, 1n, BigInt(swaps.length)) : r();
        for (const a of t.actions) {
            if (a.kind === 'open_account') {
                need(!active.get(a.account) && balances.get(a.account) === 0n, 'OPEN_ACCOUNT_STATE');
                active.set(a.account, true);
                continue;
            }
            if (a.kind === 'close_account') {
                need(active.get(a.account) && balances.get(a.account) === 0n, 'CLOSE_ACCOUNT_STATE');
                active.set(a.account, false);
                continue;
            }
            if (a.kind === 'transfer') {
                const q = raw(a.raw), from = c.accounts.has(a.from), to = c.accounts.has(a.to);
                if (from)
                    accountDelta(a.from, -q);
                if (to)
                    accountDelta(a.to, q);
                if (from && to) {
                    flows.push({ ...a, ts: t.ts, knownAt: t.knownAt, internal: true });
                    continue;
                }
                const p = current.get(a.mint) ?? start(a.mint, { ...t, index: a.index }, 'TRANSFER_COST_UNKNOWN');
                p.reasons.add('EXTERNAL_TRANSFER');
                if (to) {
                    p.inventoryRaw += q;
                    p.transferredInRaw += q;
                    p.lots.push({ raw: q, cost: null });
                }
                if (from) {
                    take(p, q);
                    p.transferredOutRaw += q;
                }
                for (const id of t.evidenceIds)
                    p.evidenceIds.add(id);
                flows.push({ ...a, ts: t.ts, knownAt: t.knownAt, internal: false });
                finish(p, t.ts);
                continue;
            }
            const q = raw(a.baseRaw), quote = raw(a.quoteRaw);
            accountDelta(a.account, a.side === 'buy' ? q : -q);
            const p = current.get(a.mint) ?? start(a.mint, { ...t, index: a.index }, a.side === 'sell' ? 'UNMATCHED_OPENING' : null);
            if (!t.ownerCostsComplete)
                p.reasons.add('INCOMPLETE_TRANSACTION_COSTS');
            const cash = c.convert(quote, a.quoteMint, t.ts, a.fxId), netCash = a.side === 'buy' ? add(cash, perSwapFee) : sub(cash, perSwapFee);
            if (cash === null)
                p.reasons.add('MISSING_QUOTE_USD');
            if (perSwapFee === null)
                p.reasons.add('MISSING_FEE_USD');
            if (c.assets.get(a.quoteMint).program === PROGRAM_2022 && !c.assets.get(a.quoteMint).extensionsVerified)
                p.reasons.add('QUOTE_EXTENSIONS_UNVERIFIED');
            const unit = p.quoteFlows.get(a.quoteMint) ?? { spentRaw: 0n, receivedRaw: 0n };
            unit[a.side === 'buy' ? 'spentRaw' : 'receivedRaw'] += quote;
            p.quoteFlows.set(a.quoteMint, unit);
            p.pools.add(a.pool);
            p.allocatedFeesUsd = add(p.allocatedFeesUsd, perSwapFee);
            for (const id of t.evidenceIds)
                p.evidenceIds.add(id);
            const event = { signature: t.signature, index: a.index, at: t.ts, knownAt: t.knownAt, raw: q.toString(), pool: a.pool, quoteMint: a.quoteMint, cash, fee: perSwapFee };
            if (a.side === 'buy') {
                p.inventoryRaw += q;
                p.boughtRaw += q;
                p.boughtUsd = add(p.boughtUsd, netCash);
                p.lots.push({ raw: q, cost: netCash });
                p.buys.push(event);
            }
            else {
                const basis = take(p, q);
                p.soldRaw += q;
                p.saleBasisUsd = add(p.saleBasisUsd, basis);
                p.netProceedsUsd = add(p.netProceedsUsd, netCash);
                p.realizedUsd = add(p.realizedUsd, sub(netCash, basis));
                p.sells.push(event);
            }
            flows.push({ ...a, ts: t.ts, knownAt: t.knownAt, signature: t.signature });
            finish(p, t.ts);
        }
    }
    for (const a of s.ending)
        need(balances.get(a.account) === raw(a.raw) && active.get(a.account) === a.exists, 'ENDING_RECONCILIATION');
    return { c, positions, flows, balances, failedTransactions, feeTotal, networkFeeTotal, rentDeposited, rentRefunded, unallocatedFeeRaw, unallocatedFeeUsd };
}
function timing(p, c) {
    const h = c.s.tokenHistory.find(h => h.mint === p.mint), entry = p.buys[0];
    if (!entry)
        return { entryAfterLaunchMs: null, entryVsPriorObservedPeakPct: null, firstRetainedAccumulationAt: null, expansion: [], scope: 'no verified purchase' };
    const entryPrice = entry.cash === null ? null : times(entry.cash, 10n ** BigInt(c.assets.get(p.mint).decimals), raw(entry.raw));
    const compatible = (h?.prices ?? []).filter(q => q.pool === entry.pool && q.quoteMint === entry.quoteMint);
    const before = compatible.filter(q => q.at <= entry.at && q.knownAt <= entry.knownAt);
    const peak = before.reduce((n, q) => BigInt(q.usdAtomsPerUnit) > n ? BigInt(q.usdAtomsPerUnit) : n, 0n);
    return {
        entryAfterLaunchMs: h?.launch && h.launch.at <= entry.at && h.launch.knownAt <= entry.knownAt ? entry.at - h.launch.at : null,
        entryVsPriorObservedPeakPct: peak > 0n && entryPrice ? finite(100 * (number(entryPrice) / Number(peak) - 1)) : null,
        firstRetainedAccumulationAt: entry.knownAt,
        expansion: [50, 100].map(threshold => {
            const point = entryPrice && compatible.find(q => q.at > entry.at && BigInt(q.usdAtomsPerUnit) * entryPrice[1] * 100n >= entryPrice[0] * BigInt(100 + threshold));
            return { thresholdPct: threshold, firstObservedAt: point?.at ?? null, knownAt: point?.knownAt ?? null, receiptPredatesExpansion: point ? entry.knownAt <= point.at : null, observedLeadMs: point && entry.knownAt <= point.at ? point.at - entry.knownAt : null };
        }), scope: 'selected entry pool; sampled price observations, not future ATH or continuous highs',
    };
}
export function positionView(p, c) {
    const priced = p.realizedUsd !== null && p.boughtUsd !== null && p.boughtUsd[0] > 0n;
    const eligible = p.closedAt !== null && p.reasons.size === 0 && priced;
    const mark = c.s.marks.find(m => m.mint === p.mint && p.pools.has(m.pool) && p.quoteFlows.has(m.quoteMint) && c.s.asOf - m.at <= P.priceLagMs);
    const cost = sum(p.lots.map(l => l.cost)), marked = mark ? r(p.inventoryRaw * BigInt(mark.usdAtomsPerUnit), 10n ** BigInt(c.assets.get(p.mint).decimals)) : null;
    return { id: p.id, mint: p.mint, baseDecimals: c.assets.get(p.mint).decimals, pools: [...p.pools], openedAt: p.openedAt, closedAt: p.closedAt, closedSequence: p.closedSequence ?? null, state: p.closedAt === null ? 'open' : eligible ? 'closed_modelled' : 'closed_incomplete', eligibleForQuality: eligible, reasons: [...p.reasons], boughtRaw: p.boughtRaw.toString(), soldRaw: p.soldRaw.toString(), remainingRaw: p.inventoryRaw.toString(), transferredInRaw: p.transferredInRaw.toString(), transferredOutRaw: p.transferredOutRaw.toString(), entries: p.buys.length, exits: p.sells.length, holdingMs: p.closedAt === null ? null : p.closedAt - p.openedAt,
        quoteFlows: [...p.quoteFlows].map(([mint, q]) => ({ mint, decimals: c.assets.get(mint).decimals, symbol: mint === STONK ? 'STONK' : mint === WSOL ? 'WSOL' : null, unit: 'exact_spl_quote_token_not_native_SOL', spentRaw: q.spentRaw.toString(), receivedRaw: q.receivedRaw.toString(), netQuoteRawBeforeNativeFees: (q.receivedRaw - q.spentRaw).toString() })),
        boughtUsd: usd(p.boughtUsd), modelledRealizedUsd: usd(p.realizedUsd), realizedBasisUsd: usd(p.saleBasisUsd), feesUsd: usd(p.allocatedFeesUsd), eligibleClosedReturnPct: eligible ? finite(100 * number(p.realizedUsd) / number(p.boughtUsd)) : null,
        unrealized: p.inventoryRaw > 0n ? { state: marked && cost ? 'spot_estimate_not_exit' : 'unavailable', remainingCostUsd: usd(cost), markedUsd: usd(marked), estimatedPnlUsd: usd(sub(marked, cost)), sourceAt: mark?.at ?? null, excludesFutureExitCosts: true } : null,
        timing: timing(p, c), evidenceIds: [...p.evidenceIds], synthetic: c.s.synthetic, sourceVerified: false,
    };
}
export function reconstructWallet(input) {
    try {
        const m = modelHistory(input), { c } = m;
        return { version: VERSION, wallet: c.s.wallet, observedAt: c.s.asOf, start: c.s.start, synthetic: c.s.synthetic, state: c.complete ? 'modelled_supplied_history' : 'incomplete_history', sourceConfidence: c.s.synthetic ? 'synthetic_test_only' : 'unverified_adapter', positions: m.positions.map(p => positionView(p, c)), coverage: { from: c.s.coverage.from, to: c.s.coverage.to, signaturesComplete: c.s.coverage.signaturesComplete, transactionsComplete: c.s.coverage.transactionsComplete, closedAccountsComplete: c.s.coverage.closedAccountsComplete, accountsComplete: c.s.coverage.accountsComplete, openingInventoryVerified: c.s.coverage.openingInventoryVerified, paginationExhausted: c.s.coverage.paginationExhausted, gaps: [...c.s.coverage.gaps], knownAt: c.s.coverage.knownAt, evidenceIds: [...c.s.coverage.evidenceIds], inputTransactions: c.s.transactions.length, listedSignatureCount: c.s.coverage.listedSignatureCount ?? null, knownMissingTransactions: c.s.coverage.listedSignatureCount === undefined || c.s.coverage.listedSignatureCount === null ? null : c.s.coverage.listedSignatureCount - c.s.transactions.length, lifetimeHistoryTotal: null, successfulTransactions: c.s.transactions.length - m.failedTransactions, failedTransactions: m.failedTransactions, closedAccountsObserved: c.s.transactions.flatMap(t => t.actions).filter(a => a.kind === 'close_account').length, complete: c.complete }, fees: { unit: NATIVE, decimals: 9, allTransactionFeeRaw: m.feeTotal.toString(), observedNetworkFeeRaw: m.networkFeeTotal.toString(), unallocatedFeeRaw: m.unallocatedFeeRaw.toString(), unallocatedFeesUsd: usd(m.unallocatedFeeUsd), allocation: P.feeAllocation, rentRefundsAreNotProfit: true, rentDepositedRaw: m.rentDeposited?.toString() ?? null, rentRefundedRaw: m.rentRefunded?.toString() ?? null }, activate: false, genuineValidatedPositions: 0, limitations: ['Normalized economic swaps must come from A; transfers and intermediate route legs are not purchases.', 'FIFO flat-to-flat token episodes, not a full wallet NAV or tax report.', 'Native SOL fees remain separate from exact quote-asset cash flows; USD requires contemporaneous conversion evidence.', 'Source hashes are references, not provider signatures or proof of source authenticity.'] };
    }
    catch (e) {
        return { version: VERSION, state: 'INSUFFICIENT EVIDENCE', reason: /^[A-Z_]+$/.test(e.message) ? e.message : 'INVALID_INPUT', positions: [], activate: false, genuineValidatedPositions: 0 };
    }
}
