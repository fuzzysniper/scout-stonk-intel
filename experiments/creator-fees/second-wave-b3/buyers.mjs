import { uint, ratio } from '../private-preview/lib/wave-intelligence-input.mjs';
import { POLICY as P } from './policy.mjs';
const sum = a => a.reduce((n, x) => n + uint(x), 0n);
const clamp = (n, cap) => n < 0n ? 0n : n > cap ? cap : n;
export const accountBalance = (c, positions, wallet) => positions === null ? null : [...c.accounts.values()].filter(a => a.controller === wallet).reduce((n, a) => n + positions.get(a.address), 0n);
export function fundingState(c, links, wallet) {
  const actor = c.actors.get(wallet), parentLinks = c.s.links.filter(x => x.wallets.includes(wallet)), own = links.filter(x => x.wallets.includes(wallet));
  const dependent = parentLinks.length > 0 || own.some(x => ['private_common_funder', 'synchronized', 'unresolved_common_funder'].includes(x.kind));
  const serviceOnly = own.some(x => ['shared_exchange_service', 'shared_router_service', 'fee_distribution'].includes(x.kind));
  return { eligible: actor.classification === 'candidate' && actor.funding === 'distinct_observed' && !dependent, classification: actor.classification, funding: actor.funding, dependenceEvidence: dependent, serviceRelationshipObserved: serviceOnly, commonOwnershipProven: false, beneficialOwnerIndependence: 'UNKNOWN', reason: actor.classification !== 'candidate' ? 'NON_CANDIDATE_ROLE' : dependent ? 'DEPENDENCE_OR_UNRESOLVED_LINK' : actor.funding !== 'distinct_observed' ? 'FUNDING_UNCERTAIN' : 'DISTINCT_OBSERVED_NOT_PROVEN_PEOPLE', evidenceIds: [...new Set([...actor.evidenceIds, ...parentLinks.flatMap(x => x.evidenceIds), ...own.flatMap(x => x.evidenceIds)])] };
}
export function buyerWindow(ctx, start, end) {
  const { c, l, s, fundingLinks } = ctx, opening = l.positions(start), ending = l.positions(end);
  const complete = start >= s.start && end <= s.asOf && opening !== null && ending !== null && ['trades', 'movements', 'relationships'].every(k => c.coverage(k, start, end));
  const trades = s.trades.filter(t => t.ts >= start && t.ts < end);
  const rows = [...c.actors.values()].map(a => {
    const own = trades.filter(t => t.wallet === a.wallet), buys = own.filter(t => t.side === 'buy'), sells = own.filter(t => t.side === 'sell');
    const bought = sum(buys.map(t => t.baseRaw)), sold = sum(sells.map(t => t.baseRaw));
    const before = accountBalance(c, opening, a.wallet), after = accountBalance(c, ending, a.wallet);
    const incoming = sum(s.transfers.filter(t => t.ts >= start && t.ts < end && c.accounts.get(t.to)?.controller === a.wallet && c.accounts.get(t.from)?.controller !== a.wallet).map(t => t.raw));
    const retained = before === null || after === null ? null : clamp(after - before - incoming, bought);
    const funding = fundingState(c, fundingLinks, a.wallet), retainedEnough = complete && bought > 0n && retained !== null && retained * BigInt(P.retainedDenominator) >= bought * BigInt(P.retainedNumerator);
    const large = before !== null && after !== null && (before > after ? before : after) * BigInt(P.largeSupplyDenominator) >= uint(s.supplyRaw) * BigInt(P.largeSupplyNumerator);
    return { wallet: a.wallet, funding, large, quantityBasis: complete ? 'complete_declared_window' : 'observed_subtotals_in_incomplete_window', openingRaw: before?.toString() ?? null, endingRaw: after?.toString() ?? null, boughtRaw: bought.toString(), soldRaw: sold.toString(), netBoughtRaw: (bought - sold).toString(), incomingTransferRaw: incoming.toString(), retainedLowerBoundRaw: complete ? retained?.toString() ?? null : null, retainedFraction: complete && retained !== null ? ratio(retained, bought) : null, distinctBuyTransactions: new Set(buys.map(t => t.signature)).size, retainingAccumulator: retainedEnough && bought > sold && funding.eligible, evidenceIds: [...new Set(own.flatMap(t => t.evidenceIds))] };
  });
  return { start, end, complete, observedBuyerAddresses: new Set(trades.filter(t => t.side === 'buy').map(t => t.wallet)).size, marketBoughtRaw: complete ? sum(trades.filter(t => t.side === 'buy').map(t => t.baseRaw)).toString() : null, marketSoldRaw: complete ? sum(trades.filter(t => t.side === 'sell').map(t => t.baseRaw)).toString() : null, rows };
}
export function breadth(window, absorption) {
  const allBuys = sum(window.rows.map(x => x.boughtRaw));
  const buying = window.rows.filter(x => uint(x.boughtRaw) > 0n).sort((a, b) => uint(a.boughtRaw) > uint(b.boughtRaw) ? -1 : uint(a.boughtRaw) < uint(b.boughtRaw) ? 1 : a.wallet.localeCompare(b.wallet));
  const independent = window.rows.filter(x => x.funding.eligible), retained = independent.filter(x => x.retainingAccumulator);
  const rank = [...retained].sort((a, b) => uint(a.retainedLowerBoundRaw) > uint(b.retainedLowerBoundRaw) ? -1 : uint(a.retainedLowerBoundRaw) < uint(b.retainedLowerBoundRaw) ? 1 : a.wallet.localeCompare(b.wallet));
  const marketKnown = absorption.priceReturnPct !== null && absorption.liquidityRatio !== null;
  const stable = marketKnown && absorption.priceReturnPct >= -3 && absorption.liquidityRatio >= .85;
  const stressed = removed => {
    const peers = retained.filter(x => x.wallet !== removed), allPeers = independent.filter(x => x.wallet !== removed);
    const net = allPeers.reduce((n, x) => n + BigInt(x.netBoughtRaw), 0n), held = sum(peers.map(x => x.retainedLowerBoundRaw));
    const marketSold = window.marketSoldRaw === null ? null : uint(window.marketSoldRaw), linkedSold = absorption.linkedGrossSoldRaw === null ? null : uint(absorption.linkedGrossSoldRaw);
    const ready = window.complete && marketKnown && marketSold !== null && linkedSold !== null;
    const arithmetic = ready && marketSold > 0n && net > 0n && held >= marketSold && net >= marketSold;
    return { removedWallet: removed, remainingRetainingWallets: peers.length, remainingNetBoughtRaw: ready ? net.toString() : null, remainingRetainedRaw: ready ? held.toString() : null, againstMarketSellingRatio: ready && marketSold > 0n ? ratio(held, marketSold) : null, againstLaunchSellingRatio: ready && linkedSold > 0n ? ratio(held, linkedSold) : null, pass: ready && arithmetic && stable && peers.length >= P.minRemainingBuyers, state: !ready ? 'UNKNOWN' : marketSold === 0n ? 'NO_OBSERVED_SELLING_TEST' : arithmetic && stable && peers.length >= P.minRemainingBuyers ? 'OBSERVED_ARITHMETIC_RESILIENCE' : 'NOT_RESILIENT_IN_OBSERVED_WINDOW' };
  };
  return { complete: window.complete && marketKnown && absorption.linkedGrossSoldRaw !== null, marketKnown, concentration: { denominator: 'all covered buy raw tokens in the exact selected pool/window', denominatorRaw: window.complete ? allBuys.toString() : null, largestBuyer: buying[0]?.wallet ?? null, largestShare: window.complete ? ratio(uint(buying[0]?.boughtRaw ?? '0'), allBuys) : null, topThreeShare: window.complete ? ratio(sum(buying.slice(0, 3).map(x => x.boughtRaw)), allBuys) : null, independentLookingRetainedDenominatorRaw: window.complete ? sum(rank.map(x => x.retainedLowerBoundRaw)).toString() : null, largestRetainedShare: window.complete ? ratio(uint(rank[0]?.retainedLowerBoundRaw ?? '0'), sum(rank.map(x => x.retainedLowerBoundRaw))) : null }, full: stressed(null), removeLargest: rank.length ? stressed(rank[0].wallet) : null, leaveOneWalletOut: rank.map(x => stressed(x.wallet)), priceLiquidityStable: stable, survivalPrediction: false, limitation: 'Arithmetic deletion leaves the observed prices unchanged; this is not causal price impact, executable demand or proof buying survives a whale exit.' };
}
