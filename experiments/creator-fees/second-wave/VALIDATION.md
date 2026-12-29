# Validation and evidence — no acquisition

Inspected #312 `b67c1326de305d188109bfa4315f4eb99a8b7268` and #314 `84fe3a1d41ed1b229b9c56b32362b44363e9ad4b`; both exact heads remained unchanged at publication preparation. Main was observed at `c499bb8c02b57fd7736aa3637de4ecd73874cb2f` and not used to rewrite the reviewed dependency. This is an isolated descendant of #314.

Actual local execution, Node24.22.3, same locked root dependencies:

- **87 focused tests**: six signals/seven states, raw-unit boundary, identities/receipts, missing versus zero coverage, funding/synchrony/churn, inconsistent inventories, zero/declining liquidity, first decisions and transitions, first-receipt locking, forward outcomes/controls, exact-size execution evidence, local file append/restart/anchors, path scope and suppression.
- **9 existing Radar V1/Discovery V2 tests**, unchanged.
- **889 existing non-SQL root cases**, unchanged; zero failures. `tests/native-pilot/root-offline.sh` stops before SQL/scheduler suites by design. Full `npm test`, PostgreSQL and SQLite execution were **not authorized or run** in this assignment.
- TypeScript passed. ESLint passed with **0 errors / 5 inherited warnings**. Production Next build passed, source/RPC OFF. Append-only/reproduction archive check against #314 passed. No dependency changed.
- Demo: **3 synthetic signals / 1 synthetic control**; at24h one measured signal is -90%, one not listed, one missing. One jointly observed matched spread is -95 percentage points. Missing-as-full-loss scenario is -96.67% across the3 signals. These intentionally adverse numbers are **synthetic**, not evidence of any real token's behavior or economic edge.
- Local synthetic compute measurement:25 trades /49 market points,100 evaluations, median2.264ms /p95 11.049ms. Includes validation; no network or storage latency. Not production/large-universe capacity evidence.

The first sandbox test attempts returned EPERM for child-process Git reads and an inherited test process. Those runs were not counted as passing. Re-execution with child-process support and the same provider/SQL blockers passed. Initial file-isolated reporter output showed file-level counts only; the focused harness uses `--test-isolation=none` to show actual individual cases. Original test logs remain local; no raw logs, profiles, screenshots or authenticated data are published.

Exact-head GitHub runner results belong to the draft PR Checks tab and PR description; they must not be inferred from local results. New CI checks out the exact PR head, installs the unchanged lockfile with ignore-scripts, runs the same non-SQL cases, typecheck/lint/build and archive verification. It has read-only repository permissions, no secrets, no dispatch/schedule/deploy step and no source requests. Existing native/SQL/browser workflow results are not claimed.

## Genuine evidence and integration

**Genuine new observations N=0; genuine prospective validation N=0.** No market or blockchain provider was contacted. Retained fee/account snapshots and mobile pilot price checkpoints do not supply a complete historical transaction/owner/impact/funding ledger. They cannot establish the six-signal conjunction or execution prices.

| Exploratory mint | Second Wave evidence available here | Classification |
|---|---|---|
| ST `D69K7CpWYCd3WxPsygBPBP9HoNdssAiEb2SRTWARfpcV` | No authenticated complete wave input | Unavailable |
| CIV `C1VDzq69QYzNvzbDipsA4ofCeFbenXarbnT6thgW7siP` | No authenticated complete wave input | Unavailable |
| Nemotron `Dq6yzGfuSub6K3adMhRB375AzFgyRZo31U95b3uiPtJ3` | No authenticated complete wave input | Unavailable |
| Freenet `4fLuSiBTiMsJRmYqnY5sGuVsaDR7UwRt3cZTur4npump` | Historical fee/account references do not provide required wave history | Unavailable; synthetic fixture is explicitly labeled |

Repeated GitHub searches found C #315 at `a6519e2cabd73fcc3135a63373c61cb419237c99`, but no published actual A nested wave contract. C's provisional history-array seam is not compatible with B's receipt-backed history object yet; fail closed, do not synthesize history. Actual A/B/C integration and a genuinely protected live Preview remain HOLD. This draft changes neither A detection nor C UI.

No hosted activation, SQL, credentials, scheduling, provisioning, spending, trading, merge or deployment. Existing protected Preview and source/security/recovery files are preserved by exact scope guards. Both Vercel project roots suppress only this new branch; Render skip marker is scoped to its commit. Rollback removes only the new modules/research files and branch flags, preserving all existing histories/counters/gates.
