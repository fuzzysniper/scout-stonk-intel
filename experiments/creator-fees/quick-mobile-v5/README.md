
# SCOUT V5 — Quick Check mobile integration

Same private route: `/scout-mobile-c3/`. Three primary tabs: RADAR, CHECK, TRACKING.
Parent #324 `b7bb5b0f41024c80e2fe3a7a67577e945fdd0fba` includes C #321 `df4883f2f2a6402954d67a7717c581da16d6895c`.
B #325 is pinned exactly at `8ac6eaaf81abf27aa96bdd2f477f7c3cdfced17c`.
No source, collector, database, workflow activation or installed Preview changes.

## Behavior
CHECK starts a bounded read 400 ms after a valid CA is pasted/typed. Keyboard Enter and explicit refresh remain available. Clipboard refusal leaves native Paste usable. Input edits and tab switches cancel pending work; older responses cannot replace a newer mint. Existing same-origin client budgets, two-read concurrency, ten-second cooldown, 35-second timeout and no automatic retry remain unchanged. Shared URL mints only prefill; no query on page load.

Market identity, fees, wallet observations and pool flow use the existing protected endpoints. B's pure `classify` prefix is copied byte-for-byte from its reviewed `quick/1` implementation, with provenance tests; B acquisition and SQL code are never shipped to the browser. A's exact `measure` implementation is exercised in tests. The original C3 compatibility adapter, C2/V4/V3 routes and all API code stay unchanged.

Only three reasons are shown. B `pass` means **skip**, not a positive safety verdict. `momentum` is exploratory, not a recommendation. Provider classifications are preliminary. Finalized account balances are scoped account observations, not verified ownership or proof of a sale. A pool receipt is not independent-person evidence.

## Honest integration gaps
- Existing A responses do **not** export authority flags, bot-held supply, bundle inventory or complete launch-minute creator history. The explicit projection cannot reconstruct them. Current genuine B classification therefore remains incomplete. Existing pool-flow and market facts remain useful.
- New-pair discovery is not implemented in the inspected B collector. The New Pairs control shows unavailable; it never substitutes Second Wave candidates. Second Wave currently shows up to five existing source-ordered Radar candidates with its behavior unverified, not a new predictive screen.
- B #325 captures public signal/control discoveries. It has no private-phone ingestion endpoint or authenticated collector-health endpoint.
- Eligible private checks (exact mint/pool, current market cap/liquidity receipt) record automatically once per mint in tab memory. No persistence or background monitoring is claimed. Current manual responses lack an eligible **post-classification** price baseline: all six outcomes remain `no baseline`. MCAP is never treated as price.
- Public `report.quick` can be loaded from a local file <=2 MB or passed to `readPublicReport` by the parent integration. It is marked supplied/unconfirmed. First-party authentication must be added outside this UI before declaring collector persistence. Public signals, controls and private checks remain separate.
- Summary medians and Up % use observed, validated price snapshots only. Missing and pending denominators remain visible. These are not realized/net/executable returns.
- Quick Check Site reference metadata identified saved source `279a05e9a568e7151c66f839f82673c18db57f99`, version 1. Its protected screenshot/source could not be opened from the failed executor without new credentials. No Site permissions were changed; this work does not claim pixel-level reference acceptance.

## Private-preview integration handoff
1. Review this dependent draft and exact CI; preserve both branch-specific deployment suppressions and the current protected Preview. No deployment/merge is performed here.
2. Use the existing `public/scout-mobile-c3/` route plus shared `scout-forensics/` modules. Existing API contracts and Vercel protection remain intact.
3. To connect an actual B check, call `composeCheck({ ...item, quickDecision, quickMint }, now)`. `quickDecision` is the exact `quick/1` result and `quickMint` must be the request-bound mint. Never inject an arbitrary report without source identity/freshness validation. Current A missing fields need a separately reviewed adapter extension; do not synthesize them.
4. Pass an authenticated B report to `readPublicReport(report, now)`; it validates exact mint/pool, baseline after decision, six horizons, grace windows and return math. An authenticated health contract, source, last receipt and storage confirmation are separate requirements before changing the background status.
5. Private durable tracking needs B-owned ingestion with a post-decision quote and privacy policy. This draft deliberately sends no private checks to a collector.
6. After separate approval, verify owner access and read-only provider behavior in the protected Preview. Physical iPhone acceptance and hosted live-data acceptance remain outstanding.

## Offline review and tests
Download `../radar-mobile-c3/review.html`. It is self-contained, no-network and default-empty. More & offline review opens persistently labeled synthetic B decisions or the actual expected output from B's local SQLite capture/follow fixture.

New exact-head CI covers B's original tests, local in-memory SQLite → B report → UI, A measure → UI, immutable source pins, original consumer/security assertions, 375/390/430 Chromium/WebKit, desktop, paste, touch, keyboard, axe, reflow, rapid switching, missing/stale/failure states, source-free screenshots, root typecheck/lint/guarded optimized build. The old C3 single-screen browser assertions are superseded by the explicitly requested three-tab UI; its contract tests remain. Original C2/V4/V3 browser assertions remain unchanged. No tests are claimed passed before actual execution.

Rollback: discard draft or restore the parent frontend/build files. No installed service was changed.
