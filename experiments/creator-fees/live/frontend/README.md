# SCOUT flagship frontend V1 — PR #304

Frontend-only follow-up to ORACLE head **ba60261a694d3b36499399ff1dc95683b09e5adf**. Related product/evidence principles: #149 and #274. Original offline prototype, REVIVAL #303, service acquisition, decoding, Host checks, throttle and credentials remain unchanged.

## Inspect before changing

Reviewed the existing live/index.html, lookup.mjs, server.mjs, lookup.test.mjs, live README, AGENTS.md and ORACLE's live/preview.png at the exact base. The screenshot showed a valid compact allocation result but kept the search form dominant and placed the bank-receipt distinction in the footer. This follow-up moves the allocation answer forward and the material limitation into the first result section.

ORACLE's earlier 44/44 Node tests and live Freenet observation are attributed to ORACLE at the base. They are not this follow-up's tests or a new live acceptance.

## Interaction

Home: Outlier sheep, Follow the fees, one large CA field, explicit Paste, one Check action, Try Freenet and read-only privacy disclosure. No input-triggered request, account, wallet, persistence or tracking.

Result: named beneficiary allocation or unidentified wallets; explicit creator administration; mixed allocation bar and recipient percentages; material RED/GRAY/STALE states; distinct vault balances, relay counter, processor net and beneficiary receipt unknown. Search collapses after a result. New search clears the prior result and ignores late responses. Recheck is explicit; expiry does not issue network requests.

Source mode is explicit:
- Service UI (../index.html) uses existing GET /lookup/:mint and X-Scout: inspect. Same loopback service, no backend changes.
- preview.html is a self-contained offline design review. Try Freenet loads the separately labeled founder-supplied Dec 28 reference. Manual other mints show unavailable; fictional examples are separate.
- service-test.html labels every result DEMO / SYNTHETIC, using the real frontend request/controller path with intercepted test transport. Never run it against a real source.
- Original ../../standalone.html and all original fixtures/tests remain untouched.

Local receipt: text copy, SVG download and canvas PNG export. No browser share API, auto-post, image-hosting API, external image rasterization or third-party contact. Clipboard denial provides a selectable textarea. PNG failure falls back to the same locally generated SVG. Exact mint, authority, timestamp, source mode, unknowns and stale status persist in exports.

## A/B adapter seam

model.mjs / contract.d.ts define fee-view/1 as a frontend projection of the existing unversioned lookup response. The adapter validates requested mint, positive slot, clocks, binding addresses, integral BPS, total 10000, no duplicates, beneficiary membership/allocation, string amounts and required authority state. No guessed field aliases; unexpected source-mode envelopes and unsupported required shapes fail closed. The decoder/service remains the authority for acquisition and chain validation.

The service supplies no verified token name or symbol, so FREENET is a disclosed known-example label, not fabricated metadata. Other mints use exact-address identity. It supplies no complete lifetime distribution ledger, so the metric says “Distributed · relay counter” with lifetime coverage unverified. The historical preview says “Distributed · reported.” Neither is relabeled as proven lifetime distributions.

422 cannot distinguish absent sharing from unsupported layout, failed provider or inconsistent evidence. The error explicitly preserves that ambiguity. A dedicated no-sharing design state is synthetic only, awaiting a typed A/B discriminant. The current contract carries no charity marketing claim, so no live contradiction is invented; the explicit contradictory-claim example is synthetic.

Processor settlement has a separate clock and is not bank receipt. Net USD and SOL counters are never divided, added or used to invent fees generated. Summed unclaimed SOL-equivalent is shown only if both same-response vault amounts are present; otherwise the known WSOL portion and missing total are explicit.

## Build and test (maintainer instructions; no founder terminal requested)

- node experiments/creator-fees/live/frontend/build.mjs --check
- node --test experiments/creator-fees/live/frontend/tests/unit.test.mjs experiments/creator-fees/live/frontend/tests/artifact.test.mjs
- node experiments/consumer-mvp/web/node_modules/@playwright/test/cli.js test --config experiments/creator-fees/live/frontend/playwright.config.mjs

Uses the existing Playwright/axe installation; no dependency or workflow changes. Browser suites intercept all HTTP traffic and never start the source server. Five projects: 320×740, 390×664, 390×844, 430×932 and 1280×900. Six browser scenarios per project (30 planned cases), including source-mode separation, loading/cancellation, error retry, stale updates with focus retention, keyboard, touch, 200% text, long names/addresses, axe, clipboard denial, actual PNG bytes and SVG fallback. Screenshot paths explicitly mark synthetic/reference examples.

## Evidence and limitations

See TEST-EVIDENCE.md. Executor startup failed in this task; browser, Node, typecheck/build, accessibility and screenshot results cannot be claimed. Static source inspection and pure V8 checks are reported separately. No new mobile screenshot has been fabricated or substituted with ORACLE's old capture.

Download preview.html for interactive offline review where local HTML execution is supported. iOS Files/Quick Look may not run JavaScript; actual iPhone local-file and download behavior are unverified. receipt-example-SYNTHETIC.svg/.txt is a generated local evidence example, not a browser screenshot or real observation.

No source calls, deployment, credentials, billing, SQL, production activation or wallet interactions occurred. No server/lookup/backend files changed. Vercel branch suppression is preserved.

Rollback: revert only this frontend follow-up commit. The preexisting server remains unchanged and the previous index is available in the parent; original offline prototype and REVIVAL are untouched.
