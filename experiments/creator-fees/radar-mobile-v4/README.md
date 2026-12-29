# SCOUT Radar V4 — Agent C

Dependent on exact #313 `32ecc9a775326cea5376e8b3a378cad418ab32e4`. Related research #149 / #274; #312 and #314 inspected. Proposed isolated path **/scout-v4/**; no existing page is replaced.

## Product
- RADAR: compact state, source freshness, observed drawdown, repeat accumulation and comparable sell-volume change. Unknown stays unknown. Existing discovery sources/thresholds remain unchanged. State/freshness grouping is presentation order, not a predictive score or investment rank.
- INVESTIGATE: any valid Solana CA or supported Pump link, including below discovery thresholds. Original market, wallet and fee details retained. Wave findings, invalidation and transaction receipts are progressive disclosures.
- WATCHLIST: explicit user Watch actions save bounded first/latest market checkpoints and state transitions on this device. Forty mints maximum; eight transitions per mint. No background polling. Missing from the loaded discovery list does not mean sold, dead or unsafe.
- Performance remains a secondary destination. V1/browser imports and B V2 reports preserved.

Download review.html for a self-contained offline review. Default genuine state is empty. Synthetic examples carry a persistent DEMO / SYNTHETIC label, have fictional identities and cannot enter genuine device lists. The HTML has connect-src none. No login/wallet in the UI; hosted APIs still require existing Vercel Preview protection.

## Implementation boundaries
Only C's new public/scout-v4/, radar-mobile-v4/ and api/wave.js, isolated CI and new-branch Vercel suppression are changed. The new function alone receives a 30s maxDuration; existing function settings are preserved. No A wave-source, B wave-score, existing API, V3 frontend, root dependency or production runtime is edited.

wave.js calls collectWave({mint,now}), then evaluateWave(snapshot,[]). It has exact Preview Host/Origin and X-Scout restrictions, one mint only, two unresolved operations maximum per instance, 10s per-mint cooldown, 25s response deadline and 1MiB serialized result cap. Timed-out work continues holding capacity until it settles; no retry. Missing/incompatible modules return 503, never sample data. This is not a distributed rate budget or a replacement for source admission.

A/B wave modules were not published at initial implementation. C does not invent them or claim actual integrated compatibility. See INTEGRATION.md for the exact provisional nested display fields and acceptance requirements. No source acquisition is activated here.

## Review and tests
The Cloud executor is unavailable. Credential-free GitHub Actions is used for actual Node, Chromium, axe and build execution. Read the PR's exact-head conclusions; a prepared test is not a passing result.
Tests cover five sizes: 320×740, 390×664, 390×844, 430×932, 1280×900. Original V3 Node/client/B compatibility and browser suites are rerun without editing their assertions. V4 replaces the V3 branch-specific scope test with a stricter exact-#313 no-existing-file-change scope check.

No new dependencies. Existing locked browser tools only.

## Product critique
The six primary measurements are the useful limit for a compact card. Additional wallet ratios belong in receipts. The existing discovery V1/V2 distinction remains in Refine, not a mandatory choice. An incomplete source contract is a product limitation and must remain visible; attractive labels cannot resolve it.

## Rollback
Do not deploy this draft. After separately approved future integration, removing only /scout-v4/ and /api/wave returns users to unchanged V3. Preserve old device logs. Clear only the V4 namespaces when the owner chooses. No merge or hosted activation is authorized.
