import { evaluateWallet } from '../wallet-intelligence-b2/quality.mjs';
import { POLICY as P, RESEARCH_WALLETS } from './policy.mjs';
export function historicalEvidence(histories, accumulated, asOf) {
  const expected = [...new Set([...RESEARCH_WALLETS, ...accumulated])].sort();
  const reports = expected.map(wallet => {
    const h = histories.find(h => h.wallet === wallet);
    if (!h) return { wallet, state: 'HISTORY_MISSING', closedPositions: null, openPositions: null, completedPositionsAreNotFills: true, repeatability: 'NOT_ESTABLISHED', report: null, blocks: [] };
    if (h.asOf !== asOf) return { wallet, state: 'CUTOFF_MISMATCH', closedPositions: null, openPositions: null, repeatability: 'NOT_ESTABLISHED', report: null, blocks: [] };
    const r = evaluateWallet(h);
    if (r.state === 'INSUFFICIENT EVIDENCE') return { wallet, state: 'HISTORY_INVALID', reason: r.reason, closedPositions: null, openPositions: null, repeatability: 'NOT_ESTABLISHED', report: null, blocks: [] };
    const closed = r.positions.filter(p => p.closedAt !== null && p.entries > 0).sort((a, b) => a.closedSequence - b.closedSequence);
    const selected = closed.slice(-P.historicalBlocks * P.positionsPerBlock);
    const blocks = Array.from({ length: P.historicalBlocks }, (_, i) => {
      const rows = selected.slice(i * P.positionsPerBlock, (i + 1) * P.positionsPerBlock), priced = rows.filter(p => p.eligibleForQuality && p.modelledRealizedUsd?.approximate !== null);
      const complete = rows.length === P.positionsPerBlock && priced.length === rows.length && r.coverage.complete;
      const profits = priced.map(p => p.modelledRealizedUsd.approximate), total = profits.reduce((n, x) => n + x, 0), top3 = [...profits].filter(x => x > 0).sort((a, b) => b - a).slice(0, 3).reduce((n, x) => n + x, 0);
      return { selectedPositions: rows.length, valuedPositions: priced.length, unknownPositions: rows.length - priced.length, uniqueMints: new Set(rows.map(p => p.mint)).size, firstEntryAt: rows.length ? Math.min(...rows.map(p => p.openedAt)) : null, lastCloseAt: rows.at(-1)?.closedAt ?? null, complete, netUsd: complete ? total : null, netWithoutLargestThreeUsd: complete ? total - top3 : null };
    });
    const adequate = blocks.every(b => b.complete && b.uniqueMints >= P.minBlockMints), overlap = blocks.slice(1).some((b, i) => b.firstEntryAt !== null && blocks[i].lastCloseAt !== null && b.firstEntryAt <= blocks[i].lastCloseAt);
    const unallocatedCosts = r.fees.unallocatedFeeRaw !== '0' || r.fees.unallocatedFeesUsd === null;
    const consistent = adequate && !unallocatedCosts && !overlap && blocks.every(b => b.netUsd > 0 && b.netWithoutLargestThreeUsd > 0);
    const sources = h.evidence.map(e => e.sourceAt).filter(x => x !== null);
    const sourceClocks = { latestReceiptAt: h.evidence.length ? Math.max(...h.evidence.map(e => e.receivedAt)) : null, oldestSourceAt: sources.length ? Math.min(...sources) : null, latestSourceAt: sources.length ? Math.max(...sources) : null, unknownSourceClocks: h.evidence.length - sources.length };
    return { wallet, state: !adequate ? 'INSUFFICIENT_CLOSED_HISTORY' : unallocatedCosts ? 'UNALLOCATED_COSTS_PREVENT_BLOCK_COMPARISON' : overlap ? 'OVERLAPPING_EVALUATION_BLOCKS' : consistent ? 'DESCRIPTIVE_CONSISTENCY_ONLY' : 'CONSISTENCY_NOT_DEMONSTRATED', closedPositions: closed.length, openPositions: r.quality.denominators.openEpisodes, incompletePositions: r.quality.denominators.incompleteEpisodes, failedTransactions: r.quality.denominators.failedTransactions, unallocatedFeeRaw: r.fees.unallocatedFeeRaw, unallocatedFeesUsd: r.fees.unallocatedFeesUsd, aggregateRealizedIncludingPartialsLessUnallocatedFeesUsd: r.quality.aggregateModelledRealizedLessUnallocatedFeesUsd, completedPositionsAreNotFills: true, repeatability: 'NOT_ESTABLISHED', blocks, windows: r.quality.windows, observedAt: r.observedAt, sourceClocks, sourceConfidence: r.sourceConfidence, evidenceIds: [...new Set(r.positions.flatMap(p => p.evidenceIds))], report: null };
  });
  return { expectedWallets: expected, reports, missingHistories: reports.filter(r => ['HISTORY_MISSING', 'HISTORY_INVALID', 'CUTOFF_MISMATCH'].includes(r.state)).length, suppliedHistories: reports.filter(r => !['HISTORY_MISSING', 'HISTORY_INVALID', 'CUTOFF_MISMATCH'].includes(r.state)).length, repeatability: 'NOT_ESTABLISHED', genuineValidatedPositions: 0, limitation: 'Non-overlapping closed-position blocks are descriptive, not independent market regimes, matched-benchmark alpha or prospective replication. Costs and unknown/open positions remain separate.' };
}
