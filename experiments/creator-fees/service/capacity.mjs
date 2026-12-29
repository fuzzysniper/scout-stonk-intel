import { LIMITS, need } from './policy.mjs';
export function capacity(dailyLookups, assumedCacheHitRate = 0) {
  need(Number.isSafeInteger(dailyLookups) && dailyLookups > 0 && dailyLookups <= 10000 &&
    Number.isFinite(assumedCacheHitRate) && assumedCacheHitRate >= 0 && assumedCacheHitRate <= 1, 'INVALID_SCENARIO');
  const misses = Math.ceil(dailyLookups * (1 - assumedCacheHitRate));
  return { dailyLookups, assumedCacheHitRate, coldMisses: misses, measuredCacheHitRate: null,
    solanaRpcReadsUpperBound: 3 * misses, donateGetsUpperBound: 2 * misses,
    sharedAdmissionGets: dailyLookups, providerBytesUpperBound: 5 * misses * LIMITS.maxBytes,
    responseBytesUpperBound: dailyLookups * LIMITS.maxResponseBytes,
    theoreticalEvenlySpreadRequestsPerDay: 6 * 1440, fitsEvenSpreadRateOnly: dailyLookups <= 6 * 1440,
    continuousOperationApproved: false, previewWindowMaxMinutes: 30,
    providerUsdPerLookup: null, hostingAndFirewallUsdPerLookup: null, dailyUsd: null,
    chainTransactionFeeSol: '0', pricingBasis: 'No transaction submission; provider/hosting entitlements and usable quota unverified',
    caveat: 'Arithmetic bounds, not a load test, global concurrency proof or provider entitlement; public RPC unsuitable for production',
  };
}
