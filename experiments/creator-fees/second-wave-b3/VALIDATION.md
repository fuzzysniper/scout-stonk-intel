# Validation and unrun scope

Local Node 24.22.3 validation:

| Check | Result |
| --- | --- |
| B3 adversarial/contract/scope cases | 57 passed, no failures/skips |
| Unmodified B320 at `3e84e9dcf859fec39d146a328c5df4501ec8f8cb` | 90 passed |
| Unmodified B319 at `10502e3a5168be5f6408235b49024c31933f634d` | 85 passed |
| Unmodified B316 at `0a86d1c6da53c5e01a3eb61fb72fd350dd1f45b2` | 89 passed |
| Existing Radar/discovery | 9 passed |
| Existing root offline portion | 889 passed |
| Root types and strict B3 declaration check | pass |
| B3 lint, zero warnings allowed | pass |
| Full repository lint | pass; five retained warnings, no errors |
| Optimized production build, sources OFF | pass |
| Archive check against B320 | pass |
| Synthetic card reproduction / offline demonstration | pass; genuine N=0 |

The exact-head PR workflow performs clean locked `npm ci --ignore-scripts`, all
listed checks and an independent build. Remote results are linked on the draft;
this document records local evidence rather than assuming CI passes. Local
dependencies reuse the existing locked workspace installation. No package changed.

Tests include five-answer independence, inactive launcher with inventory, unknown
sellability, another whale exiting, missing versus zero evidence, dominant-buyer
removal, all-wallet removal, fragmented/common funding, exchange/router ambiguity,
transfer-only accumulation, churn, isolated buys, partial versus complete positions,
outlier removal, overlapping evaluation blocks, failed-transaction costs, future
history, late/missing/immature cohort evidence, no revival after repurchases,
timestamp boundaries, hostile getters, duplicate transactions, wrong-source flags,
finite consumer states, safe projection and exact parent byte preservation.

Original byte-scoped parent tests run at their exact reviewed commits. The new
scope test separately requires every parent engine/contract/test and all existing
application/source/collector/security bytes to remain unchanged. No guard is
deleted, relaxed or skipped to accept additive files.

Full `npm test` contains SQL and was **not run to completion**. No PostgreSQL/TLS,
scheduler-SQLite, browser/mobile, hosted Preview, real source or physical iPhone
acceptance is claimed. There is no UI/API/database change. External-source and
database blockers were enabled for regression/build. No live sample or successful
wallet reconstruction is inferred from synthetic tests.
