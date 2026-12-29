/** B transport envelope. A's eventual normalized evidence contract is NOT asserted. */
export interface CreatorFeeReceiptV1 {
  operation: 'coin' | 'charity' | 'accounts' | 'rent' | 'blockTime';
  provider: 'solana-public-mainnet' | 'donate.gg';
  requestedAt: string; receivedAt: string | null; durationMs: number | null;
  state: 'received' | 'unavailable'; reason: string | null;
  responseSha256: string | null; bytes: number; httpStatus: number | null;
  retryAfterSeconds: number | null;
}
export interface CreatorFeeServiceV1 {
  schema: 'creator-fees-service/1'; mint: string;
  deployment?: { id: string; gitSha: string } | null;
  status: 'available' | 'partial' | 'unavailable';
  data: null | {
    decoder: 'oracle-local-ba60261/1'; normalizedContract: 'PENDING_A_EXACT_CONTRACT';
    blockchain: {
      mint: string; slot: number; commitment: 'finalized'; blockTime: string | null;
      recipients: { address: string; bps: number }[]; adminRevoked: boolean;
      nativeClaimableSol: string | null; wrappedClaimableWsol: string | null;
      relay: null | { address: string; configuration: string; allocationBps: number;
        distributedSolCounter: string | null; lastEventAt: string }; scope: string;
    };
    donate: {
      attribution: 'donate.gg_provider_reported'; chainBinding: 'matched_current_relay' | 'unverified';
      beneficiary: null | { id: string | null; name: string | null; registration: string | null };
      reportedNetSettledUsd: string | null; reportedSettlementCount: number | null;
      bankReceiptVerified: false; endorsementVerified: false; sourceGeneratedAt: null;
    };
  };
  asOf: string; fetchedAt: string; expiresAt: string;
  cache: { state: 'miss' | 'hit' | 'coalesced'; ageMs: number; scope: 'warm_runtime_only' };
  sources: {
    blockchain: { state: 'received' | 'stale' | 'freshness_unknown' | 'unavailable'; sourceTime: string | null;
      slot: number | null; receivedAt: string | null; reason: string | null };
    donate: { state: 'received' | 'unavailable'; sourceTime: null;
      freshness: 'provider_state_clock_unavailable'; attribution: 'provider_reported_not_bank_confirmation' };
  };
  receipts: CreatorFeeReceiptV1[]; requestCount: number; receivedSources: number;
  limits: { noRetries: true; maxCalls: 5; partialSourceFailuresIndependent: true }; warning: string;
}
