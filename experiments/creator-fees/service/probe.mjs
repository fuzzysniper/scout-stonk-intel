// Separate manually invoked development check. Never imported by server/build/CI.
import { performance } from 'node:perf_hooks';
import { FREENET } from '../contract.mjs';
import { createProvider } from './provider.mjs';
if (process.argv.slice(2).join(' ') !== '--authorized-freenet-once') throw Error('EXPLICIT_ONE_LOOKUP_REQUIRED');
const controller = new AbortController(), timeout = setTimeout(() => controller.abort(), 12000);
const start = performance.now();
try {
  const r = await createProvider()(FREENET, controller.signal);
  console.log(JSON.stringify({ synthetic: false, mint: FREENET, decoded: r.data !== null,
    slot: r.data?.blockchain.slot ?? null, completedAt: r.completedAt,
    latencyMs: performance.now() - start, calls: r.calls, receipts: r.receipts,
    sourceGo: false, hostedActivation: false }, null, 2));
} finally { clearTimeout(timeout); controller.abort(); }
