export type Status='VERIFIED_RPC_FINALIZED'|'SYNTHETIC';
export interface DistributionEntry {
 mint:string|null;requestedMint:string;transactionSignature:string;finalizedSlot:number;blockTimeUTC:string|null;
 instructionType:string;instructionIndex:string;movementIndex:string;
 sourceAccount:string;destinationAccount:string;asset:'SOL'|'WSOL';exactAmountBaseUnits:string;
 economicKind:'recipient-payout'|'creator-collection'|'donation-relay';
 recipientClassification:string;attributionScope:'mint-specific'|'creator-wide-unallocated';
 allocationBpsAtEvent:number|null;evidenceReferences:Record<string,unknown>[];verificationStatus:Status;
 balanceEvidence:Record<string,unknown>;
}
export interface DistributionHistoryV1 {
 version:'scout-distributions/1';mint:string;sourceType:'public-rpc'|'synthetic';generatedAt:string;
 state:'unavailable'|'partial'|'observed-window';ledger:DistributionEntry[];
 totalVerifiedDistributions:Record<string,string>|null;
 distributions24h:Record<string,unknown>;distributions7d:Record<string,unknown>;
 distributionCount:number|null;lastDistribution:Record<string,unknown>|null;
 lastDistributionAmount:Record<string,string>|null;lastDistributionOrdering:string;
 recipientBreakdown:Record<string,unknown>[];historicalAllocationChanges:Record<string,unknown>[];
 firstObservedDistribution:Record<string,unknown>|null;historyCoverage:{lifetimeComplete:false;[key:string]:unknown};
 missingEvidence:Record<string,unknown>[];beneficiaryReceipt:{status:'UNKNOWN';reason:string};
 interruptionAssessment:{status:'INSUFFICIENT_EVIDENCE';reason:string};
}
// Additive #305 response field only: distributionHistory?: DistributionHistoryV1.
// No change to Agent A's wrapped/sol/current claimability accounting.
