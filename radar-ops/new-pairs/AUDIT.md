# #323 / #325 audit and current evidence

Reviewed #323 head `260277bb5b696e97475b813c5a9f803e0f36d61f`, main merge `4820d24ef0d3b3e3ba8f1d3dfac25169df06e813`, #325 exact head `8ac6eaaf81abf27aa96bdd2f477f7c3cdfced17c`. Main read at start: `fe136f4e3a3230b6a7c7ca7f407d9029d20a2a31`; its collector data is untouched. The pinned pilot source `df4883f2f2a6402954d67a7717c581da16d6895c` was fetched and verified to contain the referenced source files. An initial unfetched-local-object error was **not** a production defect.

## Established defects / limitations

| Area | Exact evidence | New lane treatment; original unchanged |
| --- | --- | --- |
| Population leakage | Pinned `api/radar.js:population/evaluate` uses cap $20K–$5M, liquidity $10K; rank excludes moves beyond ±8%/5m and ±25%/1h. Quick captures Radar `entries`, not all launches. | Independent candidate feed, inclusive $5K–$500K/0–60m rule, no prior-move exclusion, explicit unavailable launch/source clocks. |
| Serial access | `quick.mjs:capture` uses `Promise.all(check)`; pinned Radar scan also parallels feeds and batches. | Serial fixed GETs with atomic per-request reservations. Existing collector is not claimed serial or silently changed. |
| Freeze timing | Quick persists a decision only after awaiting later quote response. Crash can lose the decision. | Local regression reproduces zero audit rows while already-classified captures wait for quote I/O. New decision plus discovery acknowledgement is one transaction. |
| Duplicate decisions | Quick queries prior keys before awaits; audits have no unique `(version,key)` claim. Two concurrent captures both append the same key. | Deterministic reproduction committed. New mint/outcome uniqueness and immediate transactions; real-process concurrent reservation test. |
| Repeated selection | Quick key is scan/mint; later scans can reselect the same mint. Radar separately has its original 24h dedup. | New first-seen mint identity is permanent; pool change or leaving/re-entering cap bands does not reset it. Original benchmark policy preserved. |
| Outcomes | Quick `Map(key/h)` takes the last appended result; missed status computed at report time can appear due again on clock rollback. | Unique append-only outcome; missed persisted; clock rollback commits STOP, no revival. |
| Timestamp quality | DEX quote `observedAt` is local HTTP receipt, not exchange measurement time. | Preserve both clocks, null when unknown; sampled receipt-time spot changes explicitly not fills/fresh trading quotes. |
| Creator claims | Quick first-minute creator reconstruction only inspects returned indexed swaps. `!next` does not prove complete launch allocation/accounts/history. | No creator-clear, organic demand, ownership or conviction claim in this lane. |
| Job timing | Workflow 3h cron vs 182m collector, queued concurrency and schedule jitter; enrichment delays due quotes. | Due outcomes prioritized, finite serial work and lateness explicit. No claim GitHub cron meets 1m SLA; scheduling unchanged. |
| Checkpoint trust | `radar-continuous.yml` selects named artifact from a completed run; no current independent sequence/hash anchor. Missing artifact starts fresh. Three-day artifact expiry can lose seven-day history. | New checkpoint verifier requires independent current anchor + authenticated run/ref binding; missing evidence HOLD. No production restore implemented/claimed. |
| Recovery truncation | `resume.mjs` copies trailing seven days and reuses `resumed.sqlite`; a crash leftover can conflict, while pruning first observations can re-enroll survivors. | New lane retains complete identity/counter/STOP/history and uses SQLite backup/exclusive restore. No old rows deleted or replaced. |
| Checkpoint upload | Artifact upload requires `state/report.json`; a crash before final report can lose the current job's DB updates. | Activation proposal requires durable incremental checkpoint handling, not this unchanged end-of-job condition. |

Original `quick.test.mjs` assertions still pass. A separate audit test deliberately reproduces the original bug; it is not a claim that Quick/1 has been repaired or is activation-ready. This successor avoids those defects in a separate, default-OFF lane without silently altering a benchmark.

## Genuine evidence / sample counts

- Existing public collector **run 52907410003**, job **163796419464**, SHA `4820d24ef0d3b3e3ba8f1d3dfac25169df06e813`: GitHub metadata reports success; actual job log ends `{ scans: 31, wallets: 68, errors: 0 }`. This is job-log evidence, not independently reconstructed token/outcome counts or predictive validation.
- Artifact **18315446216**, name `radar-state`, size 543362 bytes, metadata digest `sha256:c5154d3404140650d18dc4767583dda1a7912b70305c29b6ab5c2a51e2c37f2d`, created `2026-12-31T08:19:30Z`, expiry `2027-01-03T08:19:29Z`. Download denied at the artifact storage host; bytes and internal counts were **not verified**. No attempt to bypass that restriction.
- Another scheduled run, **52981818714**, was in progress when read; do not infer its result from the completed run.
- One finite authorized public collection attempt on `2026-12-31T17:12:40.473Z` (report timestamp): first fixed profile GET returned unavailable; **1 durable attempt, 0 scans, 0 rows, no retry**. No quote/outcome acquired. Raw response/credential data were not logged.
- **Genuine new-lane first-seen N=0; eligible N=0; candidates N=0; measured forward outcomes N=0.** Existing Radar observations cannot be retrospectively relabeled as this prospective cohort.
- Demo: 8 explicitly synthetic mints, 1 matched pair; winner then reversal, price collapse/zero liquidity, missing first price, stale source, disappearing token, unknown launch, over-cap token, suspicious activity. Synthetic fixtures prove calculations/handling, not alpha, coverage or execution economics.

## Test evidence / visual review

Recorded local checks and immutable CI are linked from the PR. Initial failures are preserved outside the repository: absence of local PostgreSQL; two narrow-phone layout failures and one accessible-name failure. Corrections kept the original assertions and strengthened the six-row check to require the entire sixth row in view. No passing repetition is substituted for a diagnosis.

The first push CI run `53008186408` passed the new-lane and mobile suites but failed **before full regression**: `ubuntu-latest` resolved to Ubuntu 26.04, whose package index has no `postgresql-client-16`. The successor pins the regression runner to Ubuntu 24.04, matching that client prerequisite; test assertions remain unchanged. The isolated local PG18.7 server package lacks `psql`, so the full local root run also stopped at the existing exact-SQL authorization test; only completed checks are reported. Additional new tests cover an actual eight-second abort and successful next-job recovery, alongside STOP/uncertain recovery.

Browser screenshots are actual Chromium renders of **synthetic** report data at [320](screenshots/320.png), [390](screenshots/390.png), [1280](screenshots/1280.png). There is no genuine NEW PAIRS outcome screenshot. The screen is compact and its uncertainty visible. Limitations: truncated mints are less recognizable than sourced token symbols; long candidate labels wrap at 320px; automation is not a human iPhone usability test. Exact identities/source clocks remain in keyboard-operable evidence. No mobile founder task or screenshot request is required.

## Activation verdict

**HOLD for revised recurring collection and economic claims.** Code works locally, original benchmark stays intact. Genuine token launch/stage/measurement coverage, current source rights/rates, independent checkpoint custody, cadence/shared-budget review and adequate prospective sample are unresolved. No current supported executable-cost estimate. No workflow was dispatched/activated, source permission changed, hosted SQL run, credential used, or app deployed by this task.
