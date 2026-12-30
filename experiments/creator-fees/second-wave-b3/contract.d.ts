/** All clocks UTC milliseconds. Display-only evidence, never a source/trading grant. */
export type QuestionId = 'launchSelling' | 'sellableInventory' | 'independentLargeBuyers' | 'buyerBreadth' | 'walletHistory';
export type AnswerState = 'UNKNOWN' | 'INACTIVE_IN_COVERED_WINDOW' | 'INCREASING' | 'SLOWING' | 'NO_PERSISTENT_TREND' | 'TREND_UNKNOWN' | 'ZERO_IN_ATTRIBUTED_ACCOUNTS' | 'REMAINING_IN_ATTRIBUTED_ACCOUNTS' | 'OBSERVED_REPEAT_RETAINING_LARGE_BUYERS' | 'NOT_DEMONSTRATED' | 'NO_ELIGIBLE_ACCUMULATOR' | 'NO_OBSERVED_SELLING_TEST' | 'PASSES_OBSERVED_REMOVAL_TEST' | 'FRAGILE_OR_NOT_DEMONSTRATED' | 'NOT_ESTABLISHED';
export interface SourceClocks {
  latestReceiptAt: number | null;
  oldestSourceAt: number | null;
  latestSourceAt: number | null;
  unknownSourceClocks: number;
}
export interface Answer<T = Record<string, unknown>> {
  state: AnswerState;
  summary: string;
  metrics?: T;
  evidenceIds: string[];
  sourceClocks: SourceClocks;
  unknowns: string[];
  invalidationConditions: string[];
}
export interface RemovalCase {
  removedWallet: string | null;
  remainingRetainingWallets: number;
  remainingNetBoughtRaw: string | null;
  remainingRetainedRaw: string | null;
  againstMarketSellingRatio: number | null;
  againstLaunchSellingRatio: number | null;
  pass: boolean;
  state: 'UNKNOWN' | 'NO_OBSERVED_SELLING_TEST' | 'OBSERVED_ARITHMETIC_RESILIENCE' | 'NOT_RESILIENT_IN_OBSERVED_WINDOW';
}
export interface BreadthEvidence {
  complete: boolean;
  marketKnown: boolean;
  concentration: {
    denominator: string; denominatorRaw: string | null;
    largestBuyer: string | null; largestShare: number | null; topThreeShare: number | null;
    independentLookingRetainedDenominatorRaw: string | null; largestRetainedShare: number | null;
  };
  full: RemovalCase;
  removeLargest: RemovalCase | null;
  leaveOneWalletOut: RemovalCase[];
  priceLiquidityStable: boolean;
  survivalPrediction: false;
  limitation: string;
}
export interface DecisionReport {
  version: 'scout-decisions-b/1';
  state: 'SYNTHETIC_RESEARCH_ONLY' | 'INSUFFICIENT EVIDENCE';
  mint?: string; pool?: string; quoteMint?: string;
  observedAt: number | null;
  evaluatedAt: number | null;
  evidenceConfidence: 'synthetic_test_only' | 'unavailable';
  answers: Record<QuestionId, Answer>;
  researchWallets: string[];
  changesParentClassification?: false;
  combinedTradeRecommendation?: null;
  predictiveProbability?: null;
  genuineValidatedPositions: 0;
  genuineProspectiveSamples: 0;
  activate: false;
}
export interface DecisionCard {
  version: 'scout-decision-card/1';
  mode: 'SYNTHETIC' | 'UNAVAILABLE';
  observedAt?: number | null;
  evaluatedAt?: number | null;
  questions: {
    id: QuestionId; state: AnswerState; summary: string;
    sourceClocks: SourceClocks; unknowns: string[];
    invalidationConditions: string[];
    detailsKey: `answers.${QuestionId}`;
  }[];
  researchWallets?: string[];
  notice: string;
  genuineValidatedPositions: 0;
  activate: false;
}
