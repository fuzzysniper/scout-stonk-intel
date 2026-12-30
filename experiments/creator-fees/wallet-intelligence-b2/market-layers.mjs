// Additive interpretation only: never changes #319's output, states or thresholds.
import { evaluateIntelligence } from '../private-preview/lib/wave-intelligence.mjs';
import { validateIntelligence, ledger, uint } from '../private-preview/lib/wave-intelligence-input.mjs';
const total = events => events.reduce((n, e) => n + uint(e.baseRaw), 0n);
const ratio = (a, b) => b > 0n ? Number(a) / Number(b) : null;
export function evaluateMarketLayers(snapshot) {
    const parent = evaluateIntelligence(snapshot);
    try {
        const c = validateIntelligence(snapshot), l = ledger(c), { s } = c;
        const windows = Array.from({ length: 3 }, (_, i) => {
            const start = s.asOf - (3 - i) * 900000, end = start + 900000;
            const events = s.trades.filter(e => e.ts >= start && e.ts < end), sells = events.filter(e => e.side === 'sell'), buys = events.filter(e => e.side === 'buy');
            const complete = c.coverage('trades', start, end), priced = sells.every(e => e.usd !== null), large = sells.filter(e => uint(e.baseRaw) * 100n >= uint(s.supplyRaw));
            return { start, end, complete, soldRaw: complete ? total(sells).toString() : null, boughtRaw: complete ? total(buys).toString() : null, sellerWallets: complete ? new Set(sells.map(e => e.wallet)).size : null, buyerWallets: complete ? new Set(buys.map(e => e.wallet)).size : null, sellUsd: complete && priced ? sells.reduce((n, e) => n + e.usd, 0) : null, largeSellInstructions: complete ? large.length : null, largeSellDefinition: '>=1% of supplied verified total supply per decoded swap', soldSupplyDenominatorRaw: s.supplyRaw };
        });
        const complete = windows.every(w => w.complete), current = windows[2];
        const rawDecline = complete && BigInt(windows[0].soldRaw) > 0n && windows.slice(1).every((w, i) => BigInt(windows[i].soldRaw) > 0n && BigInt(w.soldRaw) * 10n <= BigInt(windows[i].soldRaw) * 8n);
        const breadthDecline = complete && windows[0].sellerWallets > 0 && windows.slice(1).every((w, i) => w.sellerWallets < windows[i].sellerWallets && w.largeSellInstructions <= windows[i].largeSellInstructions);
        const usdDecline = complete && windows[0].sellUsd > 0 && windows.slice(1).every((w, i) => windows[i].sellUsd > 0 && w.sellUsd !== null && w.sellUsd <= windows[i].sellUsd * .8);
        const a = parent.absorptionEvidence;
        const possible = rawDecline && breadthDecline && usdDecline && parent.independentAccumulation?.supported && parent.distributionTrend && !parent.distributionTrend.demandCollapse && a?.priceReturnPct !== null && a?.priceReturnPct >= -3 && a?.liquidityRatio >= .85;
        const opening = l.positions(current.start), ending = l.positions(current.end), exits = [];
        for (const actor of c.actors.values()) {
            const accounts = [...c.accounts.values()].filter(x => x.controller === actor.wallet);
            const balance = positions => positions ? accounts.reduce((n, x) => n + positions.get(x.address), 0n) : null;
            const before = balance(opening), after = balance(ending);
            if (before === null || after === null || actor.cohort === 'other' && before * 100n < uint(s.supplyRaw))
                continue;
            const sells = s.trades.filter(t => t.wallet === actor.wallet && t.side === 'sell' && t.ts >= current.start && t.ts < current.end);
            const transfers = s.transfers.filter(t => t.ts >= current.start && t.ts < current.end && accounts.some(x => x.address === t.from) && !accounts.some(x => x.address === t.to));
            if (!sells.length && !transfers.length)
                continue;
            exits.push({ wallet: actor.wallet, classification: actor.classification, cohort: actor.cohort, openingRaw: before.toString(), endingRaw: after.toString(), retentionRatio: ratio(after, before), confirmedSoldRaw: total(sells).toString(), transferredOutRaw: transfers.reduce((n, t) => n + uint(t.raw), 0n).toString(), state: sells.length && after < before ? 'OBSERVED_SELLING_AND_INVENTORY_REDUCTION' : sells.length ? 'SELLING_WITH_REPLENISHMENT_OR_BUYING' : 'TRANSFER_ONLY_NOT_SALE', evidenceIds: [...new Set([...sells, ...transfers].flatMap(t => t.evidenceIds))] });
        }
        const launch = parent.distributionVelocity['15m'];
        const launchInactive = launch?.state === 'observed' && launch.grossSoldRaw === '0';
        const conflicts = [];
        if (launchInactive && exits.some(e => e.confirmedSoldRaw !== '0' && e.classification !== 'launch_linked'))
            conflicts.push('LAUNCH_DISTRIBUTOR_INACTIVE_WHILE_OTHER_LARGE_HOLDER_SELLS');
        if (rawDecline && parent.distributionTrend?.demandCollapse)
            conflicts.push('SELLING_DECLINE_WITH_DEMAND_COLLAPSE');
        if (parent.independentAccumulation?.supported && exits.some(e => e.confirmedSoldRaw !== '0'))
            conflicts.push('ACCUMULATION_COEXISTS_WITH_LARGE_HOLDER_SELLING');
        if (parent.independentAccumulation?.supported && a?.liquidityRatio !== null && a?.liquidityRatio < .85)
            conflicts.push('ACCUMULATION_WITH_LIQUIDITY_DETERIORATION');
        return { version: 'wave-layers-b/1', observedAt: s.asOf, mint: s.mint, pool: s.pool, quoteMint: s.quoteMint, synthetic: s.synthetic, sourceConfidence: parent.evidenceConfidence.state, parent,
            launchLinkedDistribution: { state: !launch || launch.state !== 'observed' ? 'UNKNOWN' : launchInactive ? 'INACTIVE_IN_COVERED_WINDOW' : 'OBSERVED_SELLING', slowing: parent.distributionTrend?.slowing ?? null, remainingInventory: parent.remainingInventory, exhaustionProven: false },
            overallMarketSellers: { state: !complete ? 'UNKNOWN' : possible ? 'POSSIBLE_SELL_PRESSURE_EXHAUSTION' : rawDecline ? 'SELL_VOLUME_DECLINING' : BigInt(current.soldRaw) > 0n ? 'ACTIVE_MARKET_SELLING' : 'NO_SELLS_IN_COVERED_WINDOW', scope: 'all observed sellers in the selected exact pool, not all venues', windows, rawDecline, breadthDecline, usdDecline, fullMarketInventoryKnown: false, exhaustionProven: false },
            independentAccumulation: parent.independentAccumulation, largeHolderExits: exits, mixedEvidence: conflicts.length > 0, conflicts, interpretation: 'orthogonal descriptive evidence, never inactivity = exhausted supply', genuineValidatedCases: 0, activate: false };
    }
    catch {
        return { version: 'wave-layers-b/1', parent, state: 'INSUFFICIENT EVIDENCE', launchLinkedDistribution: null, overallMarketSellers: null, independentAccumulation: null, largeHolderExits: [], mixedEvidence: false, conflicts: [], genuineValidatedCases: 0, activate: false };
    }
}
