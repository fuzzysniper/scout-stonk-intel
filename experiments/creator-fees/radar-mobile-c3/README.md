# SCOUT C3 — compact mobile components

Parent #318: `f689c4d4ebe59e4c1544f0675fc11118474fc582`. B #320: `3e84e9dcf859fec39d146a328c5df4501ec8f8cb`. B #319 compatibility: `10502e3a5168be5f6408235b49024c31933f634d`.

One Scan button, one optional CA input, five source-ordered results maximum. Track is explicitly tab-only, capped at forty, with separate synthetic and real maps. Details expands in place. Original /scout-forensics, A/B implementations, quick-view work, runtime and prior protected Preview remain untouched.

## Review
Download/open `review.html`: self-contained, no dependency installation, connection CSP disabled, no acquisition. Default research state empty. More & review tools → Offline examples reveals an actual B engine fixture under a persistent DEMO / SYNTHETIC banner. The example and market counts are fictional, not WOFL or DIDI evidence. Technical details, report import and exact addresses are secondary. This is not hosted acceptance.

New optional static route: `/scout-mobile-c3/`. Publication is deployment-suppressed in both Vercel configs. No deployment, merge, production edits, provider calls or activation included.

## Reusable seam
- `adapter.mjs`: `adaptConsumer(packet,mint,now,{synthetic})` → `scout-mobile-consumer/1`.
- Actual accepted B inputs: `wave-intelligence/2`, `wave-layers-b/1`, `wave-wallet-context-b/1`. The original C2 #319 adapter is reused unchanged. Actual B implementations/fixtures are pinned by Git blob hashes in tests; no guessed A schema.
- `components.mjs`: `resultCard(item,{now,synthetic,tracked})` / `emptyState(kind)`. HTML escapes all supplied strings.
- `app.mjs`: isolated controller using the unchanged bounded C2 client. Same-origin explicit GET only; no new route/provider. Epoch cancellation plus transport idle barrier, no automatic retry. At most 1 Radar + 10 enrichment reads per scan; manual lookup up to 5 existing reads. Page-wide client limits remain 40 reads / 10 MiB / two concurrent reads.
- Existing market response gives 5m buy/sell **transaction counts**. B's 15m windows do not become 5m flow, and zero is distinct from unavailable.
- B2 is additive and source-unverified for genuine input. All genuine seller/buyer/inventory conclusions remain unknown until A authentication is reviewed. Missing history is not a zero return or insider label.
- Local report files <=1 MB, memory only. Explicit synthetic markers cannot cross into genuine mode. Stale reports lose current conclusions, with original clocks and receipts accessible.

## Private integration after separate review
1. Preserve both branch false flags and existing protected Preview; do not deploy this draft.
2. Import the component/adapter into the parent's chosen view, or separately review the new optional static route. No backend change required here.
3. Existing market/wallet/fee paths can supply their current contracts. Deliver B320 output directly to the adapter only after its producer is actually connected; current endpoints do not automatically emit B320.
4. Pin A's genuine source contract and run exact A → B → C adversarial acceptance before any genuine conclusion promotion. This draft deliberately cannot lift that HOLD.
5. Inspect provider attribution and clocks, expiry, malformed inputs, arbitrary CA, no-data and source-OFF behavior. Separate owner approval is required for any hosted/live acceptance.

## Critique / limitations
One input replaces navigation and filters; no numeric score, new ranking or inferred timing claim. The compact page omits performance analytics from the primary flow; the original research view remains linked. Five results are source order, not predictive quality. Track is not persistence/background monitoring. No supported native iPhone execution in this failed cloud environment; Chromium/WebKit automation is CI evidence, not a physical device test. Screenshot comparisons use explicitly labeled synthetic scenarios with different engine inputs; they prove hierarchy/layout, not economic equivalence. Images without an approved supplied logo show an initial, not an invented token mark.

## Validation
CI checks the exact draft head, source scope, immutable B blobs, actual B319/B320 pipeline, adversarial states, API boundaries, reproducible standalone build, root typecheck/lint/optimized guarded build. Browser projects: 320, 375×664, 390×664/844, 430, desktop1280; WebKit375×664/390×664/430. Focus, touch, 200% text, axe, rapid switching, exact WOFL/DIDI offline inputs, no automatic/external requests. Original C2/V4/V3 behavior assertions are retained. Exact results and screenshots will be linked on the PR after execution.

Rollback: discard draft; no installed surface changes.
