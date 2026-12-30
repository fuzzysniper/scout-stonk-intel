export const VERSION = 'scout-decisions-b/1';
export const INPUT = 'scout-decision-input-b/1';
export const RESEARCH_WALLETS = Object.freeze([
  'F8G737omdDwqPRW1rJ66TgKh21EiCFgZxbvACwNsTRf',
  'BwRFwsE1bURRcLwdQbo9M7A1GRTUgkAswXHo7EeH7pFx',
]);
export const POLICY = Object.freeze({
  version: VERSION, maxBytes: 32000000, maxWallets: 50, maxHistories: 20,
  windows: Object.freeze({ '15m': 900000, '1h': 3600000, '6h': 21600000 }),
  freshnessMs: 60000, cohortReceiptLagMs: 60000,
  largeSupplyNumerator: 1, largeSupplyDenominator: 1000,
  retainedNumerator: 7, retainedDenominator: 10,
  minRepeatBuys: 2, minLargeBuyers: 2, minRemainingBuyers: 3,
  historicalBlocks: 3, positionsPerBlock: 30, minBlockMints: 10,
});

// An unpublished schema or caller-provided "verified" flag cannot become a trust pin.
export const A_RECEIPT_CONTRACT = null;
export const ANSWER_STATES = Object.freeze({
  launchSelling: Object.freeze(['UNKNOWN', 'INACTIVE_IN_COVERED_WINDOW', 'INCREASING', 'SLOWING', 'NO_PERSISTENT_TREND', 'TREND_UNKNOWN']),
  sellableInventory: Object.freeze(['UNKNOWN', 'ZERO_IN_ATTRIBUTED_ACCOUNTS', 'REMAINING_IN_ATTRIBUTED_ACCOUNTS']),
  independentLargeBuyers: Object.freeze(['UNKNOWN', 'OBSERVED_REPEAT_RETAINING_LARGE_BUYERS', 'NOT_DEMONSTRATED']),
  buyerBreadth: Object.freeze(['UNKNOWN', 'NO_ELIGIBLE_ACCUMULATOR', 'NO_OBSERVED_SELLING_TEST', 'PASSES_OBSERVED_REMOVAL_TEST', 'FRAGILE_OR_NOT_DEMONSTRATED']),
  walletHistory: Object.freeze(['UNKNOWN', 'NOT_ESTABLISHED']),
});
