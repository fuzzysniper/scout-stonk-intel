import { createApi, previewConfig } from './api.mjs';
import { createService } from './engine.mjs';
import { sharedAdmission } from './admission.mjs';
// Provider, cache, firewall and environment are server-only. Never included in C's browser bundle.
const service = createService({ admit: sharedAdmission });
export default async function handler(req, res) {
  const config = previewConfig(process.env);
  if (config.ready && req.headers.host !== new URL(config.origin).host) {
    res.writeHead(403, { 'cache-control': 'no-store' }); return res.end();
  }
  const handle = createApi({ service, config });
  const url = (config.origin ?? 'https://source-off.invalid') + (req.url ?? '/');
  let result;
  try { result = await handle(new Request(url, { method: req.method, headers: req.headers })); }
  catch { result = new Response('{"error":"INVALID_REQUEST"}', { status: 400,
    headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } }); }
  res.writeHead(result.status, Object.fromEntries(result.headers));
  res.end(await result.text());
}
