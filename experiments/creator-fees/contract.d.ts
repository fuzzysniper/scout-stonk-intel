export type ClaimStatus = 'VERIFIED'|'CONTRADICTED'|'UNKNOWN'|'STALE';
export type SourceType = 'synthetic'|'supplied-reference'; // No live ingestion in V0.
export interface ReceiptV01 {
 id:string; sourceType:SourceType; reference:string;
 observedAt:string|null; precision:'date'|'second'|'unknown'; slot:string|null;
 expiresAt:string|null; stale:boolean; scope:string;
 observations:Record<string,unknown>; account:string|null; transaction:string|null;
}
export interface ClaimV01 {
 id:string; text:string; relation:'supports'|'contradicts'|'unknown';
 receiptIds:string[]; limit:string;
}
export interface AmountV01 {
 label:string; value:string|null; // unsigned integer base units; never floating point
 unit:'SOL'|'WSOL'|'USD'|'count'; receiptIds:string[]; note:string;
}
export interface CreatorFeeEvidenceV01 {
 version:'creator-fees/0.1'; mode:SourceType; name:string; mint:string;
 headline:string; subhead:string; qualification:string; catch:string; missing:string;
 receipts:ReceiptV01[]; claims:ClaimV01[]; metrics:AmountV01[];
 lastDistribution:string|null; asOf:string;
}
