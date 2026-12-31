# SCOUT V5 — mobile product integration

Continues #327 from `6fbcc2ccaaacccf773d29a508b7bf8ff5b3f45dd`, same `/scout-mobile-c3/` route.
Inputs: #324 `b7bb5b0f41024c80e2fe3a7a67577e945fdd0fba`; #325 `8ac6eaaf81abf27aa96bdd2f477f7c3cdfced17c`; #326 `24342e906a0a158804823179cf09439a88d9c6b4`; #328 `ba5032b9d107bd6a7881cd54e8c8e38673f98542`.

## Product
Exactly RADAR / CHECK / TRACKING. CHECK opens first for immediate CA paste. RADAR defaults to NEW PAIRS, remembers only the enumerated mode in `scout.radar.mode.v1`, and shows at most five candidates in either lane. No token, wallet, check or credential is written to browser storage.

Market/profile responses paint before slower wallet/fee reads. Unknown claims remain unknown; classifications are preliminary. Every explicit valid check starts a separate private-save attempt, even if market lookup fails. Typing debounces; entering a new mint cancels older evidence requests. Pending saves remain bound to their original check ID. Retry reuses that identity, never invents success. Background/resume does not poll sources or retry uncertain writes.

MY CHECKS is the default Tracking view. RADAR PICKS and PERFORMANCE are secondary views. Individual observations retain six checkpoints, check/entry MC, classification, sampled best gain, peak-to-trough drawdown, missing data and next-check visibility. Sorting/filtering changes display only; public and private cohorts never mix. Methodology and raw addresses are secondary disclosures.

## Genuine integration vs HOLD
- Existing #324 same-origin read-only market/profile/fees/wallet flow continue unchanged. Existing bounded client, protection, request limits and source gates remain intact.
- #325's actual pure classifier remains pinned, as does the legacy report adapter.
- #328's real local SQLite journal → report → mobile adapter is tested. The exact original classification and sampled-statistics functions are copied into browser-compatible pure modules; their bytes and policy hash are tested. No new scoring or predictive model.
- #328 is a public research lane, not a private save service. Its protected hosted report endpoint is not published. New Pairs can display a compatible supplied report, but its live feed remains unavailable. Source identity/name/logo are absent from that report; the display uses the exact mint abbreviation until A provides bound identity evidence.
- #326 was inspected. Its finalized receipt helper requires independently selected pool identity and real transaction input absent from the current UI endpoints. No payer/common-control or bundle inference is fabricated.
- **B's private ingestion, durable acknowledgement, private outcome report and authenticated collector-health contract are NOT published in the inspected inputs.** Coordination requests: [B](https://github.com/fuzzysniper/scout-stonk-intel/pull/325#issuecomment-8264274292), [New Pairs](https://github.com/fuzzysniper/scout-stonk-intel/pull/328#issuecomment-8264275261). The runtime `private-port.mjs` therefore exports null ports. No guessed POST endpoint is shipped.
- `scout-private-ui/1` is a C-owned frontend port, **not a B wire contract**. `createPrivateChecks` supplies identity, status and retry behavior to a future reviewed B adapter. Only a durable exact-mint/check-ID acknowledgement can show “Tracking automatically ✓”. Acknowledgement tests use explicitly synthetic adapters and do not establish B/hosted acceptance.
- Current genuine checks show “Tracking unavailable — retry”. Their tab-memory attempt records are not server persistence or background collection. Collector health stays unconfirmed even after a synthetic durable-save test.
- Private price baselines/outcomes remain unknown. New Pairs reports retain old first-decision classifications, rather than presenting them as current. Imported files are unconfirmed evidence; they cannot activate sources or private tracking.

## Integration instructions — no deployment performed
1. Preserve this branch's existing false deployment flags, current protected Preview, APIs, source budgets and A/B files.
2. Keep `public/scout-mobile-c3/` and shared `scout-forensics/` modules. The standalone `radar-mobile-c3/review.html` is a default-empty, no-network review artifact.
3. When B publishes its exact reviewed private contract, implement only the mapping in `private-port.mjs`. It must preserve owner/Host/Origin/CSRF controls, server idempotency, original request identity, post-decision baselines, durable-commit receipts and explicit health. Never infer durable success from 200/202, local memory, HTTP receipt time or a public report. Resolve ambiguous timeout safely under B's actual contract before enabling retry in a live service.
4. Connect `newPairsPort.read({signal})` only to an approved protected read-only report endpoint. It returns the exact `new-pairs/1` report, not a source-run command. Every report passes `readNewPairsReport`. Never send private checks to the public lane.
5. Supply A's bound identity/evidence and the missing authority/bot/bundle/creator-history fields through the existing validated seams. Do not change frozen public entries after enrichment.
6. Re-run exact combined-head tests, then obtain separate operational approval and protected Preview acceptance. No hosted save or live-data acceptance was performed here.

## Review and regression evidence
Named Afterglow, GI, FIREWORK, zCATS and WOFL buttons are explicitly SYNTHETIC test cases, not retrieved histories. The four unprovided real mints are not guessed. WOFL's supplied exact mint is retained with fictional/stale values clearly labeled. Node tests additionally use real #328 SQLite-produced reports, including failures/STOP, missing outcomes and original sampled metrics.

GitHub Actions runs native Node tests, Chromium/WebKit at 375/390/430, desktop, axe, keyboard/paste, delayed/stale responses, offline/background/resume, durable-ack denial/retry and source-free screenshots. Root typecheck, lint and guarded optimized build remain required. The selected executor is unavailable; do not call Actions evidence local execution or physical-iPhone acceptance. Artifact results must be reported at the final head.

No new dependencies, backend changes, credentials, paid services, activation, deployment or merge.
Rollback: restore the pre-iteration #327 frontend/build files; no installed service or server record changed.

The screenshot ZIP includes SYNTHETIC New Pairs fresh/outcome JSON reports emitted by the actual pinned B journal during browser tests. In the offline HTML, Tracking → Load a collector report opens them without a terminal or network request. They remain synthetic and cannot confirm collection or private saving.
