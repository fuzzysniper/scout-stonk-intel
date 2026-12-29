export const SERVICE = 'creator-fees-service/1';
export const DECODER = 'oracle-local-ba60261/1';
export const PROJECT = 'prj_OaA9snVrMUkpXuz6cMSKfSZ6fx5Q';
export const BRANCH = 'service/creator-fees-private-beta';
export const RPC = 'https://api.mainnet-beta.solana.com/';
export const DONATE = 'https://api.donate.gg/api/v2/';
export const LIMITS = Object.freeze({
  maxCalls: 5, maxRpc: 3, maxDonate: 2, maxBytes: 262144,
  rpcTimeoutMs: 4000, donateTimeoutMs: 2000, lookupTimeoutMs: 12000,
  maxConcurrent: 2, cacheEntries: 128, cacheTtlMs: 30000,
  maxSourceAgeMs: 120000, localRequestsPerMinute: 6,
  approvalMaxMs: 30 * 60000, maxResponseBytes: 32768,
});
export const REASONS = new Set(['TIMEOUT','UNAVAILABLE','DENIED','RATE_LIMITED','NOT_FOUND','HTTP_ERROR',
  'MALFORMED','TOO_LARGE','RPC_ERROR','NOT_REQUESTED','DECODE_UNSUPPORTED','IDENTITY_MISMATCH','SOURCE_OFF']);
export class ServiceError extends Error {
  constructor(code, status = 503) { super(code); this.code = code; this.status = status; }
}
export const need = (ok, code, status) => { if (!ok) throw new ServiceError(code, status); };
