# Verification scope

Local Node 24.22.3 results for this implementation, before publication:

| Check | Result |
| --- | --- |
| New B2 offline/adversarial tests | **90 passed**, 0 failed/skipped |
| Protected #319 suite at `10502e3a5168be5f6408235b49024c31933f634d` | **85 passed**, 0 failed/skipped |
| Original #316 suite at `0a86d1c6da53c5e01a3eb61fb72fd350dd1f45b2` | **89 passed**, 0 failed/skipped |
| Existing Radar/discovery checks | **9 passed**, 0 failed/skipped |
| Unchanged root offline portion (`tests/native-pilot/root-offline.sh`) | **889 passed**, 0 failed/skipped |
| Root TypeScript | pass |
| Standalone strict B2 declaration check | pass |
| B2 ESLint, maximum warnings 0 | pass |
| Full repository lint | pass, **5 retained warnings**, no errors |
| Optimized Next production build, source OFF | pass |
| Append-only archive check against #319 | pass |
| Synthetic demonstration / separate genuine-case report | executable; genuine transactions and positions **0** |

The focused CI workflow checks out the actual PR head, performs locked
`npm ci --ignore-scripts`, and executes these suites/build checks. Consult the PR's
exact-SHA Actions run for remote results; this file does not predeclare a CI pass.
Local dependencies were reused through an existing workspace link; the CI install
is independent. There are no dependency/lockfile modifications.

The tests cover partial FIFO exits and fractional basis conservation, multiple
entries, internal/external transfers, closed/reopened accounts, rent, sponsored
fees, failed transactions, missing tips/FX, STONK/WSOL identity, unknown extensions,
same-time transaction order, incomplete coverage, duplicate transactions/routes,
future or retimed evidence, getters/custom prototypes, payload projection, all
30/50/100 windows, outlier removal, actual-size buckets, prior-peak timing, missing
peers, shared-funder false positives, service roles, window-retained inventory,
matched/failed/unknown controls, changing pools, launcher inactivity with whale
sales, demand collapse and exact-cutoff parent integration.

One added same-slot test initially failed because its synthetic helper assigned
both transactions index zero. The validator correctly returned `TRANSACTION_ORDER`.
The fixture now explicitly supplies index 1 for the second transaction; all original
assertions remain. The actual ordering correction preserves close sequence rather
than sorting ties by signature/mint. No failed live test or source request occurred.

## Limits

Full `npm test` includes real SQL suites; it was **not run to completion** here.
No PostgreSQL, scheduler-SQLite, browser/mobile, hosted acceptance, source acquisition
or physical iPhone test is claimed. This is a pure analytics/contract change, with
no UI/API/database edits. Source and SQL blockers were enabled for offline regression
and production build. Original parent suites are executed at immutable heads because
their reviewed byte-scope guards intentionally reject new additive descendants;
the new scope test independently requires every protected parent byte to be unchanged.

No genuine-wallet success/latency, 50-position sample, profitability or predictive
result is inferred from synthetic tests. Every source, hosting and activation hold
remains in place.
