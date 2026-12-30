/** Versioned B output; observations, coverage and evidence confidence are independent. */
export type IntelligenceState = 'ACTIVE DISTRIBUTION' | 'ABSORBING SUPPLY' | 'DISTRIBUTION SLOWING' | 'POSSIBLE EXHAUSTION' | 'INDEPENDENT ACCUMULATION' | 'EXPANSION' | 'FAILED RECOVERY' | 'INSUFFICIENT EVIDENCE';
export type WindowName = '5m' | '15m' | '1h' | '4h' | '24h';
export type Raw = string;
export interface DistributionWindow {
    start: number;
    end: number;
    complete: boolean;
    attributionComplete: boolean;
    state: 'observed' | 'incomplete';
    observedGrossSoldRaw: Raw;
    grossSoldRaw: Raw | null;
    netSoldRaw: Raw | null;
    linkedBoughtRaw: Raw | null;
    usdProceeds: number | null;
    pricedSellInstructions: number;
    sellInstructions: number;
    distributionTransactions: number | null;
    transactionsPerHour: number | null;
    grossSupplyFraction: number | null;
    grossStartingInventoryFraction: number | null;
    startingControlledRaw: Raw | null;
    remainingControlledRaw: Raw | null;
    marketUsd: number | null;
    marketBuyUsd: number | null;
    marketBuyers: number | null;
    distributionShareOfMarketUsd: number | null;
    inventoryRunwayMs: number | null;
    runwayReason: string;
    sellerConcentration: {
        coveredSellers: number;
        largestRaw: Raw | null;
        largestShare: number | null;
        topThreeShare: number | null;
        denominatorRaw: Raw | null;
    };
    evidenceIds: string[];
    scope: string;
}
export interface IntelligenceOutput {
    version: 'wave-intelligence/2';
    mint?: string;
    pool?: string;
    quoteMint?: string;
    baseDecimals?: number;
    quoteDecimals?: number;
    synthetic?: boolean;
    primaryState: IntelligenceState;
    secondaryStates: IntelligenceState[];
    distributionVelocity: Partial<Record<WindowName, DistributionWindow>>;
    distributionTrend: null | {
        windows: DistributionWindow[];
        slowing: boolean;
        lowRemainingVerifiedSellableInventory: boolean;
        accelerationRatios: (number | null)[] | null;
        demandCollapse: boolean;
        interpretation: string;
    };
    remainingInventory: null | {
        asOf: number;
        raw: Raw | null;
        verifiedSellableRaw: Raw | null;
        accounts: Record<string, unknown>[];
        reconciliationIssues: string[];
        scope: string;
        denominatorSupplyRaw: Raw;
    };
    independentAccumulation: null | {
        state: 'observed' | 'incomplete';
        supported: boolean;
        netBoughtRaw: Raw | null;
        observedFundingClusters: number | null;
        unlinkedDistinctFundingClusters: number | null;
        repeatRetainingBuyers: number;
        selected: Record<string, unknown>[];
        excluded: Record<string, unknown>[];
        [metric: string]: unknown;
    };
    whaleRetention: null | {
        anchorAt: number | null;
        asOf: number;
        rows: Record<string, unknown>[];
        holderGrowth: Record<string, unknown> | null;
        warning: string;
    };
    absorptionEvidence: null | {
        supported: boolean;
        windowStart: number;
        windowEnd: number;
        priceReturnPct: number | null;
        liquidityRatio: number | null;
        independentNetBoughtRaw: Raw | null;
        linkedGrossSoldRaw: Raw | null;
        tokenAbsorptionRatio: number | null;
        priceResponseIsCausal: false;
        [metric: string]: unknown;
    };
    signalReasons: string[];
    invalidationConditions: Record<string, unknown>[];
    dataCoverage: {
        valid: boolean;
        gaps: string[];
        [metric: string]: unknown;
    };
    evidenceConfidence: {
        state: 'insufficient' | 'synthetic_test_only' | 'supplied_unverified_adapter' | 'genuine_provider_context_only';
        probability: null;
        [field: string]: unknown;
    };
    observedAt: number | null;
    evidence?: Record<string, unknown>[];
    activate: false;
    genuineProspectiveSamples: 0;
    limitations: string[];
}
