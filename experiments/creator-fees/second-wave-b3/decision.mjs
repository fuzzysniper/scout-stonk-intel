import { evaluateIntelligence } from '../private-preview/lib/wave-intelligence.mjs';
import { evaluateMarketLayers } from '../wallet-intelligence-b2/market-layers.mjs';
import { uint, ratio } from '../private-preview/lib/wave-intelligence-input.mjs';
import { adaptDecision } from './adapter.mjs';
import { buyerWindow, breadth } from './buyers.mjs';
import { cohortRetention } from './retention.mjs';
import { historicalEvidence } from './history.mjs';
import { POLICY as P, VERSION, RESEARCH_WALLETS } from './policy.mjs';
const keys = ['launchSelling', 'sellableInventory', 'independentLargeBuyers', 'buyerBreadth', 'walletHistory'];
const invalidations = {
  launchSelling: ['NEW_UNATTRIBUTED_SELLER', 'MISSING_EQUAL_WINDOW', 'SOURCE_REORG_OR_CLOCK_ERROR'],
  sellableInventory: ['NEW_CONTROLLED_ACCOUNT', 'INVENTORY_REFILL', 'UNKNOWN_WITHDRAWAL_OR_TRANSFER_RESTRICTION'],
  independentLargeBuyers: ['NEW_DEPENDENCE_LINK', 'LARGE_HOLDER_SELL_OR_TRANSFER', 'MISSING_MOVEMENT_HISTORY'],
  buyerBreadth: ['DOMINANT_BUYER_REMOVED', 'PRICE_OR_LIQUIDITY_DETERIORATION', 'UNKNOWN_BUYER_RELATIONSHIPS'],
  walletHistory: ['MISSING_FEES_OR_CLOSED_ACCOUNTS', 'OPEN_EXPOSURE_MISTAKEN_FOR_REALIZED', 'OUTCOME_SELECTED_OR_OVERLAPPING_HISTORY'],
};
function clocks(evidence) {
  const source = evidence.map(e => e.sourceAt).filter(x => x !== null);
  return { latestReceiptAt: evidence.length ? Math.max(...evidence.map(e => e.receivedAt)) : null, oldestSourceAt: source.length ? Math.min(...source) : null, latestSourceAt: source.length ? Math.max(...source) : null, unknownSourceClocks: evidence.length - source.length };
}
function hold(reason, now, observedAt = null) {
  return { version: VERSION, state: 'INSUFFICIENT EVIDENCE', observedAt, evaluatedAt: Number.isSafeInteger(now) ? now : null, evidenceConfidence: 'unavailable', answers: Object.fromEntries(keys.map(key => [key, { state: 'UNKNOWN', summary: key === 'walletHistory' ? 'Repeatable wallet performance has not been established.' : 'Verified evidence is unavailable for this question.', evidenceIds: [], sourceClocks: clocks([]), invalidationConditions: [...invalidations[key]], unknowns: [reason] }])), researchWallets: [...RESEARCH_WALLETS], genuineValidatedPositions: 0, genuineProspectiveSamples: 0, activate: false };
}
export function evaluateDecision(input, { now } = {}) {
  let ctx;
  try { ctx = adaptDecision(input, now); } catch (e) { return hold(/^[A-Za-z_]+$/.test(e?.message ?? '') ? e.message : 'INVALID_INPUT', now); }
  if (ctx.hold) return hold(ctx.hold, now, ctx.observedAt ?? null);
  const { c, s } = ctx, parent = evaluateIntelligence(s), layers = evaluateMarketLayers(s);
  const answer = (key, state, summary, metrics, unknowns = [], kinds = []) => { const refs = s.evidence.filter(e => kinds.includes(e.kind)); return { state, summary, metrics, unknowns, evidenceIds: refs.map(e => e.id), sourceClocks: clocks(refs), invalidationConditions: [...invalidations[key]] }; };
  const period = parent.distributionTrend.windows, current = period.at(-1), all = period.every(w => w.state === 'observed');
  const increasing = all && period[0].grossSoldRaw !== '0' && period.slice(1).every((w, i) => uint(w.grossSoldRaw) * 4n >= uint(period[i].grossSoldRaw) * 5n);
  const launchIdentified = s.accounts.some(a => c.actors.get(a.controller).classification === 'launch_linked');
  const state = !launchIdentified || current.state !== 'observed' ? 'UNKNOWN' : current.grossSoldRaw === '0' ? 'INACTIVE_IN_COVERED_WINDOW' : increasing ? 'INCREASING' : parent.distributionTrend.slowing ? 'SLOWING' : all ? 'NO_PERSISTENT_TREND' : 'TREND_UNKNOWN';
  const answers = {};
  answers.launchSelling = answer('launchSelling', state, state === 'INACTIVE_IN_COVERED_WINDOW' ? 'No launch-linked sale was observed in the covered 15 minutes; this does not mean inventory is gone.' : state === 'INCREASING' ? 'Launch-linked selling increased across three equal windows.' : state === 'SLOWING' ? 'Launch-linked selling declined across three equal windows.' : state === 'UNKNOWN' || state === 'TREND_UNKNOWN' ? 'Coverage cannot establish the launch-selling trend.' : 'Launch-linked selling is present without a persistent three-window trend.', { windows: period, separateMarketSelling: layers.overallMarketSellers?.state ?? 'UNKNOWN', otherLargeHolderExits: layers.largeHolderExits, mixedEvidence: layers.conflicts }, !launchIdentified ? ['LAUNCH_IDENTITY_UNAVAILABLE'] : all ? [] : ['MISSING_EQUAL_WINDOW'], ['transaction', 'coverage', 'relationship']);
  const inventory = parent.remainingInventory, known = launchIdentified && inventory.accounts.length > 0 && inventory.verifiedSellableRaw !== null && c.coverage('relationships', s.asOf - P.windows['15m'], s.asOf);
  answers.sellableInventory = answer('sellableInventory', !known ? 'UNKNOWN' : inventory.verifiedSellableRaw === '0' ? 'ZERO_IN_ATTRIBUTED_ACCOUNTS' : 'REMAINING_IN_ATTRIBUTED_ACCOUNTS', !known ? 'Remaining sellable inventory is unknown.' : inventory.verifiedSellableRaw === '0' ? 'The covered attributed accounts have zero reported sellable inventory; hidden or new accounts remain possible.' : 'Launch-linked accounts still hold sellable inventory, including covered withdrawable pool balances.', { attributedRaw: inventory.raw, sellableRaw: known ? inventory.verifiedSellableRaw : null, baseDecimals: s.baseDecimals, denominatorSupplyRaw: s.supplyRaw, supplyFraction: known ? ratio(uint(inventory.verifiedSellableRaw), uint(s.supplyRaw)) : null, accounts: inventory.accounts, scope: inventory.scope, exhaustionProven: false }, known ? [] : ['SELLABILITY_OR_ATTRIBUTION_GAP'], ['account', 'relationship', 'coverage']);
  const windows = Object.fromEntries(Object.entries(P.windows).map(([name, d]) => [name, buyerWindow(ctx, s.asOf - d, s.asOf)]));
  const short = windows['15m'], hour = windows['1h'];
  const large = short.rows.filter(r => r.large && r.retainingAccumulator && hour.rows.some(h => h.wallet === r.wallet && h.retainingAccumulator && h.distinctBuyTransactions >= P.minRepeatBuys));
  const ready = short.complete && hour.complete, hasLarge = ready && large.length >= P.minLargeBuyers;
  const uncertain = short.rows.filter(r => uint(r.boughtRaw) > 0n && !r.funding.eligible);
  answers.independentLargeBuyers = answer('independentLargeBuyers', !ready ? 'UNKNOWN' : hasLarge ? 'OBSERVED_REPEAT_RETAINING_LARGE_BUYERS' : 'NOT_DEMONSTRATED', !ready ? 'Trade, balance or relationship coverage is insufficient.' : hasLarge ? `${large.length} large wallets repeatedly bought and retained purchases in the covered trailing windows; independent ownership is not proven.` : 'Repeated retaining accumulation by at least two independently-looking large buyers is not demonstrated.', { largeWallets: large.map(r => r.wallet), largeDefinition: '>=0.1% of supplied token supply at a covered window endpoint', trailingWindows: windows, frozenCohort: cohortRetention(ctx), uncertainOrExcludedBuyerWallets: uncertain.map(r => ({ wallet: r.wallet, reason: r.funding.reason })), beneficialOwnerIndependence: 'UNKNOWN' }, Object.entries(windows).filter(([, w]) => !w.complete).map(([name]) => 'MISSING_' + name.toUpperCase()), ['transaction', 'account', 'relationship', 'coverage']);
  const stress = breadth(short, parent.absorptionEvidence), robust = stress.leaveOneWalletOut.length > 0 && stress.leaveOneWalletOut.every(x => x.pass);
  const broadState = !stress.complete ? 'UNKNOWN' : !stress.removeLargest ? 'NO_ELIGIBLE_ACCUMULATOR' : stress.removeLargest.state === 'NO_OBSERVED_SELLING_TEST' ? 'NO_OBSERVED_SELLING_TEST' : robust ? 'PASSES_OBSERVED_REMOVAL_TEST' : 'FRAGILE_OR_NOT_DEMONSTRATED';
  answers.buyerBreadth = answer('buyerBreadth', broadState, robust ? 'Observed retained buying still covers observed selling after removing each accumulator in turn. This arithmetic test cannot predict price survival.' : broadState === 'UNKNOWN' ? 'Coverage cannot establish buyer breadth.' : broadState === 'NO_OBSERVED_SELLING_TEST' ? 'There was no observed selling against which to test absorption.' : 'Buying does not pass the conservative remove-one-accumulator test.', stress, stress.complete ? [] : ['INCOMPLETE_TRADES_MOVEMENTS_RELATIONSHIPS_OR_MARKET'], ['transaction', 'account', 'market', 'relationship', 'coverage']);
  const history = historicalEvidence(ctx.histories, large.map(x => x.wallet), s.asOf);
  answers.walletHistory = answer('walletHistory', 'NOT_ESTABLISHED', history.missingHistories ? `Repeatable performance is unestablished; ${history.missingHistories} required wallet histories are unavailable.` : 'Historical closed-position results are descriptive; repeatable forward performance is not established.', history, history.missingHistories ? ['MISSING_WALLET_HISTORY'] : ['NO_INDEPENDENT_FORWARD_REPLICATION'], []);
  const historyClocks = history.reports.map(r => r.sourceClocks).filter(Boolean);
  if (historyClocks.length) {
    const values = k => historyClocks.map(x => x[k]).filter(x => x !== null);
    answers.walletHistory.sourceClocks = { latestReceiptAt: values('latestReceiptAt').length ? Math.max(...values('latestReceiptAt')) : null, oldestSourceAt: values('oldestSourceAt').length ? Math.min(...values('oldestSourceAt')) : null, latestSourceAt: values('latestSourceAt').length ? Math.max(...values('latestSourceAt')) : null, unknownSourceClocks: historyClocks.reduce((n, x) => n + x.unknownSourceClocks, 0) };
  }
  return { version: VERSION, state: 'SYNTHETIC_RESEARCH_ONLY', mint: s.mint, pool: s.pool, quoteMint: s.quoteMint, observedAt: s.asOf, evaluatedAt: now, freshness: 'within_declared_cutoff_tolerance', evidenceConfidence: 'synthetic_test_only', answers, researchWallets: [...RESEARCH_WALLETS], parentVersion: parent.version, changesParentClassification: false, combinedTradeRecommendation: null, predictiveProbability: null, genuineValidatedPositions: 0, genuineProspectiveSamples: 0, activate: false };
}
