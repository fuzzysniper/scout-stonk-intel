# GENESIS read-only adapter and server pilot

Isolated work for #274. Keep Radar and deployed services unchanged. This directory has its own dependency lock. It does not require a connected wallet, database or credentials. It contains no transaction construction, signing, orders or scoring. The phone-only alternate build is a separate app with foreground timers. It does not connect to this server.

## Reproduce

Use Node 24 in this directory.

```sh
npm ci --ignore-scripts --no-audit --no-fund
npm test
node --test research/receipts/receipt.test.mjs
npm run build
npm run dev -- --hostname 127.0.0.1 -p 3128
```

The native development server accepts same-origin JSON requests at http://127.0.0.1:3128. Enter a public Pump mint. The server takes an initial sample and starts the workflow. The status route reads persisted samples without taking measurements. Close the page and reopen on the same origin to check progress while the local service stays running. The client only retains the last 20 run IDs and times. Clear removes the device list. Run IDs grant access inside this isolated preview. Do not share them. The workflow stores the mint, public market observations and timing. No app request logs or wallet identifiers are needed. Public providers see requests for the public mint.

Never connect this experiment to the production app. Git deployments are disabled for its branch. The HTTP gate accepts a hosted request only for an explicitly enabled Vercel Preview on its canonical host, with GENESIS_TRACKING=private-pilot. Verify Vercel access protection, cost authorization, run retention, an owner-only access boundary and an actual closed-screen checkpoint before enabling hosted use. No multi-user isolation, rate budget, cross-deployment storage guarantee or verified background service is asserted here.

## A to B

reviewed-adapter.sha256 pins the adapter and dependencies. Verify that file against an immutable commit. Export observe(mint, {signal, details, timeoutMs}) in adapter.mjs returns genesis/1 server evidence. Set details=false for a single finalized RPC. Otherwise exact-pair market context and one 30-action indexed window are requested in parallel. Scope is native SOL only on the reviewed Pump and canonical PumpSwap accounts. Missing and unrecognized layouts stay unknown. See [protocol pins and real transaction links](protocol-pins.md).

- mint, stage, pool, quoteMint specify the observed venue. PRE_BOND uses the curve as pool. An unresolved transition is MIGRATING or UNKNOWN. A later POST_BOND requires a separate baseline. A current post-bond observation cannot establish exact migration time.
- snapshot holds slot, bounded raw reserves, observedAt (UTC receipt time), account hashes and response hash. Neither a slot nor receipt time is a source timestamp. receivedAt is completion time across providers. sources retains independent timestamps and byte hashes. It does not assert provider rights or source freshness. Never auto-assign rights. No source approval follows from publishing this code.
- priceSol is a marginal reserve mark. priceVerified is false, sourceAt and graduation are null and quotes is empty. No price or flow has execution semantics. Never produce a hypothetical fill or net return from a mark. See [fee arithmetic review](fee-review.md).
- market holds optional DEX Screener data with no market cap fallback to FDV. flow holds Jupiter's latest bracketed time windows, indexed by exact market. It may be unavailable even when the pool is verified. A repeat address is not an independent whale. Raw wallet pages are not stored by the UI.
- B #330 expects genesis-normalized/1. These bytes require a separate decoder, provenance approval and admission review. Its existing 750 ms source cap cannot accommodate most cold probes. Keep B source activation off. Late or unproven data must remain missing or unscored. A repeated active check for the same mint, phase and market uses the existing workflow hook. Its original entry stays frozen.
- C #327 expects the #329 transport. The mobile harness here implements its own /api/check and /api/status endpoints and is not the final Radar integration. No changes to #326, #327, #329 or #330 are required to test locally.

## Public acceptance probes on January 1, 2027

These probes are excluded from performance evaluation. No profit, holder independence or fill claims follow from them.

- Public stage captures for both phases and their hashes are in protocol-pins.md. Real SDK arithmetic comparisons are offline.
- [Bounded receipt probe](research/receipts/aggregate.json) uses an unmodified copy of #326 at 24342e906a0a158804823179cf09439a88d9c6b4. Two smaller listings found no usable transactions. Of 100 listed signatures on the last query, 97 had failed. Three successful transactions were read and one matched the strict receipt checks. Two remain unknown. No HTTP 429 in these six calls. The final listing took 4,929 ms. This sample is too small to estimate an ongoing rate limit. The parser separates the payer from the recipient and establishes net token movement only. Run node research/receipts/probe.mjs to repeat the final query against the current pool.
- Local Next dev test with the browser absent. Initial reserve receipt took 4,248 ms. Workflow acceptance returned at about 7.9 seconds. The 15s checkpoint missed by 5 ms beyond its 5s tolerance. 30s, 60s, 3m and 5m were observed 4,838, 5,589, 4,211 and 4,376 ms after their targets respectively. The 5m slot was 488608711. This run preceded parallelizing index acquisition. Longer horizons have not been observed. See research/worker-smoke.json for the timing evidence.
- node probe.mjs MINT is an independent bounded transport probe for 0 through 300 seconds. It is not the durable worker. Do not confuse a direct probe or an indexing timestamp with an entry or a hosted follow-up.
