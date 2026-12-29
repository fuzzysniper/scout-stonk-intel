import { isMint } from '../contract.mjs';
import { PROJECT, BRANCH, LIMITS, SERVICE } from './policy.mjs';
const headers = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'private, no-store',
  'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer', 'content-security-policy': "default-src 'none'; frame-ancestors 'none'" };
const response = (status, body) => new Response(JSON.stringify(body), { status, headers });
export function previewConfig(env = {}) {
  const from = Date.parse(env.CREATOR_FEES_APPROVED_FROM ?? ''), until = Date.parse(env.CREATOR_FEES_APPROVED_UNTIL ?? '');
  const host = env.VERCEL_URL;
  const ready = env.CREATOR_FEES_SOURCE_ENABLED === 'true' && env.NODE_ENV === 'production' && env.VERCEL === '1' && env.VERCEL_ENV === 'preview' &&
    env.VERCEL_PROJECT_ID === PROJECT && env.VERCEL_GIT_COMMIT_REF === BRANCH &&
    /^[0-9a-f]{40}$/.test(env.VERCEL_GIT_COMMIT_SHA ?? '') && env.CREATOR_FEES_APPROVED_SHA === env.VERCEL_GIT_COMMIT_SHA &&
    typeof host === 'string' && /^[a-z0-9-]+\.vercel\.app$/.test(host) &&
    /^dpl_[A-Za-z0-9]+$/.test(env.VERCEL_DEPLOYMENT_ID ?? '') &&
    /^[0-9a-f]{64}$/.test(env.CREATOR_FEES_PROTECTION_REVIEW_SHA256 ?? '') &&
    /^[0-9a-f]{64}$/.test(env.CREATOR_FEES_RATE_REVIEW_SHA256 ?? '') &&
    /^[0-9a-f]{64}$/.test(env.CREATOR_FEES_PROVIDER_PERMISSION_SHA256 ?? '') &&
    Number.isSafeInteger(from) && Number.isSafeInteger(until) && until > from && until - from <= LIMITS.approvalMaxMs;
  return { ready, origin: ready ? `https://${host}` : null, from, until,
    deployment: ready ? { id: env.VERCEL_DEPLOYMENT_ID, gitSha: env.VERCEL_GIT_COMMIT_SHA } : null };
}
export function createApi({ service, config, now = Date.now }) {
  return async function handle(request) {
    const time = now();
    if (!config.ready || time < config.from || time >= config.until)
      return response(503, { schema: SERVICE, error: 'SOURCE_OFF' });
    if (request.url.length > 256) return response(400, { error: 'INVALID_REQUEST' });
    let url; try { url = new URL(request.url); } catch { return response(400, { error: 'INVALID_REQUEST' }); }
    // These are CSRF/origin checks, NOT substitutes for upstream owner-only authentication.
    // Browsers may omit Origin on same-origin GET. The non-simple action header,
    // Fetch Metadata, exact host and no CORS still reject cross-origin browser reads.
    if (url.origin !== config.origin || request.headers.has('origin') && request.headers.get('origin') !== config.origin ||
      request.headers.get('sec-fetch-site') !== 'same-origin' || request.headers.get('x-scout-lookup') !== '1')
      return response(403, { error: 'ORIGIN_DENIED' });
    if (request.method !== 'GET' || request.headers.get('content-length') && request.headers.get('content-length') !== '0' ||
      request.headers.has('transfer-encoding')) return response(405, { error: 'METHOD_DENIED' });
    const mint = url.searchParams.get('mint');
    if (url.pathname !== '/api/creator-fees' || url.searchParams.size !== 1 || !isMint(mint))
      return response(400, { error: 'INVALID_MINT' });
    try {
      const result = await service.lookup(mint, request, { deadline: config.until });
      if (now() >= config.until) return response(503, { error: 'APPROVAL_EXPIRED' });
      const body = { ...result, deployment: config.deployment };
      if (Buffer.byteLength(JSON.stringify(body)) > LIMITS.maxResponseBytes) return response(503, { error: 'RESPONSE_BOUND' });
      return response(result.status === 'unavailable' ? 503 : 200, body);
    } catch (error) {
      const known = ['INVALID_MINT','LOCAL_RATE_LIMIT','SHARED_ADMISSION_DENIED','CAPACITY','CLOCK_HOLD','LOOKUP_UNAVAILABLE','APPROVAL_EXPIRED'];
      return response(known.includes(error.code) ? error.status : 503, { error: known.includes(error.code) ? error.code : 'UNAVAILABLE' });
    }
  };
}
