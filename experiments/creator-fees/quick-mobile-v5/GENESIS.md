# GENESIS V1 — C frontend integration

Existing draft #327, parent C `855e7fbad782c19506055ed3f20b1cfe59c56160`.
Exact backend dependency: B #329 `8ce52e546546092e8003485bfeb0afdb94489edb`.
Route remains `/scout-mobile-c3/`. No A/B producer, backend, dependency or protection edits.

## Product and truthful limits
Three tabs: RADAR / CHECK / TRACKING. Genesis is the default Radar lane; Graduation and Second Wave remain separate, at most five primary cards. Only the lane preference is persisted. No CA, private report, receipt, owner credential or decision is stored in localStorage.

Genesis presently displays B's bounded `new-pairs/1` research population, not a complete mint-creation stream. Current sources cannot establish token launch time in every case. Graduation discovery is unavailable; no event is inferred from a current pool. Public report stage, when supplied and recent, may show pre/post-bond. Private #329 does not supply stage, progress or a migration event. Those fields remain unknown.

Check uses exact B `client.mjs` bytes with a C bounded-fetch wrapper (same-origin cookies, fixed paths, no redirect, JSON/size/time/concurrency caps). The original B transport is unchanged. C validates exact request/mint/receipt/version/status; also maps contract-valid accepted-but-blocked receipts that B's optional client otherwise rejects. Server acceptedAt is preserved even with phone-clock skew. Durable acceptance alone says Saved; Tracking automatically requires fresh healthy worker evidence. These are distinct statements.

An accepted or ambiguous admission never launches a second automatic evidence acquisition. The UI loads B's owner report and paints its available identity/data. A literal backend-inactive response preserves the pre-existing bounded A lookup. Read-only fee lookup remains available by disclosure. No client decision/clock/price goes to B. Same-CA debounce/Enter duplicates are suppressed; retries keep the original UUID. A deliberate later check is a separate B record, with repeats excluded by B from primary statistics.

My Checks restores server records on explicit entry/refresh, including after browser closure. Six horizons, missing/unpriced/uncertain states, immutable entry clocks, sampled favorable/adverse excursions, partial retained history and worker heartbeat stay visible. Private performance validates against B's original statistical function and a matching report cohort. Public controls are never pooled with owner-selected checks. No browser polling or source activation is implied. Stale health loses its active claim; STOP remains visible. Clear only clears this tab; server data is unchanged.

Evidence labels EARLY/WATCH/MOMENTUM/DISTRIBUTING/HIGH RISK/INSUFFICIENT DATA are display names for existing B states/reasons, not a new model. No confidence score or recommendation. Bonding progress, two-sided round-trip cost, verified narrative/endorsement and long-term conviction are unavailable without actual source contracts. A's indexed from-address flow is not verified recipient ownership.

## Actual integration tests
The C workflow checks out **exact B #329** separately and runs its original unit, scope, consumer and PostgreSQL/TLS tests against the current C files. It then runs the actual B owner HTTP handler → encrypted PostgreSQL/TLS → source parser → worker/classifier → report → current C browser flow. The source wire bytes and test owner are unmistakably LOCAL/SYNTHETIC. Browser closure/reopen is tested against the same database, without browser data persistence. No synthetic adapter replaces B's HTTP, database, source parsing or analytics.

Original B files remain unchanged. The local PG fixture is reused from a hash-pinned prefix of B's original test, in an untracked temporary helper. Its local test database/schema/control changes, synthetic TLS keys and passwords are not hosted installation. No database files, keys, raw traces or private observations are uploaded; only synthetic screenshots.

C also retains legacy consumer/API/browser suites and adds strict ack/report/clock/malformed/health/duplicate/race/size tests. Chromium/WebKit at 375×664, 390×664, 430×932 and desktop. Axe rules remain enabled. Actual final-head counts and screenshots belong in the PR after CI completes; unrun checks are not passes.

## Exact private Preview assembly — NOT performed
1. Keep #327 deployment suppression at both Vercel config levels, existing protected Preview, source flags and owner/STOP controls unchanged. Do not install this frontend alone and expect tracking to work.
2. #329 API routes live in the **root Next app** (`app/api/scout-tracking/**`, `app/api/radar-new-pairs/route.js`). Current private-preview uses a standalone `public/` + `api/*.js` Vercel layout. Dropping C static files into that old layout does **not** install B routes. Review an isolated, same-origin protected assembly with B's exact root routes/runtime and C's `public/scout-mobile-c3/` + unchanged `scout-forensics/` shared modules. Preserve the existing A market/profile/intel/lookup/wave route implementations and gates in that assembly. No cross-origin credential proxy or rewritten B route contract is supplied here.
3. Keep B INSTALLATION storageEnabled/sourceEnabled false and all origin/Git/owner pins unconfigured until separate approved installation. No environment variable or C flag bypasses them. Map genuine existing owner issuer/bootstrap, native pg package/schema fingerprints and immutable Vercel project/origin/Git identity exactly as B's README requires. Vercel Authentication alone is insufficient.
4. Hosted database migration, restricted roles, applicable exact-host durability review, encryption custody/retention and independent background worker provisioning require separate approval. No hosted SQL/key/credential or provider call occurred here.
5. Only after those reviews: verify page and **all same-origin APIs** remain protected; demonstrate wrong-owner/cross-origin denial, durable same-ID retry, server report restoration after browser closure, an independent worker checkpoint, missing windows and durable STOP. Retain source-OFF until explicit provider/budget/source GO. A successful local synthetic test is not protected-hosted or genuine-data acceptance.
6. Genesis creation/graduation/progress and execution estimates need an additive reviewed A/B contract before current unavailable labels can change. Do not relabel indexed pairs as complete launch coverage.

Coordination: B https://github.com/fuzzysniper/scout-stonk-intel/pull/329#issuecomment-8274162685; A https://github.com/fuzzysniper/scout-stonk-intel/pull/326#issuecomment-8274323356.

Rollback: restore only C frontend/build/test files to the parent head. No installed worker, source, database, old Preview or production state changed.

## B329 schedule-clock compatibility
B's SQL schedules checkpoints from the step operation clock `t`, while the decision payload uses a separate `DEFAULT clock_timestamp()`. These may differ at millisecond resolution. C preserves the returned decision and due times separately, validates a common horizon schedule anchor after admission/source receipts and no later than decision insertion, and keeps the exact original 60-second receipt grace. It does not retime records or waive return math. Receipt details disclose the separate clocks. B should reconcile its documentation/clock semantics before hosted timing acceptance; this PR does not edit B's immutable schema.
