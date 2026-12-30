/** Additive B2 output. No compatibility with unpublished A input is asserted. */
export interface ExactUsd {
    numeratorAtoms: string;
    denominator: string;
    scale: 12;
    approximate: number | null;
}
export interface QuoteFlow {
    mint: string;
    decimals: number;
    symbol: 'STONK' | 'WSOL' | null;
    unit: 'exact_spl_quote_token_not_native_SOL';
    spentRaw: string;
    receivedRaw: string;
    netQuoteRawBeforeNativeFees: string;
}
export interface Position {
    id: string;
    mint: string;
    baseDecimals: number;
    pools: string[];
    openedAt: number;
    closedAt: number | null;
    /** Finalized transaction/action close order within this supplied history; never signature sorting. */
    closedSequence: number | null;
    state: 'open' | 'closed_modelled' | 'closed_incomplete';
    eligibleForQuality: boolean;
    reasons: string[];
    boughtRaw: string;
    soldRaw: string;
    remainingRaw: string;
    transferredInRaw: string;
    transferredOutRaw: string;
    entries: number;
    exits: number;
    holdingMs: number | null;
    quoteFlows: QuoteFlow[];
    boughtUsd: ExactUsd | null;
    modelledRealizedUsd: ExactUsd | null;
    realizedBasisUsd: ExactUsd | null;
    feesUsd: ExactUsd | null;
    eligibleClosedReturnPct: number | null;
    unrealized: null | {
        state: 'spot_estimate_not_exit' | 'unavailable';
        remainingCostUsd: ExactUsd | null;
        markedUsd: ExactUsd | null;
        estimatedPnlUsd: ExactUsd | null;
        sourceAt: number | null;
        excludesFutureExitCosts: true;
    };
    timing: {
        entryAfterLaunchMs: number | null;
        entryVsPriorObservedPeakPct: number | null;
        firstRetainedAccumulationAt: number | null;
        expansion: {
            thresholdPct: number;
            firstObservedAt: number | null;
            knownAt: number | null;
            receiptPredatesExpansion: boolean | null;
            observedLeadMs: number | null;
        }[];
        scope: string;
    };
    evidenceIds: string[];
    synthetic: boolean;
    sourceVerified: false;
}
export interface QualityWindow {
    requested: 30 | 50 | 100;
    availableClosedTrades: number;
    selectedClosedTrades: number;
    valuedClosedTrades: number;
    unknownClosedTrades: number;
    windowComplete: boolean;
    selectedIds: string[];
    wins: number;
    losses: number;
    breakeven: number;
    winRateObserved: number | null;
    winRateAllSelectedBounds: [
        number,
        number
    ] | null;
    medianNetReturnPct: number | null;
    equalPositionMeanNetReturnPct: number | null;
    capitalWeightedNetReturnPct: number | null;
    sumModelledNetUsd: ExactUsd | null;
    profitFactor: number | null;
    profitFactorStatus: 'no_valued_trades' | 'no_observed_losses_ratio_undefined' | 'observed';
    realizedClosedPnlDrawdownUsd: number | null;
    drawdownBasis: string;
    medianHoldingMs: number | null;
    profitConcentration: {
        denominator: string;
        positiveUsd: number | null;
        largestWinnerShare: number | null;
        topThreeShare: number | null;
    };
    excludedLargestWinners: Record<1 | 3 | 5, {
        removed: string[];
        remainingValued: number;
        remainingUnknown: number;
        meanNetReturnPct: number | null;
        sumNetUsd: ExactUsd | null;
    }>;
    observedSizeBuckets: Record<'up_to_100' | 'over_100_to_500' | 'over_500', {
        positions: number;
        meanNetReturnPct: number | null;
        medianNetReturnPct: number | null;
    }>;
    sizeSensitivityBasis: string;
}
export interface WalletReport {
    version: 'wallet-intelligence-b/1';
    wallet: string;
    observedAt: number;
    start: number;
    synthetic: boolean;
    state: 'modelled_supplied_history' | 'incomplete_history';
    sourceConfidence: 'synthetic_test_only' | 'unverified_adapter';
    positions: Position[];
    coverage: {
        complete: boolean;
        inputTransactions: number;
        successfulTransactions: number;
        failedTransactions: number;
        closedAccountsObserved: number;
        [field: string]: unknown;
    };
    fees: {
        unit: 'NATIVE_SOL';
        decimals: 9;
        allTransactionFeeRaw: string;
        observedNetworkFeeRaw: string;
        unallocatedFeeRaw: string;
        unallocatedFeesUsd: ExactUsd | null;
        allocation: string;
        rentRefundsAreNotProfit: true;
        rentDepositedRaw: string | null;
        rentRefundedRaw: string | null;
    };
    quality: {
        version: 'wallet-quality-b/1';
        state: 'DESCRIPTIVE_ONLY';
        windows: Record<30 | 50 | 100, QualityWindow>;
        denominators: Record<string, number>;
        aggregateModelledRealizedLessUnallocatedFeesUsd: ExactUsd | null;
        aggregateIncludesPartialRealizations: true;
        unrealizedIsSeparate: true;
        confidence: 'synthetic_test_only' | 'unverified_adapter';
        predictiveEdge: 'NOT_ESTABLISHED';
        genuineValidatedPositions: 0;
    };
    limitations: string[];
    genuineValidatedPositions: 0;
    activate: false;
}
export interface WalletHold {
    version: 'wallet-intelligence-b/1';
    state: 'INSUFFICIENT EVIDENCE';
    reason: string;
    positions: [
    ];
    quality: null;
    genuineValidatedPositions: 0;
    activate: false;
}
export type WalletResult = WalletReport | WalletHold;
export interface MarketLayers {
    version: 'wave-layers-b/1';
    parent: import('../second-wave-v2/contract').IntelligenceOutput;
    observedAt?: number;
    mint?: string;
    pool?: string;
    quoteMint?: string;
    synthetic?: boolean;
    sourceConfidence?: string;
    state?: 'INSUFFICIENT EVIDENCE';
    launchLinkedDistribution: null | {
        state: 'UNKNOWN' | 'INACTIVE_IN_COVERED_WINDOW' | 'OBSERVED_SELLING';
        slowing: boolean | null;
        remainingInventory: unknown;
        exhaustionProven: false;
    };
    overallMarketSellers: null | {
        state: 'UNKNOWN' | 'POSSIBLE_SELL_PRESSURE_EXHAUSTION' | 'SELL_VOLUME_DECLINING' | 'ACTIVE_MARKET_SELLING' | 'NO_SELLS_IN_COVERED_WINDOW';
        scope: string;
        windows: Record<string, unknown>[];
        rawDecline: boolean;
        breadthDecline: boolean;
        usdDecline: boolean;
        fullMarketInventoryKnown: false;
        exhaustionProven: false;
    };
    independentAccumulation: unknown;
    largeHolderExits: {
        wallet: string;
        classification: string;
        cohort: string;
        openingRaw: string;
        endingRaw: string;
        retentionRatio: number | null;
        confirmedSoldRaw: string;
        transferredOutRaw: string;
        state: string;
        evidenceIds: string[];
    }[];
    mixedEvidence: boolean;
    conflicts: string[];
    genuineValidatedCases: 0;
    activate: false;
}
export interface ConvergenceReport {
    version: 'wallet-convergence-b/1';
    observedAt: number;
    synthetic: boolean;
    sourceConfidence: 'synthetic_test_only' | 'unverified_adapter';
    rows: {
        id: string;
        mint: string;
        role: 'entry' | 'control';
        outcome: 'win' | 'loss' | 'breakeven' | 'unknown';
        decisionAt: number;
        outcomeAfterDecision: boolean;
        completePeerCoverage: boolean;
        independentLookingWallets: string[];
        absentWallets: string[];
        observations: Record<string, unknown>[];
        [key: string]: unknown;
    }[];
    groups: Record<string, {
        cases: number;
        completePeerCases: number;
        meanObservedIndependentOverlap: number | null;
    }>;
    overlap: {
        a: string;
        b: string;
        sharedWallets: string[];
        observedJaccard: number | null;
        completeCoverage: boolean;
    }[];
    invalidWallets: string[];
    unmatchedControls: number;
    missingPeerObservations: number;
    finding: 'EXPLORATORY_ASSOCIATION_ONLY';
    genuineValidatedCases: 0;
    activate: false;
    limitations: string[];
}
export interface WaveWalletContext {
    version: 'wave-wallet-context-b/1';
    observedAt: number;
    layers: MarketLayers;
    expectedWallets: string[];
    wallets: { wallet: string; state: 'HISTORY_MISSING' | 'CUTOFF_OR_SOURCE_MARKER_MISMATCH' | 'HISTORY_INVALID' | 'MODELLED_ONLY'; report: WalletResult | null }[];
    unavailableWallets: number;
    predictiveScore: null;
    changesParentClassification: false;
    genuineValidatedPositions: 0;
    activate: false;
}
export interface ContextHold {
    version: 'wave-wallet-context-b/1';
    layers: MarketLayers;
    state: 'INSUFFICIENT EVIDENCE';
    reason: string;
    wallets: [];
    predictiveScore: null;
    changesParentClassification: false;
    genuineValidatedPositions: 0;
    activate: false;
}
