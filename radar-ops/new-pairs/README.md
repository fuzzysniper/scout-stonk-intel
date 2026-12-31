# NEW PAIRS / 1 — review-only successor to #325

Separate first-seen launch research, based on #325 `8ac6eaaf81abf27aa96bdd2f477f7c3cdfced17c` and the unchanged #323 Radar benchmark. **No workflow activation, deployment, trading, recommendation or demonstrated edge.** Existing Radar/Quick/collector/workflow bytes remain unchanged; the scope test pins them. This lane must not be spliced into the running collector without the integration review below.

## Run locally

Node 24, no runtime packages:

```sh
node --test radar-ops/new-pairs/tests/*.test.mjs radar-ops/quick.test.mjs radar-ops/flow.test.mjs
node radar-ops/new-pairs/cli.mjs demo /tmp/new-pairs-demo.json
node radar-ops/new-pairs/server.mjs /tmp/new-pairs-demo.json 4189
```

Screen: `http://127.0.0.1:4189/new-pairs`. Synthetic label is prominent; no source calls, search-by-wallet, uploads, external images, automatic refresh or production route. All unknown/error states have no fallback. Read-only server binds loopback and rejects POST, arbitrary paths and foreign Host headers. This is not a hosted authentication implementation. Browser checks use the separately locked test-only package in this directory and `npm run browser` (Chromium installation needed in CI).

Finite public collection is implemented, **not scheduled or automatically started**:

```sh
node radar-ops/new-pairs/cli.mjs init /OWNER-APPROVED-PATH/new-pairs.sqlite UNIQUE-JOURNAL-ID
node radar-ops/new-pairs/cli.mjs once /OWNER-APPROVED-PATH/new-pairs.sqlite --public-research-once UNIQUE-RUN-ID
node radar-ops/new-pairs/cli.mjs report /OWNER-APPROVED-PATH/new-pairs.sqlite /OWNER-APPROVED-PATH/report.json
node radar-ops/new-pairs/cli.mjs stop /OWNER-APPROVED-PATH/new-pairs.sqlite
```

Do not rerun an uncertain attempt, initialize over a missing previous journal, or treat a new journal ID as recovery. Only review can authorize a new population. STOP is append-only and permanent in this journal. Source gate stays OFF unless the explicit finite runner flag is supplied. No hidden environment/config/secret fallback. The browser never starts this runner.

## Population and frozen contract

`contract.mjs` exports `new-pairs/1`, `POLICY`, `RULE_HASH`, `validate`, `classify` and `dexRows`. Exact base58 decoded **32-byte** mint/pool/quote identity, strict field allowlist, finite numbers, real null/zero, future-clock rejection and provenance hash are required. Every admitted row freezes before any subsequent enrichment/quote request: original receipt, rule/hash, decision clock, data availability, eligibility, reasons, pool identity and available baseline. No retrospective improvement. Duplicate mint across pools/scans/migration never re-enrolls; ambiguous first pools withhold the baseline. Stale/missing first receipts remain in the denominator. Other-pool outcomes do not quietly replace them.

- Inclusive launch age 0–60 minutes and cap $5K–$500K are **experimental bands**, not optimized thresholds.
- Pool creation is not token launch; FDV is not market cap; HTTP receipt is not provider measurement time.
- `pre-graduation`, `migrated`, `unknown` are separate; the generic DEX adapter cannot establish graduation/launch and reports unknown.
- IGNORE means outside a verified band, not a recommendation to sell. WATCH means eligible but quick criteria not met or warnings present.
- QUICK FLIP CANDIDATE additionally requires reported liquidity ≥$15K, 5m volume ≥$500, ≥10 buys and buy-count share ≥60%, without warnings. These uncalibrated research conditions do not establish independent buyers, safety, fills or edge.
- Missing launch/cap/price/activity/source-clock evidence gives INSUFFICIENT EVIDENCE (known out-of-band rows still IGNORE).
- CONVICTION CANDIDATE is present in the consumer vocabulary but **unreachable in v1**. No supported sustained retention/independence/execution evidence exists to justify it.
- No prior-return, peak, ATH or “already moved” exclusion.

The source-specific adapter needs genuine launch/stage/measurement evidence before eligible discovery can work. No compatible Agent A contract is claimed. A future adapter must produce these exact fields with original receipts, not stamp old measurements as now. `verified-public-adapter` is a typed offline integration boundary, not a claim of a verified live service.

## Prospective evaluation

Horizons: **1m / 5m / 15m / 1h / 6h / 24h** from immutable decision time, with **60-second inclusive receipt grace**. That grace permits a 1m receipt as late as 2m; exact receipt offset is exposed, not called an exact one-minute fill. First valid same-mint/pool/quote receipt wins. A known provider source clock must itself be at/after the due time; unknown source clocks remain null and only support explicitly labeled receipt-time sampled spot changes. Price lag remains unresolved for such observations.

Expiration writes terminal missing outcomes. A later favorable receipt or clock rollback cannot revive them. Clock rollback commits permanent STOP. Missing/unpriced/conflicting outcomes never become zero returns, observed rugs or failed exits. Disappeared candidates remain frozen. Price can be missing while liquidity is genuinely observed zero. No dead-coin exclusions.

