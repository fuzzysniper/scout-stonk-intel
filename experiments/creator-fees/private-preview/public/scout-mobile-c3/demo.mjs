// Actual #320 evaluateMarketLayers(fixture()) output. Every receipt is SYNTHETIC; not a WOFL/DIDI observation.
export const layerExample={
  "version": "wave-layers-b/1",
  "observedAt": 1798657200000,
  "mint": "111111111111111111111111111111GX",
  "pool": "111111111111111111111111111111JE",
  "quoteMint": "So11111111111111111111111111111111111111112",
  "synthetic": true,
  "sourceConfidence": "synthetic_test_only",
  "parent": {
    "version": "wave-intelligence/2",
    "mint": "111111111111111111111111111111GX",
    "pool": "111111111111111111111111111111JE",
    "quoteMint": "So11111111111111111111111111111111111111112",
    "baseDecimals": 6,
    "quoteDecimals": 9,
    "primaryState": "ABSORBING SUPPLY",
    "secondaryStates": [
      "ACTIVE DISTRIBUTION",
      "DISTRIBUTION SLOWING",
      "INDEPENDENT ACCUMULATION"
    ],
    "distributionVelocity": {
      "5m": {
        "start": 1798656900000,
        "end": 1798657200000,
        "complete": true,
        "attributionComplete": true,
        "state": "observed",
        "observedGrossSoldRaw": "0",
        "grossSoldRaw": "0",
        "netSoldRaw": "0",
        "linkedBoughtRaw": "0",
        "usdProceeds": 0,
        "pricedSellInstructions": 0,
        "sellInstructions": 0,
        "distributionTransactions": 0,
        "transactionsPerHour": 0,
        "grossSupplyFraction": 0,
        "grossStartingInventoryFraction": 0,
        "startingControlledRaw": "97900000000",
        "remainingControlledRaw": "97900000000",
        "marketUsd": 0,
        "marketBuyUsd": 0,
        "marketBuyers": 0,
        "distributionShareOfMarketUsd": null,
        "inventoryRunwayMs": null,
        "runwayReason": "zero_observed_rate",
        "sellerConcentration": {
          "coveredSellers": 0,
          "largestRaw": "0",
          "largestShare": null,
          "topThreeShare": null,
          "denominatorRaw": "0"
        },
        "evidenceIds": [],
        "scope": "selected exact pool; known attributed launch-linked set; gross turnover can exceed initial inventory or supply"
      },
      "15m": {
        "start": 1798656300000,
        "end": 1798657200000,
        "complete": true,
        "attributionComplete": true,
        "state": "observed",
        "observedGrossSoldRaw": "400000000",
        "grossSoldRaw": "400000000",
        "netSoldRaw": "400000000",
        "linkedBoughtRaw": "0",
        "usdProceeds": 1200,
        "pricedSellInstructions": 1,
        "sellInstructions": 1,
        "distributionTransactions": 1,
        "transactionsPerHour": 4,
        "grossSupplyFraction": 0.0004,
        "grossStartingInventoryFraction": 0.00406917,
        "startingControlledRaw": "98300000000",
        "remainingControlledRaw": "97900000000",
        "marketUsd": 8400,
        "marketBuyUsd": 7200,
        "marketBuyers": 4,
        "distributionShareOfMarketUsd": 0.14285714285714285,
        "inventoryRunwayMs": 220275000,
        "runwayReason": "constant_gross_rate_scenario",
        "sellerConcentration": {
          "coveredSellers": 1,
          "largestRaw": "400000000",
          "largestShare": 1,
          "topThreeShare": 1,
          "denominatorRaw": "400000000"
        },
        "evidenceIds": [
          "transaction"
        ],
        "scope": "selected exact pool; known attributed launch-linked set; gross turnover can exceed initial inventory or supply"
      },
      "1h": {
        "start": 1798653600000,
        "end": 1798657200000,
        "complete": true,
        "attributionComplete": true,
        "state": "observed",
        "observedGrossSoldRaw": "2100000000",
        "grossSoldRaw": "2100000000",
        "netSoldRaw": "2100000000",
        "linkedBoughtRaw": "0",
        "usdProceeds": 6300,
        "pricedSellInstructions": 3,
        "sellInstructions": 3,
        "distributionTransactions": 3,
        "transactionsPerHour": 3,
        "grossSupplyFraction": 0.0021,
        "grossStartingInventoryFraction": 0.021,
        "startingControlledRaw": "100000000000",
        "remainingControlledRaw": "97900000000",
        "marketUsd": 21900,
        "marketBuyUsd": 15600,
        "marketBuyers": 4,
        "distributionShareOfMarketUsd": 0.2876712328767123,
        "inventoryRunwayMs": 167828571.396,
        "runwayReason": "constant_gross_rate_scenario",
        "sellerConcentration": {
          "coveredSellers": 1,
          "largestRaw": "2100000000",
          "largestShare": 1,
          "topThreeShare": 1,
          "denominatorRaw": "2100000000"
        },
        "evidenceIds": [
          "transaction"
        ],
        "scope": "selected exact pool; known attributed launch-linked set; gross turnover can exceed initial inventory or supply"
      },
      "4h": {
        "start": 1798642800000,
        "end": 1798657200000,
        "complete": true,
        "attributionComplete": true,
        "state": "observed",
        "observedGrossSoldRaw": "2100000000",
        "grossSoldRaw": "2100000000",
        "netSoldRaw": "2100000000",
        "linkedBoughtRaw": "0",
        "usdProceeds": 6300,
        "pricedSellInstructions": 3,
        "sellInstructions": 3,
        "distributionTransactions": 3,
        "transactionsPerHour": 0.75,
        "grossSupplyFraction": 0.0021,
        "grossStartingInventoryFraction": 0.021,
        "startingControlledRaw": "100000000000",
        "remainingControlledRaw": "97900000000",
        "marketUsd": 21900,
        "marketBuyUsd": 15600,
        "marketBuyers": 4,
        "distributionShareOfMarketUsd": 0.2876712328767123,
        "inventoryRunwayMs": 671314285.584,
        "runwayReason": "constant_gross_rate_scenario",
        "sellerConcentration": {
          "coveredSellers": 1,
          "largestRaw": "2100000000",
          "largestShare": 1,
          "topThreeShare": 1,
          "denominatorRaw": "2100000000"
        },
        "evidenceIds": [
          "transaction"
        ],
        "scope": "selected exact pool; known attributed launch-linked set; gross turnover can exceed initial inventory or supply"
      },
      "24h": {
        "start": 1798570800000,
        "end": 1798657200000,
        "complete": false,
        "attributionComplete": false,
        "state": "incomplete",
        "observedGrossSoldRaw": "2100000000",
        "grossSoldRaw": null,
        "netSoldRaw": null,
        "linkedBoughtRaw": null,
        "usdProceeds": null,
        "pricedSellInstructions": 3,
        "sellInstructions": 3,
        "distributionTransactions": null,
        "transactionsPerHour": null,
        "grossSupplyFraction": null,
        "grossStartingInventoryFraction": null,
        "startingControlledRaw": null,
        "remainingControlledRaw": "97900000000",
        "marketUsd": null,
        "marketBuyUsd": null,
        "marketBuyers": null,
        "distributionShareOfMarketUsd": null,
        "inventoryRunwayMs": null,
        "runwayReason": "coverage_or_inventory_unknown",
        "sellerConcentration": {
          "coveredSellers": 1,
          "largestRaw": null,
          "largestShare": null,
          "topThreeShare": null,
          "denominatorRaw": null
        },
        "evidenceIds": [
          "transaction"
        ],
        "scope": "selected exact pool; known attributed launch-linked set; gross turnover can exceed initial inventory or supply"
      }
    },
    "distributionTrend": {
      "windows": [
        {
          "start": 1798654500000,
          "end": 1798655400000,
          "complete": true,
          "attributionComplete": true,
          "state": "observed",
          "observedGrossSoldRaw": "1000000000",
          "grossSoldRaw": "1000000000",
          "netSoldRaw": "1000000000",
          "linkedBoughtRaw": "0",
          "usdProceeds": 3000,
          "pricedSellInstructions": 1,
          "sellInstructions": 1,
          "distributionTransactions": 1,
          "transactionsPerHour": 4,
          "grossSupplyFraction": 0.001,
          "grossStartingInventoryFraction": 0.01,
          "startingControlledRaw": "100000000000",
          "remainingControlledRaw": "99000000000",
          "marketUsd": 6600,
          "marketBuyUsd": 3600,
          "marketBuyers": 4,
          "distributionShareOfMarketUsd": 0.45454545454545453,
          "inventoryRunwayMs": 89100000,
          "runwayReason": "constant_gross_rate_scenario",
          "sellerConcentration": {
            "coveredSellers": 1,
            "largestRaw": "1000000000",
            "largestShare": 1,
            "topThreeShare": 1,
            "denominatorRaw": "1000000000"
          },
          "evidenceIds": [
            "transaction"
          ],
          "scope": "selected exact pool; known attributed launch-linked set; gross turnover can exceed initial inventory or supply"
        },
        {
          "start": 1798655400000,
          "end": 1798656300000,
          "complete": true,
          "attributionComplete": true,
          "state": "observed",
          "observedGrossSoldRaw": "700000000",
          "grossSoldRaw": "700000000",
          "netSoldRaw": "700000000",
          "linkedBoughtRaw": "0",
          "usdProceeds": 2100,
          "pricedSellInstructions": 1,
          "sellInstructions": 1,
          "distributionTransactions": 1,
          "transactionsPerHour": 4,
          "grossSupplyFraction": 0.0007,
          "grossStartingInventoryFraction": 0.0070707,
          "startingControlledRaw": "99000000000",
          "remainingControlledRaw": "98300000000",
          "marketUsd": 6900,
          "marketBuyUsd": 4800,
          "marketBuyers": 4,
          "distributionShareOfMarketUsd": 0.30434782608695654,
          "inventoryRunwayMs": 126385714.278,
          "runwayReason": "constant_gross_rate_scenario",
          "sellerConcentration": {
            "coveredSellers": 1,
            "largestRaw": "700000000",
            "largestShare": 1,
            "topThreeShare": 1,
            "denominatorRaw": "700000000"
          },
          "evidenceIds": [
            "transaction"
          ],
          "scope": "selected exact pool; known attributed launch-linked set; gross turnover can exceed initial inventory or supply"
        },
        {
          "start": 1798656300000,
          "end": 1798657200000,
          "complete": true,
          "attributionComplete": true,
          "state": "observed",
          "observedGrossSoldRaw": "400000000",
          "grossSoldRaw": "400000000",
          "netSoldRaw": "400000000",
          "linkedBoughtRaw": "0",
          "usdProceeds": 1200,
          "pricedSellInstructions": 1,
          "sellInstructions": 1,
          "distributionTransactions": 1,
          "transactionsPerHour": 4,
          "grossSupplyFraction": 0.0004,
          "grossStartingInventoryFraction": 0.00406917,
          "startingControlledRaw": "98300000000",
          "remainingControlledRaw": "97900000000",
          "marketUsd": 8400,
          "marketBuyUsd": 7200,
          "marketBuyers": 4,
          "distributionShareOfMarketUsd": 0.14285714285714285,
          "inventoryRunwayMs": 220275000,
          "runwayReason": "constant_gross_rate_scenario",
          "sellerConcentration": {
            "coveredSellers": 1,
            "largestRaw": "400000000",
            "largestShare": 1,
            "topThreeShare": 1,
            "denominatorRaw": "400000000"
          },
          "evidenceIds": [
            "transaction"
          ],
          "scope": "selected exact pool; known attributed launch-linked set; gross turnover can exceed initial inventory or supply"
        }
      ],
      "slowing": true,
      "lowRemainingVerifiedSellableInventory": false,
      "accelerationRatios": [
        0.7,
        0.57142857
      ],
      "demandCollapse": false,
      "interpretation": "lower observed gross selling, not proof supply is exhausted"
    },
    "remainingInventory": {
      "asOf": 1798657200000,
      "raw": "97900000000",
      "verifiedSellableRaw": "97900000000",
      "accounts": [
        {
          "account": "11111111111111111111111111111112",
          "controller": "11111111111111111111111111111112",
          "kind": "wallet",
          "pool": null,
          "raw": "10900000000",
          "sellableRaw": "10900000000"
        },
        {
          "account": "11111111111111111111111111111112j",
          "controller": "11111111111111111111111111111112",
          "kind": "withdrawable_pool",
          "pool": "111111111111111111111111111111JD",
          "raw": "87000000000",
          "sellableRaw": "87000000000"
        }
      ],
      "reconciliationIssues": [],
      "scope": "Attributed accounts only, including explicitly controlled withdrawable pool inventory; not all insider supply",
      "denominatorSupplyRaw": "1000000000000"
    },
    "independentAccumulation": {
      "state": "observed",
      "supported": true,
      "netBoughtRaw": "5200000000",
      "observedFundingClusters": 4,
      "unlinkedDistinctFundingClusters": 4,
      "repeatRetainingBuyers": 4,
      "candidateRepeatRetainingBuyers": 4,
      "newRetainingToCoveredLookback": 4,
      "returningRetainingToCoveredLookback": 0,
      "coveredLookbackStart": 1798642800000,
      "selected": [
        {
          "wallet": "11111111111111111111111111111113",
          "cohort": "later_whale",
          "boughtRaw": "1300000000",
          "soldRaw": "0",
          "netBoughtRaw": "1300000000",
          "openingRaw": "0",
          "currentRaw": "1300000000",
          "retainedPurchaseLowerBoundRaw": "1300000000",
          "retainedFraction": 1,
          "netPositiveWindows": 3
        },
        {
          "wallet": "11111111111111111111111111111114",
          "cohort": "other",
          "boughtRaw": "1300000000",
          "soldRaw": "0",
          "netBoughtRaw": "1300000000",
          "openingRaw": "0",
          "currentRaw": "1300000000",
          "retainedPurchaseLowerBoundRaw": "1300000000",
          "retainedFraction": 1,
          "netPositiveWindows": 3
        },
        {
          "wallet": "11111111111111111111111111111115",
          "cohort": "other",
          "boughtRaw": "1300000000",
          "soldRaw": "0",
          "netBoughtRaw": "1300000000",
          "openingRaw": "0",
          "currentRaw": "1300000000",
          "retainedPurchaseLowerBoundRaw": "1300000000",
          "retainedFraction": 1,
          "netPositiveWindows": 3
        },
        {
          "wallet": "11111111111111111111111111111116",
          "cohort": "other",
          "boughtRaw": "1300000000",
          "soldRaw": "0",
          "netBoughtRaw": "1300000000",
          "openingRaw": "0",
          "currentRaw": "1300000000",
          "retainedPurchaseLowerBoundRaw": "1300000000",
          "retainedFraction": 1,
          "netPositiveWindows": 3
        }
      ],
      "excluded": [
        {
          "wallet": "11111111111111111111111111111112",
          "cohort": "early_whale",
          "boughtRaw": "0",
          "soldRaw": "2100000000",
          "netBoughtRaw": "-2100000000",
          "openingRaw": "100000000000",
          "currentRaw": "97900000000",
          "retainedPurchaseLowerBoundRaw": "0",
          "retainedFraction": null,
          "netPositiveWindows": 0,
          "reason": "launch_linked"
        }
      ],
      "knownDependenceLinks": 0,
      "supplyShare": 0.0052,
      "withinCoveredCandidateLargestShare": 0.25,
      "openingWithinCoveredCandidateLargestShare": null,
      "ownershipScope": "monitored candidate wallets, not a census or proof of independent beneficial ownership"
    },
    "whaleRetention": {
      "anchorAt": 1798642800000,
      "asOf": 1798657200000,
      "rows": [
        {
          "wallet": "11111111111111111111111111111112",
          "cohort": "early_whale",
          "classification": "launch_linked",
          "openingRaw": "100000000000",
          "currentRaw": "97900000000",
          "retentionRatio": 0.979,
          "netBalanceChangeRaw": "-2100000000"
        },
        {
          "wallet": "11111111111111111111111111111113",
          "cohort": "later_whale",
          "classification": "candidate",
          "openingRaw": "0",
          "currentRaw": "1300000000",
          "retentionRatio": null,
          "netBalanceChangeRaw": "1300000000"
        }
      ],
      "holderGrowth": {
        "from": 1798642800000,
        "to": 1798657200000,
        "fromCount": 100,
        "toCount": 110,
        "change": 10,
        "basis": "provider_report",
        "source": "SYNTHETIC",
        "independentOwnershipProven": false
      },
      "warning": "Wallet balance retention is not retention by a proven person. Growth from partial/provider counts is not a full owner census."
    },
    "absorptionEvidence": {
      "supported": true,
      "priceReturnPct": 2.5000000000000133,
      "liquidityRatio": 1,
      "windowStart": 1798656300000,
      "windowEnd": 1798657200000,
      "independentNetBoughtRaw": "2400000000",
      "linkedGrossSoldRaw": "400000000",
      "tokenAbsorptionRatio": 6,
      "priceChangePctPerMillionLinkedTokens": 6250.000000000034,
      "priceResponseIsCausal": false,
      "volumeAcceleration": 1.2173913043478262,
      "drawdownFromPriorObservedHigh": 0.5607142857142857,
      "priorObservedHigh": 7,
      "consolidationDurationMs": 2700000,
      "consolidationHigh": 3.008,
      "consolidationLow": 3,
      "consolidationRangeFraction": 0.002666666666666669,
      "higherLows": true,
      "higherLowBins": [
        {
          "start": 1798656300000,
          "end": 1798656600000,
          "points": 5,
          "low": 3
        },
        {
          "start": 1798656600000,
          "end": 1798656900000,
          "points": 5,
          "low": 3.025
        },
        {
          "start": 1798656900000,
          "end": 1798657200000,
          "points": 5,
          "low": 3.05
        }
      ],
      "currentPriceUsd": 3.075,
      "currentLiquidityUsd": 50000,
      "priceAsOf": 1798657200000,
      "completeIntraperiodExtrema": false
    },
    "signalReasons": [
      "substantial_or_unknown_sellable_inventory_prevents_exhaustion_claim",
      "three_equal_windows_show_lower_confirmed_gross_distribution"
    ],
    "invalidationConditions": [
      {
        "code": "source_or_identity_gap",
        "condition": "Missing, stale, conflicting or incorrectly scoped evidence."
      },
      {
        "code": "inventory_replenishment",
        "condition": "New controlled accounts, incoming transfers, unmatched balances or unknown pool withdrawal rights."
      },
      {
        "code": "buyer_dependence",
        "condition": "Shared/unknown funding, synchronized activity, churn or service actors."
      },
      {
        "code": "recovery_failure",
        "priceMultiple": 0.85,
        "liquidityMultiple": 0.65
      },
      {
        "code": "demand_collapse",
        "retentionMinimum": 0.7
      }
    ],
    "dataCoverage": {
      "valid": true,
      "gaps": [],
      "tradeInstructions": 15,
      "transferInstructions": 3,
      "marketPoints": 241,
      "scope": "selected pool plus declared controlled account set",
      "completeGlobalUniverse": false
    },
    "evidenceConfidence": {
      "state": "synthetic_test_only",
      "sourceContract": "A_CONTRACT_PENDING",
      "sourceCommit": null,
      "signalStrength": "condition-specific predicates only; no scalar score",
      "probability": null
    },
    "observedAt": 1798657200000,
    "synthetic": true,
    "evidence": [
      {
        "id": "account",
        "kind": "account",
        "source": "SYNTHETIC ONLY",
        "bodySha256": "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
        "receivedAt": 1798657200000,
        "sourceAt": 1798657200000,
        "mint": "111111111111111111111111111111GX",
        "pool": null,
        "quoteMint": "So11111111111111111111111111111111111111112"
      },
      {
        "id": "coverage",
        "kind": "coverage",
        "source": "SYNTHETIC ONLY",
        "bodySha256": "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
        "receivedAt": 1798657200000,
        "sourceAt": 1798657200000,
        "mint": "111111111111111111111111111111GX",
        "pool": null,
        "quoteMint": "So11111111111111111111111111111111111111112"
      },
      {
        "id": "relationship",
        "kind": "relationship",
        "source": "SYNTHETIC ONLY",
        "bodySha256": "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
        "receivedAt": 1798657200000,
        "sourceAt": 1798657200000,
        "mint": "111111111111111111111111111111GX",
        "pool": null,
        "quoteMint": "So11111111111111111111111111111111111111112"
      },
      {
        "id": "market",
        "kind": "market",
        "source": "SYNTHETIC ONLY",
        "bodySha256": "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
        "receivedAt": 1798657200000,
        "sourceAt": 1798657200000,
        "mint": "111111111111111111111111111111GX",
        "pool": "111111111111111111111111111111JE",
        "quoteMint": "So11111111111111111111111111111111111111112"
      },
      {
        "id": "transaction",
        "kind": "transaction",
        "source": "SYNTHETIC ONLY",
        "bodySha256": "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
        "receivedAt": 1798657200000,
        "sourceAt": 1798657200000,
        "mint": "111111111111111111111111111111GX",
        "pool": "111111111111111111111111111111JE",
        "quoteMint": "So11111111111111111111111111111111111111112"
      },
      {
        "id": "withdrawal",
        "kind": "transaction",
        "source": "SYNTHETIC ONLY",
        "bodySha256": "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
        "receivedAt": 1798657200000,
        "sourceAt": 1798657200000,
        "mint": "111111111111111111111111111111GX",
        "pool": "111111111111111111111111111111JD",
        "quoteMint": "So11111111111111111111111111111111111111112"
      },
      {
        "id": "price1",
        "kind": "market",
        "source": "SYNTHETIC ONLY",
        "bodySha256": "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
        "receivedAt": 1798657200000,
        "sourceAt": 1798654561000,
        "mint": "111111111111111111111111111111GX",
        "pool": "111111111111111111111111111111JE",
        "quoteMint": "So11111111111111111111111111111111111111112"
      },
      {
        "id": "price2",
        "kind": "market",
        "source": "SYNTHETIC ONLY",
        "bodySha256": "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
        "receivedAt": 1798657200000,
        "sourceAt": 1798654620000,
        "mint": "111111111111111111111111111111GX",
        "pool": "111111111111111111111111111111JE",
        "quoteMint": "So11111111111111111111111111111111111111112"
      },
      {
        "id": "price3",
        "kind": "market",
        "source": "SYNTHETIC ONLY",
        "bodySha256": "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
        "receivedAt": 1798657200000,
        "sourceAt": 1798654640000,
        "mint": "111111111111111111111111111111GX",
        "pool": "111111111111111111111111111111JE",
        "quoteMint": "So11111111111111111111111111111111111111112"
      },
      {
        "id": "price4",
        "kind": "market",
        "source": "SYNTHETIC ONLY",
        "bodySha256": "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
        "receivedAt": 1798657200000,
        "sourceAt": 1798654660000,
        "mint": "111111111111111111111111111111GX",
        "pool": "111111111111111111111111111111JE",
        "quoteMint": "So11111111111111111111111111111111111111112"
      },
      {
        "id": "price5",
        "kind": "market",
        "source": "SYNTHETIC ONLY",
        "bodySha256": "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
        "receivedAt": 1798657200000,
        "sourceAt": 1798654680000,
        "mint": "111111111111111111111111111111GX",
        "pool": "111111111111111111111111111111JE",
        "quoteMint": "So11111111111111111111111111111111111111112"
      },
      {
        "id": "price6",
        "kind": "market",
        "source": "SYNTHETIC ONLY",
        "bodySha256": "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
        "receivedAt": 1798657200000,
        "sourceAt": 1798655461000,
        "mint": "111111111111111111111111111111GX",
        "pool": "111111111111111111111111111111JE",
        "quoteMint": "So11111111111111111111111111111111111111112"
      },
      {
        "id": "price7",
        "kind": "market",
        "source": "SYNTHETIC ONLY",
        "bodySha256": "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
        "receivedAt": 1798657200000,
        "sourceAt": 1798655520000,
        "mint": "111111111111111111111111111111GX",
        "pool": "111111111111111111111111111111JE",
        "quoteMint": "So11111111111111111111111111111111111111112"
      },
      {
        "id": "price8",
        "kind": "market",
        "source": "SYNTHETIC ONLY",
        "bodySha256": "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
        "receivedAt": 1798657200000,
        "sourceAt": 1798655540000,
        "mint": "111111111111111111111111111111GX",
        "pool": "111111111111111111111111111111JE",
        "quoteMint": "So11111111111111111111111111111111111111112"
      },
      {
        "id": "price9",
        "kind": "market",
        "source": "SYNTHETIC ONLY",
        "bodySha256": "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
        "receivedAt": 1798657200000,
        "sourceAt": 1798655560000,
        "mint": "111111111111111111111111111111GX",
        "pool": "111111111111111111111111111111JE",
        "quoteMint": "So11111111111111111111111111111111111111112"
      },
      {
        "id": "price10",
        "kind": "market",
        "source": "SYNTHETIC ONLY",
        "bodySha256": "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
        "receivedAt": 1798657200000,
        "sourceAt": 1798655580000,
        "mint": "111111111111111111111111111111GX",
        "pool": "111111111111111111111111111111JE",
        "quoteMint": "So11111111111111111111111111111111111111112"
      },
      {
        "id": "price11",
        "kind": "market",
        "source": "SYNTHETIC ONLY",
        "bodySha256": "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
        "receivedAt": 1798657200000,
        "sourceAt": 1798656361000,
        "mint": "111111111111111111111111111111GX",
        "pool": "111111111111111111111111111111JE",
        "quoteMint": "So11111111111111111111111111111111111111112"
      },
      {
        "id": "price12",
        "kind": "market",
        "source": "SYNTHETIC ONLY",
        "bodySha256": "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
        "receivedAt": 1798657200000,
        "sourceAt": 1798656420000,
        "mint": "111111111111111111111111111111GX",
        "pool": "111111111111111111111111111111JE",
        "quoteMint": "So11111111111111111111111111111111111111112"
      },
      {
        "id": "price13",
        "kind": "market",
        "source": "SYNTHETIC ONLY",
        "bodySha256": "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
        "receivedAt": 1798657200000,
        "sourceAt": 1798656440000,
        "mint": "111111111111111111111111111111GX",
        "pool": "111111111111111111111111111111JE",
        "quoteMint": "So11111111111111111111111111111111111111112"
      },
      {
        "id": "price14",
        "kind": "market",
        "source": "SYNTHETIC ONLY",
        "bodySha256": "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
        "receivedAt": 1798657200000,
        "sourceAt": 1798656460000,
        "mint": "111111111111111111111111111111GX",
        "pool": "111111111111111111111111111111JE",
        "quoteMint": "So11111111111111111111111111111111111111112"
      },
      {
        "id": "price15",
        "kind": "market",
        "source": "SYNTHETIC ONLY",
        "bodySha256": "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
        "receivedAt": 1798657200000,
        "sourceAt": 1798656480000,
        "mint": "111111111111111111111111111111GX",
        "pool": "111111111111111111111111111111JE",
        "quoteMint": "So11111111111111111111111111111111111111112"
      }
    ],
    "activate": false,
    "genuineProspectiveSamples": 0,
    "limitations": [
      "Experimental descriptive conditions, not predictive probabilities or trade advice.",
      "Independence means distinct observed funding within supplied coverage, not proven separate beneficial ownership.",
      "Runway is a constant-rate scenario; refills, migration, hidden inventory and demand can invalidate it.",
      "Price response during selling is association, not causal price impact. Sampled extrema are not intraperiod extrema.",
      "Provisional B input profile; actual A source authentication/contract is not yet integrated."
    ]
  },
  "launchLinkedDistribution": {
    "state": "OBSERVED_SELLING",
    "slowing": true,
    "remainingInventory": {
      "asOf": 1798657200000,
      "raw": "97900000000",
      "verifiedSellableRaw": "97900000000",
      "accounts": [
        {
          "account": "11111111111111111111111111111112",
          "controller": "11111111111111111111111111111112",
          "kind": "wallet",
          "pool": null,
          "raw": "10900000000",
          "sellableRaw": "10900000000"
        },
        {
          "account": "11111111111111111111111111111112j",
          "controller": "11111111111111111111111111111112",
          "kind": "withdrawable_pool",
          "pool": "111111111111111111111111111111JD",
          "raw": "87000000000",
          "sellableRaw": "87000000000"
        }
      ],
      "reconciliationIssues": [],
      "scope": "Attributed accounts only, including explicitly controlled withdrawable pool inventory; not all insider supply",
      "denominatorSupplyRaw": "1000000000000"
    },
    "exhaustionProven": false
  },
  "overallMarketSellers": {
    "state": "SELL_VOLUME_DECLINING",
    "scope": "all observed sellers in the selected exact pool, not all venues",
    "windows": [
      {
        "start": 1798654500000,
        "end": 1798655400000,
        "complete": true,
        "soldRaw": "1000000000",
        "boughtRaw": "1200000000",
        "sellerWallets": 1,
        "buyerWallets": 4,
        "sellUsd": 3000,
        "largeSellInstructions": 0,
        "largeSellDefinition": ">=1% of supplied verified total supply per decoded swap",
        "soldSupplyDenominatorRaw": "1000000000000"
      },
      {
        "start": 1798655400000,
        "end": 1798656300000,
        "complete": true,
        "soldRaw": "700000000",
        "boughtRaw": "1600000000",
        "sellerWallets": 1,
        "buyerWallets": 4,
        "sellUsd": 2100,
        "largeSellInstructions": 0,
        "largeSellDefinition": ">=1% of supplied verified total supply per decoded swap",
        "soldSupplyDenominatorRaw": "1000000000000"
      },
      {
        "start": 1798656300000,
        "end": 1798657200000,
        "complete": true,
        "soldRaw": "400000000",
        "boughtRaw": "2400000000",
        "sellerWallets": 1,
        "buyerWallets": 4,
        "sellUsd": 1200,
        "largeSellInstructions": 0,
        "largeSellDefinition": ">=1% of supplied verified total supply per decoded swap",
        "soldSupplyDenominatorRaw": "1000000000000"
      }
    ],
    "rawDecline": true,
    "breadthDecline": false,
    "usdDecline": true,
    "fullMarketInventoryKnown": false,
    "exhaustionProven": false
  },
  "independentAccumulation": {
    "state": "observed",
    "supported": true,
    "netBoughtRaw": "5200000000",
    "observedFundingClusters": 4,
    "unlinkedDistinctFundingClusters": 4,
    "repeatRetainingBuyers": 4,
    "candidateRepeatRetainingBuyers": 4,
    "newRetainingToCoveredLookback": 4,
    "returningRetainingToCoveredLookback": 0,
    "coveredLookbackStart": 1798642800000,
    "selected": [
      {
        "wallet": "11111111111111111111111111111113",
        "cohort": "later_whale",
        "boughtRaw": "1300000000",
        "soldRaw": "0",
        "netBoughtRaw": "1300000000",
        "openingRaw": "0",
        "currentRaw": "1300000000",
        "retainedPurchaseLowerBoundRaw": "1300000000",
        "retainedFraction": 1,
        "netPositiveWindows": 3
      },
      {
        "wallet": "11111111111111111111111111111114",
        "cohort": "other",
        "boughtRaw": "1300000000",
        "soldRaw": "0",
        "netBoughtRaw": "1300000000",
        "openingRaw": "0",
        "currentRaw": "1300000000",
        "retainedPurchaseLowerBoundRaw": "1300000000",
        "retainedFraction": 1,
        "netPositiveWindows": 3
      },
      {
        "wallet": "11111111111111111111111111111115",
        "cohort": "other",
        "boughtRaw": "1300000000",
        "soldRaw": "0",
        "netBoughtRaw": "1300000000",
        "openingRaw": "0",
        "currentRaw": "1300000000",
        "retainedPurchaseLowerBoundRaw": "1300000000",
        "retainedFraction": 1,
        "netPositiveWindows": 3
      },
      {
        "wallet": "11111111111111111111111111111116",
        "cohort": "other",
        "boughtRaw": "1300000000",
        "soldRaw": "0",
        "netBoughtRaw": "1300000000",
        "openingRaw": "0",
        "currentRaw": "1300000000",
        "retainedPurchaseLowerBoundRaw": "1300000000",
        "retainedFraction": 1,
        "netPositiveWindows": 3
      }
    ],
    "excluded": [
      {
        "wallet": "11111111111111111111111111111112",
        "cohort": "early_whale",
        "boughtRaw": "0",
        "soldRaw": "2100000000",
        "netBoughtRaw": "-2100000000",
        "openingRaw": "100000000000",
        "currentRaw": "97900000000",
        "retainedPurchaseLowerBoundRaw": "0",
        "retainedFraction": null,
        "netPositiveWindows": 0,
        "reason": "launch_linked"
      }
    ],
    "knownDependenceLinks": 0,
    "supplyShare": 0.0052,
    "withinCoveredCandidateLargestShare": 0.25,
    "openingWithinCoveredCandidateLargestShare": null,
    "ownershipScope": "monitored candidate wallets, not a census or proof of independent beneficial ownership"
  },
  "largeHolderExits": [
    {
      "wallet": "11111111111111111111111111111112",
      "classification": "launch_linked",
      "cohort": "early_whale",
      "openingRaw": "98300000000",
      "endingRaw": "97900000000",
      "retentionRatio": 0.9959308240081384,
      "confirmedSoldRaw": "400000000",
      "transferredOutRaw": "0",
      "state": "OBSERVED_SELLING_AND_INVENTORY_REDUCTION",
      "evidenceIds": [
        "transaction"
      ]
    }
  ],
  "mixedEvidence": true,
  "conflicts": [
    "ACCUMULATION_COEXISTS_WITH_LARGE_HOLDER_SELLING"
  ],
  "interpretation": "orthogonal descriptive evidence, never inactivity = exhausted supply",
  "genuineValidatedCases": 0,
  "activate": false
};

export function example(){
 const mint=layerExample.mint,at=layerExample.observedAt;
 return {mint,row:{mint,name:'Fictional Paper Fox',symbol:'DEMO FOX',marketCap:3075000,liquidity:50000,observedAt:at,ageMs:18000000,logo:null},
 market:{mint,pair:layerExample.pool,fetched:at,marketCap:3075000,liquidity:50000,volume5m:0,buys:0,sells:0,change5m:0.81967213114755},packet:structuredClone(layerExample),fees:null,wallet:null,errors:{}};
}
