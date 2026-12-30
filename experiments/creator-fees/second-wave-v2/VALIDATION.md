# Evidence and validation

Base: #316 `0a86d1c6da53c5e01a3eb61fb72fd350dd1f45b2`, including the reviewed #312/#314 infrastructure. Main refreshed read-only at `b8a2f8323e76ba7dbfcca289bc030ebb2ea523b2`. Original source, auth/STOP, SQL, UI, collector history, deployment/recovery gates, legacy analytics and protocol bytes remain unchanged. Only the new branch's suppression entry is added in both Vercel roots.

## Genuine WOFL context — limited

One successful bounded unauthenticated read of the existing documented DEX Screener token endpoint returned HTTP 200. Request: **2026-12-30 14:23:08.410 UTC**; receipt: **14:23:08.830 UTC**. The first sandbox attempt failed at the client proxy with no provider response; it is not counted as a successful provider request. No loop or recurring job was introduced.

Raw body: 1,427 bytes, SHA-256 **`8258745d35cc6e951ad8ea75ab8962855543e554fbee4de863da362d85029574`**. Raw financial response is retained locally and excluded from publication; no redistribution license is inferred. The committed [WOFL-CONTEXT.json](WOFL-CONTEXT.json) is a nonfinancial provenance projection.

The response reported exact mint `EhxwYnkgFB5aJcU7xeR9toJk9tk8PGKSSzpA96UgiFhX`, pool `DFVc4dG3WQBKntweaRRVfZNCkqxJHwUn55CYscbfW3ot` and quote `6GmAFSYs4gk3FDao5FzzySQpPZaWsa4rUJHacpMpUNgx`. This quote is **not WSOL**. A stablecoin peg, decimals, canonical pool, controller identity, finalized state and withdrawal rights are not inferred from that response. The new adapter preserves explicit quote identity/units; the older WSOL-specific engine is unchanged.

Provider generation time: unknown. Verified transaction instructions: **0**. Verified withdrawal-to-sell chains: **0**. Genuine prospective or economic samples: **0**. Founder's coordinated-launch/secondary-inventory observation remains a hypothesis awaiting A's underlying evidence, not an independently verified finding in this PR. `case-wofl.mjs` reproduces **INSUFFICIENT EVIDENCE** without network access.

## Verification scope

Local final result: **85/85 new tests, 89/89 original Second Wave tests, 9/9 Radar/discovery tests and 889/889 offline root tests; zero skips**. Typecheck, lint (zero errors; five unchanged warnings), production build and append-only/source-reproduction archive validation passed. A concurrently run scope check initially rejected Next.js's generated `next-env.d.ts` change; its failure log was retained locally, that generated file alone was restored byte-for-byte, and all 85 tests then passed. The guard was not modified. CI runs tests before the build sequentially.

The exact-head CI workflow runs the new adversarial suite and demo, all **89** original Second Wave tests in a worktree at their immutable reviewed commit, **9** unchanged Radar/discovery regressions and **889** existing offline root/app/security tests. Replaying the original tests at their pinned head preserves their historical byte-freeze guard; the new scope tests separately require all old implementation/test bytes to remain unchanged. No safety guard is deleted, weakened or reported as skipped success.

TypeScript, ESLint, optimized production build and archive validation against #316 are also required. Logs and exact final test counts are linked from the PR. No new browser/UI work is involved. Full `npm test` and the historical PostgreSQL/TLS suites are **not** represented as rerun: the repository-native no-SQL root runner explicitly reports that boundary. The new implementation has no SQL or database integration.

New regressions cover: eight reachable synthetic states; missing versus observed zero; withdrawals versus swaps; inventory reconciliation; raw overflow; duplicate/conflicting instructions; stale/future clocks; wrong mint/pool/quote; unpriced USD; shared funding false positives; roles/services exclusions; retention after transfers; isolated large purchases; declining demand; high remaining inventory; aligned absorption windows; holder growth during collapse; higher-low gaps; malformed prior detections; finite derived values; disappearing tokens; frozen failure/late first receipts; pool migration; control later qualifying; matched/unmatched denominators; source-OFF, local restart/partial-write/anchor checks; and exact-size friction identity/fees.

## Remaining dependencies and risks

1. A's published source contract and authenticated transaction/account/relationship bundle are absent. No true source compatibility or genuine classification is claimed.
2. Complete attributed inventory and funding coverage cannot be established from a market snapshot. Omitted accounts, unobserved refills, pool migration and custody misclassification can invalidate interpretation.
3. Reported volume/price and source labels are inputs, not independently authenticated by a pure function. Real rights, finality and exact-size quote validation belong at the reviewed source adapter.
4. Prospective capture, source approval, retention and any hosted integration remain separately gated. Local file custody is not a serverless durability service.
5. No demonstrated predictive edge, real executable return or independently validated sample. No deployment, hosted SQL, credentials, wallet action, spending, merge or activation occurred.

Smallest next step: A supplies its exact versioned evidence contract plus a bounded WOFL receipt bundle for independent offline reconciliation. C can consume the versioned output's explicit unknown state now; source or UI activation is not part of this draft.
