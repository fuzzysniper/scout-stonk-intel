import { modelHistory, positionView } from './reconstruct.mjs';
import { plain, isMint, clock } from './input.mjs';
import { POLICY as P, PROGRAM_2022 } from './policy.mjs';
import { raw, need, mean } from './math.mjs';
const total = a => a.reduce((n, x) => n + x, 0n);
function inventoryAt(m, mint, at) {
    let n = total([...m.c.accounts.values()].filter(a => a.mint === mint).map(a => raw(a.openingRaw)));
    for (const e of m.flows.filter(e => e.mint === mint && e.ts < at)) {
        if (e.kind === 'swap')
            n += (e.side === 'buy' ? 1n : -1n) * raw(e.baseRaw);
        else if (!e.internal)
            n += (m.c.accounts.has(e.to) ? 1n : -1n) * raw(e.raw);
    }
    return n;
}
function walletAtCase(m, c) {
    const start = c.entryAt - P.convergenceWindowMs, end = c.entryAt + P.convergenceWindowMs;
    const flows = m.flows.filter(e => e.mint === c.mint && e.ts >= start && e.ts < end);
    const swaps = flows.filter(e => e.kind === 'swap' && e.pool === c.pool && e.quoteMint === c.quoteMint);
    const buys = swaps.filter(e => e.side === 'buy'), bought = total(buys.map(e => raw(e.baseRaw))), sold = total(swaps.filter(e => e.side === 'sell').map(e => raw(e.baseRaw)));
    const incoming = total(flows.filter(e => e.kind === 'transfer' && !e.internal && m.c.accounts.has(e.to)).map(e => raw(e.raw)));
    const otherPoolBuys = total(flows.filter(e => e.kind === 'swap' && (e.pool !== c.pool || e.quoteMint !== c.quoteMint) && e.side === 'buy').map(e => raw(e.baseRaw)));
    const open = inventoryAt(m, c.mint, start), close = inventoryAt(m, c.mint, end), delta = close - open - incoming - otherPoolBuys;
    const retained = delta < 0n ? 0n : delta > bought ? bought : delta;
    const unitsSupported = [c.mint, c.quoteMint].every(mint => { const a = m.c.assets.get(mint); return a && a.knownAt <= c.decisionAt && (a.program !== PROGRAM_2022 || a.extensionsVerified); });
    const complete = m.c.complete && unitsSupported && m.c.s.start <= start && m.c.s.asOf >= end;
    const rel = m.c.s.relationship, knownDependent = rel.links.some(l => ['shared_funder', 'synchrony'].includes(l.kind));
    const retainedCoverage = (m.c.s.retainedWindows ?? []).some(w => w.complete && w.start <= start && w.end >= end && w.knownAt <= c.decisionAt);
    const pointInTime = retainedCoverage && rel.knownAt <= c.decisionAt && [...m.c.accounts.values()].filter(a => a.mint === c.mint).every(a => a.knownAt <= c.decisionAt) && m.flows.filter(e => e.mint === c.mint && e.ts < end).every(e => e.knownAt <= c.decisionAt);
    const eligible = complete && pointInTime && bought > sold && bought > 0n && retained * BigInt(P.convergenceRetentionDenominator) >= bought * BigInt(P.convergenceRetentionNumerator) && rel.role === 'candidate' && rel.funding === 'distinct_observed' && !knownDependent;
    return { wallet: m.c.s.wallet, complete, pointInTime, boughtRaw: bought.toString(), soldRaw: sold.toString(), netBoughtRaw: (bought - sold).toString(), incomingTransferRaw: incoming.toString(), otherPoolBoughtRaw: otherPoolBuys.toString(), retainedPurchaseLowerBoundRaw: retained.toString(), openingRaw: open.toString(), endingRaw: close.toString(), firstRetainedBuyReceiptAt: buys.length ? Math.min(...buys.map(e => e.knownAt)) : null, eligibleIndependentLookingAccumulator: eligible, role: rel.role, funding: rel.funding, knownDependence: knownDependent, sharedInfrastructureIsOwnershipEvidence: false, receiptIds: [...new Set(m.c.s.transactions.filter(t => t.ts >= start && t.ts < end).flatMap(t => t.evidenceIds))] };
}
const pre = c => c.pre && clock(c.pre.knownAt) && c.pre.knownAt <= c.entryAt && ['ageMs', 'marketCapUsd', 'liquidityUsd'].every(k => Number.isFinite(c.pre[k]) && c.pre[k] > 0) && Number.isFinite(c.pre.drawdown) && c.pre.drawdown >= 0 && c.pre.drawdown <= 1;
const matched = (a, b) => pre(a) && pre(b) && a.selectedAt <= a.entryAt && b.selectedAt <= Math.min(a.entryAt, b.entryAt) && Math.abs(a.entryAt - b.entryAt) <= P.matchClockMs && Math.abs(a.pre.drawdown - b.pre.drawdown) <= P.matchDrawdown && ['ageMs', 'marketCapUsd', 'liquidityUsd'].every(k => Math.max(a.pre[k] / b.pre[k], b.pre[k] / a.pre[k]) <= P.matchRatio);
export function evaluateConvergence(panel) {
    try {
        plain(panel);
        need(new TextEncoder().encode(JSON.stringify(panel)).byteLength <= P.maxBytes * 2, 'PANEL_SIZE');
        need(panel?.version === 'wallet-convergence-b/1' && typeof panel.synthetic === 'boolean' && clock(panel.asOf), 'PANEL');
        need(Array.isArray(panel.cases) && panel.cases.length <= P.maxCases && Array.isArray(panel.histories) && panel.histories.length <= P.maxWallets && panel.histories.reduce((n, s) => n + (s.transactions?.length ?? P.maxPanelTransactions + 1), 0) <= P.maxPanelTransactions, 'PANEL_CAP');
        const models = new Map(), invalidWallets = [];
        for (const s of panel.histories) {
            need(isMint(s.wallet) && !models.has(s.wallet) && !invalidWallets.includes(s.wallet) && s.synthetic === panel.synthetic && s.asOf === panel.asOf, 'PANEL_WALLET');
            try {
                models.set(s.wallet, modelHistory(s));
            }
            catch {
                invalidWallets.push(s.wallet);
            }
        }
        const ids = new Set(), mints = new Set(), controls = new Set();
        for (const c of panel.cases) {
            need(/^[A-Za-z0-9_-]{1,80}$/.test(c.id ?? '') && !ids.has(c.id) && !mints.has(c.mint) && isMint(c.mint) && isMint(c.pool) && isMint(c.quoteMint) && isMint(c.anchorWallet) && clock(c.entryAt) && clock(c.decisionAt) && c.decisionAt >= c.entryAt + P.convergenceWindowMs && c.decisionAt <= c.entryAt + P.convergenceWindowMs + P.priceLagMs && c.decisionAt <= panel.asOf && clock(c.selectedAt) && c.selectedAt <= panel.asOf && c.entryAt <= panel.asOf && ['entry', 'control'].includes(c.role) && ['retained', 'retrospective'].includes(c.selection) && Array.isArray(c.expectedWallets) && c.expectedWallets.length <= P.maxWallets && c.expectedWallets.every(isMint) && new Set(c.expectedWallets).size === c.expectedWallets.length, 'CASE');
            need(c.selection !== 'retained' || c.selectedAt <= c.entryAt, 'FUTURE_SELECTION');
            need(c.role !== 'control' || typeof c.controlFor === 'string' && !controls.has(c.controlFor), 'CONTROL_DUPLICATE');
            if (c.role === 'control')
                controls.add(c.controlFor);
            ids.add(c.id);
            mints.add(c.mint);
        }
        const rows = panel.cases.map(c => {
            const anchor = models.get(c.anchorWallet), p = anchor?.positions.find(p => p.id === c.positionId && p.mint === c.mint && p.openedAt === c.entryAt && p.buys[0]?.pool === c.pool && p.buys[0]?.quoteMint === c.quoteMint);
            const view = p ? positionView(p, anchor.c) : null;
            const outcome = view?.eligibleForQuality ? view.modelledRealizedUsd.approximate > 0 ? 'win' : view.modelledRealizedUsd.approximate < 0 ? 'loss' : 'breakeven' : 'unknown';
            const rows = c.expectedWallets.filter(w => w !== c.anchorWallet && models.has(w)).map(w => walletAtCase(models.get(w), c));
            const absent = c.expectedWallets.filter(w => w !== c.anchorWallet && !models.has(w));
            const independent = rows.filter(r => r.eligibleIndependentLookingAccumulator).map(r => r.wallet).sort();
            const parent = c.role === 'control' ? panel.cases.find(a => a.id === c.controlFor && a.role === 'entry') : null;
            return { id: c.id, mint: c.mint, role: c.role, controlFor: c.role === 'control' ? c.controlFor : null, controlMatched: c.role === 'control' ? Boolean(parent && matched(parent, c) && c.selection === 'retained' && parent.selection === 'retained') : null, selection: c.selection, outcome, closedAt: view?.closedAt ?? null, decisionAt: c.decisionAt, outcomeAfterDecision: view?.closedAt !== null && view?.closedAt > c.decisionAt, windowStart: c.entryAt - P.convergenceWindowMs, windowEnd: c.entryAt + P.convergenceWindowMs, expectedPeers: c.expectedWallets.filter(w => w !== c.anchorWallet).length, absentWallets: absent, completePeerCoverage: absent.length === 0 && rows.every(r => r.complete && r.pointInTime), independentLookingWallets: independent, observations: rows, noCommonOwnershipClaim: true };
        });
        const groups = Object.fromEntries(['win', 'loss', 'breakeven', 'unknown', 'matched_control'].map(k => { const selected = rows.filter(c => k === 'matched_control' ? c.role === 'control' && c.controlMatched : c.role === 'entry' && c.outcome === k); return [k, { cases: selected.length, completePeerCases: selected.filter(c => c.completePeerCoverage).length, meanObservedIndependentOverlap: mean(selected.filter(c => c.completePeerCoverage).map(c => c.independentLookingWallets.length)) }]; }));
        const overlap = [];
        for (let i = 0; i < rows.length; i++)
            for (let j = i + 1; j < rows.length; j++) {
                const a = rows[i], b = rows[j], common = a.independentLookingWallets.filter(w => b.independentLookingWallets.includes(w)), union = new Set([...a.independentLookingWallets, ...b.independentLookingWallets]);
                overlap.push({ a: a.id, b: b.id, sharedWallets: common, observedJaccard: a.completePeerCoverage && b.completePeerCoverage && union.size ? common.length / union.size : null, completeCoverage: a.completePeerCoverage && b.completePeerCoverage });
            }
        return { version: 'wallet-convergence-b/1', observedAt: panel.asOf, synthetic: panel.synthetic, sourceConfidence: panel.synthetic ? 'synthetic_test_only' : 'unverified_adapter', rows, groups, overlap, invalidWallets, unmatchedControls: rows.filter(c => c.role === 'control' && !c.controlMatched).length, missingPeerObservations: rows.reduce((n, c) => n + c.absentWallets.length + c.observations.filter(r => !r.complete || !r.pointInTime).length, 0), finding: 'EXPLORATORY_ASSOCIATION_ONLY', genuineValidatedCases: 0, activate: false, limitations: ['Wallet discovery universe must be retained before outcomes; a supplied panel is not all holders or all buyers.', 'Shared infrastructure and fee distribution are not ownership evidence; distinct observed funding is not proof of separate people.', 'Retrospective selection cannot be promoted into a prospective control or signal.', 'Unknown outcomes and missing peers remain in the denominators. A source contract/authentication remains pending.'] };
    }
    catch (e) {
        return { version: 'wallet-convergence-b/1', state: 'INSUFFICIENT EVIDENCE', reason: /^[A-Z_]+$/.test(e.message) ? e.message : 'INVALID_INPUT', rows: [], activate: false, genuineValidatedCases: 0 };
    }
}
