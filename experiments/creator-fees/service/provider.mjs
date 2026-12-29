import { createHash } from 'node:crypto';
import { strictJson } from '../../consumer-mvp/evidence/strict-json.ts';
import { isMint } from '../contract.mjs';
import { baseKeys, coinIdentity, relayKey, charityId, adapt } from './adapter.mjs';
import { RPC, DONATE, LIMITS, REASONS, need, ServiceError } from './policy.mjs';

const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const iso = ms => new Date(ms).toISOString();
export function createProvider({ fetchImpl = fetch, now = Date.now, onThrottle = () => {}, blocked = () => false } = {}) {
  // Only fixed operations exist. There is no caller-supplied URL, method, header or credential.
  return async function collect(mint, signal, deadline = Infinity) {
    need(isMint(mint), 'INVALID_MINT', 400);
    const receipts = [], raw = { accounts: null, rent: null, blockTime: null, coin: null, charity: null };
    let calls = 0, rpcCalls = 0, donateCalls = 0;
    async function read(operation, argument) {
      const rpc = ['accounts', 'rent', 'blockTime'].includes(operation);
      const started = now();
      const receipt = { operation, provider: rpc ? 'solana-public-mainnet' : 'donate.gg',
        requestedAt: iso(started), receivedAt: null, durationMs: null, state: 'unavailable', reason: null,
        responseSha256: null, bytes: 0, httpStatus: null, retryAfterSeconds: null };
      receipts.push(receipt);
      let url, options;
      if (rpc) {
        need(++rpcCalls <= LIMITS.maxRpc, 'CALL_BOUND');
        const method = { accounts: 'getMultipleAccounts', rent: 'getMinimumBalanceForRentExemption', blockTime: 'getBlockTime' }[operation];
        const params = operation === 'accounts' ? [argument, { encoding: 'base64', commitment: 'finalized' }] :
          operation === 'rent' ? [0, { commitment: 'finalized' }] : [argument];
        url = RPC; options = { method: 'POST', headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ jsonrpc: '2.0', id: operation, method, params }) };
      } else {
        need(['coin','charity'].includes(operation) && ++donateCalls <= LIMITS.maxDonate, 'CALL_BOUND');
        need(operation === 'coin' ? isMint(argument) : /^[0-9a-f-]{36}$/.test(argument), 'REQUEST_IDENTITY');
        url = DONATE + (operation === 'coin' ? `coins/101/${argument}?statsMode=net` : `charities/${argument}`);
        options = { method: 'GET' };
      }
      if (blocked(receipt.provider)) { receipt.reason = 'RATE_LIMITED'; return null; }
      if (signal.aborted || now() >= deadline) { receipt.reason = 'TIMEOUT'; return null; }
      need(++calls <= LIMITS.maxCalls, 'CALL_BOUND');
      const controller = new AbortController();
      const aborted = () => controller.abort(); signal.addEventListener('abort', aborted, { once: true });
      let timer, reader;
      const timeout = new Promise((_, reject) => {
        timer = setTimeout(() => { controller.abort(); reject(new ServiceError('TIMEOUT')); },
          rpc ? LIMITS.rpcTimeoutMs : LIMITS.donateTimeoutMs);
        controller.signal.addEventListener('abort', () => reject(new ServiceError('TIMEOUT')), { once: true });
      });
      try {
        const work = async () => {
          const res = await fetchImpl(url, { ...options, redirect: 'error', cache: 'no-store',
            credentials: 'omit', signal: controller.signal });
          receipt.httpStatus = res.status;
          reader = res.body?.getReader();
          if (!res.ok) {
            if ([401,403].includes(res.status)) onThrottle(receipt.provider, null);
            if (res.status === 429) {
              const h = res.headers.get('retry-after');
              const seconds = h && /^\d{1,8}$/.test(h) ? Number(h) :
                h && Number.isFinite(Date.parse(h)) ? Math.max(0, Math.ceil((Date.parse(h) - now()) / 1000)) : null;
              receipt.retryAfterSeconds = seconds;
              onThrottle(rpc ? 'solana-public-mainnet' : 'donate.gg', seconds);
            }
            throw new ServiceError(res.status === 429 ? 'RATE_LIMITED' : res.status === 404 ? 'NOT_FOUND' :
              [401,403].includes(res.status) ? 'DENIED' : 'HTTP_ERROR');
          }
          need(/^(application\/json|application\/[a-z0-9.+-]+\+json)(?:;|$)/i.test(res.headers.get('content-type') ?? ''), 'MALFORMED');
          const len = res.headers.get('content-length');
          need(len === null || (/^\d+$/.test(len) && Number(len) <= LIMITS.maxBytes), 'TOO_LARGE');
          need(reader, 'MALFORMED');
          const chunks = []; let bytes = 0;
          while (true) {
            const part = await reader.read(); if (part.done) break;
            bytes += part.value.byteLength; need(bytes <= LIMITS.maxBytes, 'TOO_LARGE'); chunks.push(part.value);
          }
          const body = Buffer.concat(chunks); receipt.bytes = bytes; receipt.responseSha256 = sha(body);
          const parsed = strictJson(new TextDecoder('utf-8', { fatal: true }).decode(body));
          need(parsed && typeof parsed === 'object' && !Array.isArray(parsed), 'MALFORMED');
          if (rpc) {
            need(parsed.jsonrpc === '2.0' && parsed.id === operation, 'MALFORMED');
            need(!Object.hasOwn(parsed, 'error') && Object.hasOwn(parsed, 'result'), 'RPC_ERROR');
          }
          receipt.state = 'received'; return rpc ? parsed.result : parsed;
        };
        return await Promise.race([work(), timeout]);
      } catch (error) {
        receipt.reason = REASONS.has(error.code) ? error.code : controller.signal.aborted ? 'TIMEOUT' :
          receipt.httpStatus === null ? 'UNAVAILABLE' : 'MALFORMED';
        return null;
      } finally {
        clearTimeout(timer); signal.removeEventListener('abort', aborted);
        controller.abort(); void reader?.cancel().catch(() => {});
        receipt.receivedAt = iso(now()); receipt.durationMs = Math.max(0, now() - started);
      }
    }
    raw.coin = await read('coin', mint);
    if (raw.coin && !coinIdentity(raw.coin, mint)) {
      raw.coin = null; receipts.at(-1).state = 'unavailable'; receipts.at(-1).reason = 'IDENTITY_MISMATCH';
    }
    const keys = baseKeys(mint);
    if (raw.coin) keys.push(relayKey(mint, raw.coin));
    const id = charityId(raw.coin);
    [raw.accounts, raw.rent, raw.charity] = await Promise.all([
      read('accounts', keys), read('rent'), id ? read('charity', id) : null,
    ]);
    const invalidate = operation => {
      const r = receipts.find(x => x.operation === operation);
      if (r?.state === 'received') { r.state = 'unavailable'; r.reason = 'MALFORMED'; }
    };
    if (raw.rent !== null && (!Number.isSafeInteger(raw.rent) || raw.rent <= 0)) { invalidate('rent'); raw.rent = null; }
    if (raw.accounts && (!Number.isSafeInteger(raw.accounts.context?.slot) || raw.accounts.context.slot <= 0 ||
      !Array.isArray(raw.accounts.value) || raw.accounts.value.length !== keys.length)) { invalidate('accounts'); raw.accounts = null; }
    if (Number.isSafeInteger(raw.accounts?.context?.slot) && raw.accounts.context.slot > 0)
      raw.blockTime = await read('blockTime', raw.accounts.context.slot);
    if (raw.blockTime !== null && (!Number.isSafeInteger(raw.blockTime) || raw.blockTime <= 0 || raw.blockTime * 1000 > now())) {
      invalidate('blockTime'); raw.blockTime = null;
    }
    let data = null, decodeReason = null;
    if (raw.accounts) {
      try { data = adapt(mint, raw); } catch { decodeReason = 'DECODE_UNSUPPORTED'; }
    }
    return { data, receipts, calls, decodeReason, completedAt: iso(now()) };
  };
}
