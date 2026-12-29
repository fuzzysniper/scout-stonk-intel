/** Server-only platform gate. No development shortcut or unconfigured-rule success. */
export async function sharedAdmission(request, { env = process.env, check } = {}) {
  if (env.NODE_ENV !== 'production' || env.VERCEL_ENV !== 'preview' ||
    !/^[a-z0-9-]+\.vercel\.app$/.test(env.VERCEL_URL ?? '') ||
    request.headers.get('host') !== env.VERCEL_URL || new URL(request.url).host !== env.VERCEL_URL ||
    env.PUBLIC_VERCEL_FIREWALL_PATH_PREFIX || env.NEXT_PUBLIC_VERCEL_FIREWALL_PATH_PREFIX) return false;
  try {
    const fn = check ?? (await import('@vercel/firewall')).checkRateLimit;
    // SDK sends only to this exact verified host; cookie remains server-to-same-host.
    const headers = new Headers({ host: env.VERCEL_URL });
    if (request.headers.has('cookie')) headers.set('cookie', request.headers.get('cookie'));
    const result = await fn('creator-fees-private-six-per-minute', {
      headers, timeout: 1000, rateLimitKey: 'creator-fees-private-beta-v1-global',
    });
    return result?.rateLimited === false && !Object.hasOwn(result, 'error') && Object.keys(result).length === 1;
  } catch { return false; }
}