Report: per-class/horizon total, matured, observed, missing, pending, median/mean, worst observed return; +25/+50/+100/+200 hits with observed and full-matured denominators plus missing-data sensitivity bounds; sampled favorable/adverse excursion, peak-to-trough drawdown, time to sampled peak and liquidity change. Six samples **do not establish complete intraperiod extrema**. A subsequent sample above +25% proves only discovery preceded that sample, not that it preceded the actual move. Pre-discovery path is unknown.

Controls are same first-scan eligible WATCH rows, same stage/quote, nearest pre-outcome age/log-cap/log-liquidity, without replacement and deterministic mint tie-break. Unmatched candidates remain explicit. Later qualifiers/deaths are retained; missing either leg excludes a numeric spread but remains in its missing denominator. This small partial pool is not a causal counterfactual or a full market universe. Return thresholds and medians are descriptive, not calibrated prediction probabilities.

**Execution costs/net returns are unavailable** until contemporaneous exact-size entry/exit quotes, depth, fees, conversion, transaction/failure costs and source rights exist. Candle/spot/cap numbers cannot supply those. No fabricated net return or claim that a quoted price was tradable.

## Serial budget, durability, recovery

Fixed DEX Screener HTTPS GET routes only: latest profiles; ≤30 exact tokens; ≤25 exact pools. No redirects, arbitrary URLs, retries, alternate providers, credentials or historical fixtures. Streaming response cap 1.2MB, timeout 8s, durable lease 12s, ≥2s between admissions, at most **120 requests per rolling 24h per journal**. Finite invocation ≤4 GETs (two outcome batches + profile + token batch). A hard cap is not a provider quota entitlement. 429 honors bounded Retry-After, at least 60s and at most 24h; failed/uncertain attempts remain spent. Profile feed is partial and may be promotional, not a census. A token absent from it remains followed by its frozen pool.

SQLite FULL synchronous transactions, unique first mint/outcome/claim, append-only triggers. Request reservation commits before I/O. Decision and discovery-request acknowledgement commit atomically. Concurrent processes cannot both reserve; an unacknowledged claim blocks every new request indefinitely, even after lease expiry. No automatic lease recycling or counters reset. This intentionally sacrifices availability when uncertain.

`checkpoint.mjs`: SQLite backup API, complete history, file/content hashes, journal identity, version, sequence and run/SHA/ref provenance. Restore is exclusive, never overwrites a live DB, requires an **independently retained current manifest-hash anchor** and affirmative authenticated workflow/run/ref verification. Comparing two old snapshots is insufficient. Tests preserve STOP and uncertain leases across real files/processes. No retention truncation is implemented: deleting identity history would re-enroll survivors.

**Cross-job activation is still blocked until the current anchor has independent custody and the artifact selection verifies that exact anchor.** The callback is an integration seam; tests use explicitly synthetic provenance. A hash is integrity, not source authentication. A filesystem is not shared serverless persistence. Local restart works; loss of all current checkpoint/anchor evidence is HOLD, never fresh-start success. Rollback leaves journal, counters, STOP and all missed/uncertain history intact.

## Source/access and finite capacity

No new paid service or pricing assumption. Existing [source review](../../docs/trader-pulse/SOURCES.md) records the API reference's advertised **300 requests/minute** for token lookups; that is dated documentation, not current rights, completeness, permission for redistribution, or this IP's quota. A current documentation read was denied by this task's network review. Profile-route current limit, production entitlement and durable/public retention rights are **unverified**; no specific free commercial license claimed.

At 1m cadence, profile+token alone would be 2,880 GET/day (86,400/30 days); at 5m, 576/day (17,280/30 days), excluding outcome traffic. Following U distinct due pools adds `ceil(U/25)` GETs per tick (implementation only services two batches/tick; overload remains missing). These cadences exceed the intentionally tiny 120/day cap and cannot be activated without a separately reviewed capacity/rights plan. A 5m schedule cannot reliably measure 1m checkpoints. GitHub schedule delays and the 182m session exceeding a 180m nominal cadence further prevent exact continuous timing. No subscription/compute dollar total is invented. Data bytes depend on actual receipts; enforce bounds rather than promise storage cost from N=0.

## Reviewed integration sequence (unapplied)

1. Review this dependent draft and the #325 audit. Keep #323 Radar ranking, thresholds, controls, existing report and history byte-identical. No import of phone/pilot logs into this journal.
2. Qualify a public source for token launch/stage and measurement clocks; review rights, partial-universe bias, rates and eligible-coverage denominator. Keep unavailable fields unknown. Freeze revised source contract separately.
3. Approve independent current checkpoint custody and fail-closed restore verification. Preserve all original artifacts; do not reuse `radar-state` as a new-lane checkpoint or silently reset after expiry. Existing live workflow is untouched.
4. Review a separate collector integration that calls this lane **serially** with an aggregate budget across Radar, Quick and NEW PAIRS, prioritizes due checkpoints, writes durable state after each receipt and uploads on failure. Do not just add another Promise.all or 3h job. No scheduler activation in this PR.
5. Owner reviews the local screen/CI and chooses any later protected Preview integration. Read-only report only; no phone lookup identifiers, personal wallet input or raw phone evidence in public artifacts. Root/private Preview/source gates remain unchanged except this branch's deployment suppression.
6. Collect prospectively, publish actual missing/eligibility coverage and matched denominators before interpreting outcomes. Do not claim predictive value from the synthetic demo or retrospective cases.

Rollback: do not activate the new lane; remove its consumer link if one is later approved. For an approved running lane, append STOP and cancel only that lane's future schedule, retaining journal/anchors. No reset, rewriting or deletion of prior Radar observations.
