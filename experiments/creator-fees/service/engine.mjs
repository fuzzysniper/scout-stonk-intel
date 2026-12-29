import { isMint } from '../contract.mjs';
import { createProvider } from './provider.mjs';
import { SERVICE, LIMITS, need, ServiceError } from './policy.mjs';

/** Cache/coalescing/concurrency are explicitly per warm runtime, not distributed durability. */
export function createService({ fetchImpl, now = Date.now, admit = async () => false } = {}) {
  const cache = new Map(), inFlight = new Map(), cooldown = new Map();
  let active = 0, requests = [], highClock = 0, stopped = false;
  const collect = createProvider({ fetchImpl, now,
    blocked: provider => (cooldown.get(provider) ?? 0) > now(),
    onThrottle: (provider, seconds) => cooldown.set(provider, seconds === null ? Infinity : now() + Math.max(1, seconds) * 1000),
  });
  function clock() {
    const t = now(); if (!Number.isSafeInteger(t) || t < highClock) stopped = true;
    highClock = Math.max(highClock, t); need(!stopped, 'CLOCK_HOLD'); return t;
  }
  function envelope(mint, value, cacheState) {
    const t = clock(), captured = Date.parse(value.completedAt), expires = captured + LIMITS.cacheTtlMs;
    const account = value.receipts.find(r => r.operation === 'accounts');
    const blockTime = value.data?.blockchain?.blockTime ?? null;
    const sourceMs = blockTime === null ? null : Date.parse(blockTime);
    const sourceStale = sourceMs !== null && (!Number.isFinite(sourceMs) || sourceMs > t || t - sourceMs > LIMITS.maxSourceAgeMs);
    const received = value.receipts.filter(r => r.state === 'received').length;
    const status = !value.data ? 'unavailable' : value.receipts.some(r => r.state !== 'received') ||
      !value.data.donate.beneficiary || value.data.blockchain.blockTime === null ||
      value.data.blockchain.nativeClaimableSol === null || value.data.blockchain.wrappedClaimableWsol === null ? 'partial' : 'available';
    const result = { schema: SERVICE, mint, status, data: value.data,
      asOf: new Date(t).toISOString(), fetchedAt: value.completedAt, expiresAt: new Date(expires).toISOString(),
      cache: { state: cacheState, ageMs: t - captured, scope: 'warm_runtime_only' },
      sources: {
        blockchain: { state: value.data ? sourceStale ? 'stale' : sourceMs === null ? 'freshness_unknown' : 'received' : 'unavailable',
          sourceTime: blockTime, slot: value.data?.blockchain?.slot ?? null,
          receivedAt: account?.receivedAt ?? null, reason: value.decodeReason ?? account?.reason ?? null },
        donate: { state: value.receipts.find(r => r.operation === 'coin')?.state ?? 'unavailable',
          sourceTime: null, freshness: 'provider_state_clock_unavailable', attribution: 'provider_reported_not_bank_confirmation' },
      },
      receipts: value.receipts, requestCount: value.calls, receivedSources: received,
      limits: { noRetries: true, maxCalls: LIMITS.maxCalls, partialSourceFailuresIndependent: true },
      warning: 'Current supported V2 evidence only; no historical fixture fallback, lifetime coverage or bank receipt claim',
    };
    need(Buffer.byteLength(JSON.stringify(result)) <= LIMITS.maxResponseBytes, 'RESPONSE_BOUND');
    return structuredClone(result);
  }
  async function lookup(mint, context, { deadline = Infinity } = {}) {
    need(isMint(mint), 'INVALID_MINT', 400);
    const t = clock();
    need(t < deadline, 'APPROVAL_EXPIRED');
    requests = requests.filter(x => t - x < 60000);
    need(requests.length < LIMITS.localRequestsPerMinute, 'LOCAL_RATE_LIMIT', 429); requests.push(t);
    // Mandatory host-wide admission even for cache hits. An exception or uncertain result denies.
    let permitted = false; try { permitted = await admit(context); } catch { /* fail closed */ }
    need(permitted === true, 'SHARED_ADMISSION_DENIED', 503); need(clock() < deadline, 'APPROVAL_EXPIRED');
    const saved = cache.get(mint);
    if (saved && now() - Date.parse(saved.completedAt) < LIMITS.cacheTtlMs) return envelope(mint, saved, 'hit');
    cache.delete(mint);
    if (inFlight.has(mint)) return envelope(mint, await inFlight.get(mint), 'coalesced');
    need(active < LIMITS.maxConcurrent, 'CAPACITY', 429);
    active++;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), Math.min(LIMITS.lookupTimeoutMs, deadline - clock()));
    const work = collect(mint, controller.signal, deadline).then(value => {
      clock();
      // Cache only decoded chain evidence. Error responses never become historical successes.
      if (value.data) {
        if (cache.size >= LIMITS.cacheEntries) cache.delete(cache.keys().next().value);
        cache.set(mint, value);
      }
      return value;
    }).catch(() => { throw new ServiceError('LOOKUP_UNAVAILABLE'); }).finally(() => {
      clearTimeout(timer); controller.abort(); active--; inFlight.delete(mint);
    });
    inFlight.set(mint, work);
    return envelope(mint, await work, 'miss');
  }
  return Object.freeze({ lookup });
}
