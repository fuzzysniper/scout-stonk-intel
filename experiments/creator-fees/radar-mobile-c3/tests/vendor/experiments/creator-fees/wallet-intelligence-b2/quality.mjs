import { reconstructWallet } from './reconstruct.mjs';
import { POLICY as P } from './policy.mjs';
import { r, sum, sub, usd, finite, median, mean } from './math.mjs';
const exact = x => x === null ? null : r(BigInt(x.numeratorAtoms), BigInt(x.denominator));
function summary(rows) {
    const valued = rows.filter(p => p.eligibleForQuality && p.modelledRealizedUsd !== null && p.eligibleClosedReturnPct !== null);
    const pnls = valued.map(p => p.modelledRealizedUsd.approximate), gains = pnls.filter(x => x > 0), losses = pnls.filter(x => x < 0);
    const winners = [...valued].filter(p => p.modelledRealizedUsd.approximate > 0).sort((a, b) => b.modelledRealizedUsd.approximate - a.modelledRealizedUsd.approximate || a.id.localeCompare(b.id));
    const positive = gains.reduce((a, b) => a + b, 0), negative = -losses.reduce((a, b) => a + b, 0);
    let cumulative = 0, peak = 0, maxDrawdown = 0;
    for (const p of rows) {
        if (!p.eligibleForQuality)
            continue;
        cumulative += p.modelledRealizedUsd.approximate;
        peak = Math.max(peak, cumulative);
        maxDrawdown = Math.max(maxDrawdown, peak - cumulative);
    }
    const totalBasis = valued.reduce((n, p) => n + p.boughtUsd.approximate, 0);
    return { selectedClosedTrades: rows.length, valuedClosedTrades: valued.length, unknownClosedTrades: rows.length - valued.length,
        wins: gains.length, losses: losses.length, breakeven: pnls.filter(x => x === 0).length,
        winRateObserved: valued.length ? gains.length / valued.length : null,
        winRateAllSelectedBounds: rows.length ? [gains.length / rows.length, (gains.length + rows.length - valued.length) / rows.length] : null,
        medianNetReturnPct: median(valued.map(p => p.eligibleClosedReturnPct)), equalPositionMeanNetReturnPct: mean(valued.map(p => p.eligibleClosedReturnPct)),
        capitalWeightedNetReturnPct: totalBasis > 0 ? finite(100 * pnls.reduce((a, b) => a + b, 0) / totalBasis) : null,
        sumModelledNetUsd: valued.length ? usd(sum(valued.map(p => exact(p.modelledRealizedUsd)))) : null,
        profitFactor: negative > 0 ? finite(positive / negative) : null,
        profitFactorStatus: !valued.length ? 'no_valued_trades' : negative === 0 ? 'no_observed_losses_ratio_undefined' : 'observed',
        realizedClosedPnlDrawdownUsd: valued.length === rows.length && rows.length ? finite(maxDrawdown) : null,
        drawdownBasis: 'chronological closed-trade PnL curve, not wallet NAV; excludes unallocated transaction fees and open exposure',
        medianHoldingMs: median(valued.map(p => p.holdingMs)),
        profitConcentration: { denominator: 'sum_positive_modelled_closed_PnL_USD', positiveUsd: finite(positive), largestWinnerShare: positive > 0 ? winners[0].modelledRealizedUsd.approximate / positive : null, topThreeShare: positive > 0 ? winners.slice(0, 3).reduce((n, p) => n + p.modelledRealizedUsd.approximate, 0) / positive : null },
        excludedLargestWinners: Object.fromEntries(P.removeTopWinners.map(n => { const removed = new Set(winners.slice(0, n).map(p => p.id)), kept = valued.filter(p => !removed.has(p.id)); return [n, { removed: [...removed], remainingValued: kept.length, remainingUnknown: rows.length - valued.length, meanNetReturnPct: mean(kept.map(p => p.eligibleClosedReturnPct)), sumNetUsd: kept.length ? usd(sum(kept.map(p => exact(p.modelledRealizedUsd)))) : null }]; })),
        observedSizeBuckets: Object.fromEntries(['up_to_100', 'over_100_to_500', 'over_500'].map((label, i) => { const selected = valued.filter(p => i === 0 ? p.boughtUsd.approximate <= 100 : i === 1 ? p.boughtUsd.approximate > 100 && p.boughtUsd.approximate <= 500 : p.boughtUsd.approximate > 500); return [label, { positions: selected.length, meanNetReturnPct: mean(selected.map(p => p.eligibleClosedReturnPct)), medianNetReturnPct: median(selected.map(p => p.eligibleClosedReturnPct)) }]; })),
        sizeSensitivityBasis: 'actual summed entry cost including allocated fees, not scalable hypothetical fills',
    };
}
export function evaluateWallet(input) {
    const report = reconstructWallet(input);
    if (report.state === 'INSUFFICIENT EVIDENCE')
        return { ...report, quality: null };
    const closed = report.positions.filter(p => p.closedAt !== null && p.entries > 0).sort((a, b) => a.closedSequence - b.closedSequence);
    const windows = Object.fromEntries(P.windows.map(n => { const selected = closed.slice(-n); return [n, { requested: n, availableClosedTrades: closed.length, windowComplete: closed.length >= n && report.coverage.complete, selectedIds: selected.map(p => p.id), ...summary(selected) }]; }));
    const completeRealized = report.coverage.complete && report.positions.every(p => p.reasons.length === 0 && p.modelledRealizedUsd !== null);
    return { ...report, quality: {
            version: 'wallet-quality-b/1', state: 'DESCRIPTIVE_ONLY', windows,
            denominators: { tokenEpisodes: report.positions.length, closedTradeEpisodes: closed.length, closedWithoutObservedPurchase: report.positions.filter(p => p.closedAt !== null && p.entries === 0).length, openEpisodes: report.positions.filter(p => p.closedAt === null).length, incompleteEpisodes: report.positions.filter(p => p.reasons.length).length, failedTransactions: report.coverage.failedTransactions },
            aggregateModelledRealizedLessUnallocatedFeesUsd: completeRealized ? usd(sub(sum(report.positions.map(p => exact(p.modelledRealizedUsd))), exact(report.fees.unallocatedFeesUsd))) : null,
            aggregateIncludesPartialRealizations: true, unrealizedIsSeparate: true,
            confidence: report.sourceConfidence, predictiveEdge: 'NOT_ESTABLISHED', genuineValidatedPositions: 0,
        } };
}
