/** Offline REVIVAL B -> Agent C. No factual claims may be inferred from synthetic output. */
export type ResearchState = 'INSUFFICIENT EVIDENCE' | 'NO DEMONSTRATED EDGE'
  | 'PROMISING — REQUIRES PROSPECTIVE VALIDATION' | 'REPLICATED UNDER DECLARED CONDITIONS';
export type SourceKind = 'synthetic' | 'retained';
export interface SourceClockV1 {
  kind: SourceKind;
  id: string;
  payloadHash: string;
  /** UTC milliseconds. Slot/block time is not a substitute. */
  observedAt: number;
  receivedAt: number;
  availableAt: number;
  rights: { analysis: true; retention: true; derivatives: true; reference: string };
}
export interface HourBarV1 {
  mint: string; pool: string; quoteMint: string;
  start: number; end: number; complete: true; revision: 0;
  volumeUsd: number; openUsd: number; closeUsd: number;
  evidence: SourceClockV1;
}
/** Independent adapter input, NOT an assertion of compatibility with unpublished A code. */
export interface EvaluationSnapshotV1 {
  schema: 'revival-evaluation-snapshot/1';
  chain: 'solana-mainnet'; mint: string; pool: string; quoteMint: string;
  origin: 'pump.fun'; graduated: true; canonicalPoolVerified: true;
  capBasis: 'circulating_market_cap'; capUsd: number; priorPeakUsd: number; liquidityUsd: number;
  mintedAt: number; peakAt: number; peakKnownAt: number; hourEnd: number; evaluatedAt: number;
  historyFromGenesis: true; bars: HourBarV1[]; evidence: SourceClockV1;
  solSevenDayReturn?: number; solRegimeEvidence?: SourceClockV1;
}
export interface ExecutableObservationV1 {
  mint: string; pool: string; quoteMint: string; side: 'buy' | 'sell';
  /** First availability/executable observation clock, never candle close. */
  at: number; evidence: SourceClockV1;
  kind: 'quote' | 'failed'; poolType: 'constant-product'; restrictionsChecked: true;
  transferFeeBps: 0; reserveToken: string; reserveQuote: string; feeBps: number;
  solUsdMicros: string; conversionCostBps: number; txFeeLamports: string;
  costComponents: { base: string; priority: string; accountCreation: string; other: string };
  exitFeeReserveLamports: string;
  conversionEvidence: { executable: true; direction: 'usd-to-sol' | 'sol-to-usd'; source: SourceClockV1 };
  quote?: { simulationPassed: true; inputAtoms: string; outputAtoms: string; minOutputAtoms: string; validUntil: number };
  failure?: 'confirmed-unfillable' | 'confirmed-liquidity-removed'; failureConfirmed?: true;
  failureRefundConversion?: { executable: true; direction: 'sol-to-usd'; source: SourceClockV1;
    solUsdMicros: string; feeBps: number; transactionFeeLamports: string };
}
export type TradeState = 'CLOSED' | 'ENTRY_FAILED' | 'EXIT_FAILED' | 'ENTRY_INVALID' | 'EXIT_INVALID'
  | 'ENTRY_MISSING' | 'EXIT_MISSING' | 'ENTRY_CENSORED' | 'EXIT_CENSORED';
export interface TradeResultV1 {
  mint: string; pool: string; state: TradeState; sourceKind: SourceKind;
  sizeUsd: 25 | 100 | 500; horizonHours: 1 | 6 | 24 | 72;
  detectedAt: number; entryAt: number | null; exitAt: number | null;
  netReturn: number | null; lowerBound: number; upperBound: number | null;
  receiptHashes: string[]; executionBasis: string; reason: string | null;
}
export interface ResearchMetricsV1 {
  attempts: number; resolved: number; unknown: number; counts: Record<string, number>;
  meanNet: number | null; medianNet: number | null; p05: number | null; cvar05: number | null;
  winRate: number | null; expectancy: number | null; exitability: number | null;
  top1PositiveContribution: number | null; top5PositiveContribution: number | null;
  leaveTop1Mean: number | null; leaveTop5Mean: number | null;
  fullLossSensitivityMean: number | null; upperMeanBound: number | null;
  missingEntryCashSensitivityMean: number | null; denominator: string; intervalMeaning: string;
}
/** C: lead with state, genuineSampleCount, coverage and unknown. Fold details; no recommendation. */
export interface ResearchReportV1 {
  schema: 'revival-research-report/1'; protocolDigest: string; datasetId: string;
  state: ResearchState; synthetic: boolean; genuineSampleCount: number; suppliedAttempts: number;
  sourceGo: false; activate: false; headline: string; economicFeasibility: string;
  coverage: { suppliedEvaluations: number; accepted: number; invalid: number; firstSignals: number;
    universeCoverage: number | null; warning: string };
  summary: ResearchMetricsV1;
  inference: { pairs: number; resolvedPairs: number; unresolvedPairs: number; weeks: number;
    meanDifference: number | null; medianDifference: number | null; ci95: [number, number] | null;
    leaveTop1Difference: number | null; leaveTop5Difference: number | null;
    regimeMeans: Record<string, { count: number; mean: number | null }>;
    uncertainty: string; missingBound: string | null };
  limitations: string[]; falsifiers: string[];
}
