import { requireThat } from './core.mjs';

// Historical published limits recorded in the retained reviews, NOT today's entitlement.
export const HISTORICAL_LIMITS = Object.freeze({
  dexTokenPairsRequestsPerMinute: 300,
  jupiterTokenMetadataKeylessRequestsPerMinute: 30,
  jupiterTokenMetadataFreeKeyRequestsPerMinute: 60,
  heliusPublishedDeveloperCreditsPerCycle: 10_000_000,
  heliusPublishedDeveloperUsdPerMonth: 49,
  jupiterPublishedDeveloperUsdPerMonth: 25,
});
function integer(n, min, max, field) {
  requireThat(Number.isSafeInteger(n) && n >= min && n <= max, `PLAN_${field}`);
  return n;
}

/** Pure capacity sensitivity, not an acquisition plan or provider price quote. */
export function captureBudget({ trackedMints = 100, days = 116, signals = 1568,
  controlRolesPerSignal = 3, fullSecondary = true, requestsPerBundle = 4,
  hourlyBarRequestsPerMint = 1, universeRequests = null, responseByteCap = 262144,
  normalizedBytesPerMintHour = 2048 } = {}) {
  integer(trackedMints, 1, 100_000, 'MINTS'); integer(days, 1, 366, 'DAYS');
  integer(signals, 0, 100_000, 'SIGNALS'); integer(controlRolesPerSignal, 1, 3, 'CONTROLS');
  integer(requestsPerBundle, 1, 20, 'BUNDLE'); integer(hourlyBarRequestsPerMint, 1, 20, 'BARS');
  integer(responseByteCap, 1, 1_048_576, 'BYTES'); integer(normalizedBytesPerMintHour, 1, 1_048_576, 'NORMALIZED_BYTES');
  requireThat(typeof fullSecondary === 'boolean', 'PLAN_SCENARIOS');
  if (universeRequests !== null) integer(universeRequests, 0, 100_000_000, 'UNIVERSE');
  const hours = days * 24, mintHours = trackedMints * hours;
  const roleInstances = signals * (1 + controlRolesPerSignal);
  // 12 size x horizon scenarios + 2 delays + 2 slippage + 1 fee stress = 17.
  // Two sides per scenario; deliberately no savings assumed from shared quotes.
  const bundles = roleInstances * (fullSecondary ? 34 : 2);
  const metadataRequests = mintHours, barRequestsAssumption = mintHours * hourlyBarRequestsPerMint;
  const economicRequestsAssumption = bundles * requestsPerBundle;
  const subtotal = metadataRequests + barRequestsAssumption + economicRequestsAssumption;
  requireThat(Number.isSafeInteger(subtotal * responseByteCap) && Number.isSafeInteger(mintHours * normalizedBytesPerMintHour), 'PLAN_OVERFLOW');
  return { schema: 'revival-capacity-sensitivity/1', assumptions: { trackedMints, days, signals, controlRolesPerSignal,
      fullSecondary, requestsPerBundle, hourlyBarRequestsPerMint, responseByteCap, normalizedBytesPerMintHour },
    hours, mintHours, roleInstances, bundles, metadataRequests, barRequestsAssumption, economicRequestsAssumption,
    sampleCapacityIllustration: { assumedTrackedResidenceDays: 14, heldoutDays: 84,
      upperUniqueMintsWithInitialCohort: trackedMints * 7,
      minimumUniquePrimaryMints: signals * 2,
      canReachPrimaryEvenAtPerfectQualification: trackedMints * 7 >= signals * 2,
      warning: 'Steady turnover and full 14-day tracking are assumptions; neither signal rate nor achieved power is known.' },
    universeRequests, knownComponentsSubtotal: subtotal,
    totalRequests: null, componentTotalIncludingUniverse: universeRequests === null ? null : subtotal + universeRequests,
    completeBudget: false,
    rawBytesAtAssumedCapExcludingUnknowns: subtotal * responseByteCap,
    normalizedBytesAssumption: mintHours * normalizedBytesPerMintHour,
    boundaryCapacity: {
      // Two-minute data deadline, 50% planning headroom. Only metadata endpoint capacity.
      dexMetadataMintsAt50PercentHeadroom: HISTORICAL_LIMITS.dexTokenPairsRequestsPerMinute,
      dexMetadataFitsIllustration: trackedMints <= HISTORICAL_LIMITS.dexTokenPairsRequestsPerMinute,
      jupiterKeylessMetadataMintsAt50PercentHeadroom: HISTORICAL_LIMITS.jupiterTokenMetadataKeylessRequestsPerMinute,
      jupiterKeylessMetadataFitsIllustration: trackedMints <= HISTORICAL_LIMITS.jupiterTokenMetadataKeylessRequestsPerMinute,
      completedHourOrQuoteCapacityVerified: false },
    currentPriceUsd: null, incrementalCostUsd: null, currentRemainingQuota: null,
    sourceGo: false, activate: false, authorizedRequests: 0, genuineSampleCount: 0,
    exclusions: ['birth/graduation enumeration and pagination', 'archive/backfill qualification',
      'source-specific request/debit mappings', 'outage/failed attempt allowance',
      '48h cohort run-in and final 72h15m primary-scenario follow-up',
      'backups, indexes, immutable metadata, storage and egress costs'],
    warning: 'Volumes are explicit assumptions, not measured traffic; monetary cost remains unknown. Metadata limits do not qualify candle or executable-quote APIs.' };
}
