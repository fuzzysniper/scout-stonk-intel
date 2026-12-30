// Exploratory deterministic rules, not calibrated probabilities or validated alpha.
export const VERSION='wave-score/1';
export const STATES=Object.freeze(['INSUFFICIENT EVIDENCE','DORMANT','RESET','ACCUMULATING','REAWAKENING','EXPANDING','DISTRIBUTING']);
export const POLICY=Object.freeze({windowMs:900000,windows:3,consolidationMs:3600000,marketStepMs:300000,maxSnapshotLagMs:300000,maxTrades:10000,maxWallets:1000,maxHistory:2500,maxSynchronyComparisons:50000,
 expansionMultiple:2,drawdownMin:.5,drawdownMax:.9,rangeMax:.15,compressionMax:.5,liquidityRetentionMin:.5,
 inventoryExitMin:.7,remainingSellableMax:.3,flipperShareMax:.25,sellerDecayMax:.8,demandRetentionMin:.7,largeSellUsd:1000,
 repeatWindows:2,purchaseRetentionMin:.7,convergenceClustersMin:3,buyersMin:5,buyShareMin:.65,buyAccelerationMin:1.25,
 breakoutMultiple:1.1,breakdownMultiple:.9,liquidityDropRisk:.35,creatorSaleRisk:.5,concentrationRisk:.3,dormantWindowUsd:100});
export const LIMITATIONS=Object.freeze([
 'Experimental observational states, not probabilities, recommendations or demonstrated predictive value.',
 'Shared funding and synchrony reduce apparent independence; they do not prove common ownership.',
 'Wallet addresses are not people. New means new to the covered lookback, not a newly created wallet.',
 'Sampled extrema are not complete intraperiod highs/lows. Liquidity changes are not necessarily LP extraction.',
 'Input receipt hashes link supplied evidence; hash shape alone does not authenticate a provider.'
]);
