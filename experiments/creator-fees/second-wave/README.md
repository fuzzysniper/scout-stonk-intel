# Second Wave B v1 — offline, SOURCE OFF

`evaluateWave(snapshot, history)` is a deterministic experimental state machine, not a probability of profit. No validated predictive edge exists. Genuine prospective samples **N=0**. No new source requests occurred. The four named mints are exploratory identifiers; their fixture prices/trades are **synthetic**, never a live classification.

Base #312 `b67c1326de305d188109bfa4315f4eb99a8b7268`, dependent on #314 `84fe3a1d41ed1b229b9c56b32362b44363e9ad4b`. Related #149 / #274. Hosted worker, SQLite journal, admission/STOP, detection V1/V2, REVIVAL preregistration, UI, releases and source gates are unchanged. No previous Second Wave files were found in the inspected local worktrees. New functionality is separate from the existing journals and scheduler.

## Run without services

With the repository's locked dependencies installed, Node 24.22.3:

```sh
export NODE_OPTIONS="--import=$PWD/tests/security114/local-only.mjs --import=$PWD/tests/native-postgres/no-database.mjs"
node --test --test-isolation=none experiments/creator-fees/second-wave/test/*.test.mjs
node experiments/creator-fees/second-wave/demo.mjs
```

The demo covers a rising snapshot that reverses by 24h, a matched control, disappearance, a missing candidate, stale data, funding dependence and collapsed liquidity. It prints synthetic results and `activate:false`. No SQL, RPC, provider, wallet or browser is involved. Hashes are integrity receipts, not independently authenticated sources.

## State and evidence semantics

| Signal | Required evidence / denominator | What it does not establish |
|---|---|---|
| Initial reset | Sampled past expansion, prior observed peak, 60-minute completed consolidation, range and liquidity at the same timestamps | ATH, complete intraperiod extremes, renewed demand |
| Farmer exhaustion | Explicit captured early cohort, opening/current raw balances, all intervening movements reconciled to classified trades, documented sellability | Every early whale, intent, balance decreases as sales |
| Seller exhaustion | Three equal completed 15-minute UTC windows; sell USD/raw units, unique sellers, large sells, per-instruction pool-mid impact; demand retained | Demand when buyers also disappear, price impact inferred from candle closes |
| Wallet convergence | Retained-purchase lower bounds, repeated net positive windows, protocol exclusions, funding/synchrony components and churn | Wallets as people, proven independent ownership, absence of unobserved funding links |
| Demand reignition | Buyer diversity, pre-window returning participants, two consecutive accelerations, sustained net USD flow and buy share | Organic demand from trade counts; lifetime-new wallets |
| Distribution risk | Supplied owner-aggregated raw balances / exact supply, creator sales, classified LP removal and fee events, liquidity trajectory | Sampled token accounts as full holders; USD liquidity loss as proven withdrawal; fees as holder returns |

Each signal returns `supported`, `contradicted` or `unknown`, named metrics/denominators, evidence IDs and limitations. `distributionRisk: contradicted` means the declared flags were not found in supplied complete inputs; it is **not** a safety certification. Missing secondary evidence blocks ACCUMULATING/REAWAKENING while a supported historical RESET may remain visible. Missing core coverage produces INSUFFICIENT EVIDENCE. An actually observed risk can produce DISTRIBUTING without a complete holder census. A price breakdown invalidates reaccumulation. Already observed breakout is EXPANDING, never relabeled a pre-breakout discovery.

States: **INSUFFICIENT EVIDENCE / DORMANT / RESET / ACCUMULATING / REAWAKENING / EXPANDING / DISTRIBUTING**. Every result has contradictions, invalidation conditions, an as-of timestamp and a prior-decision transition. Input errors fail closed; callers retain the original envelope for audit. No aggregate score, win probability or confidence percentage is generated.

## Contract integration HOLD

The known A envelope/trade fields are used exactly. A's actual nested `wave-v1` schema/checkpoint was not published when inspected. The explicit B nested profiles in [CONTRACT.md](CONTRACT.md) are provisional. They are **not invented A compatibility**. Unsupported profiles, `history=[]`, unverified quote denominations and missing evidence remain insufficient. C #315's proposed `collectWave → evaluateWave(snapshot,[])` seam therefore needs a real, receipt-backed history adapter; it must not turn missing history into a synthetic success.

A must supply exact-mint/pool/WSOL identities, per-trade receipts and unit/quote normalization, complete coverage including zero intervals, historical snapshots known by decision time, account classification, movement reconciliation and corroborating impact/funding/creator evidence. B tests the adapter against A's exact published commit before claiming interoperability. Future detection changes require a new version/digest and separate cohorts; no retrospective threshold tuning of this frozen version.

## Prospective recorder

`appendEvent`, `replay`, `researchReport` accept bounded, versioned offline scan/observation/failure/tick events. Each decision is calculated from the contemporaneous input and hashed. The previous state comes from the journal, not a caller override. No past decisions are updated when future data arrives. First eligibility per mint is immutable across changing pools; the enrolled pool remains pinned. Controls are selected deterministically from the same scan using only drawdown, liquidity and covered-lookback calipers. Unknown age/cap are not fabricated matching features.

Primary first-eligible signals exclude already-enrolled controls. A control that later qualifies remains a control; its first eligibility and outcomes are reported separately, never dropped or pooled into primary results. Non-triggering/invalid candidates and incomplete-universe denominators remain in scans and decisions. Failed scans get categorical failure records, not silent deletion. This is a finite observed universe, not complete Solana coverage.

Horizons: 15m, 1h, 6h, 24h from actual decision time. Take the **first** same-mint receipt during `[due, due+3m]`; an invalid/wrong-pool/stale/error first receipt cannot be replaced favorably. Source timestamp must be at/after due and at most 60 seconds behind receipt for a measured price. A late receipt remains in history but cannot repair an expired checkpoint. `not_listed`, `source_error`, `confirmed_pool_removed`, invalid receipt, missing, pending and observed returns are separate. Removal requires its own evidence hash; source authenticity remains external. No disappearance is automatically a zero price or a realized loss.

Reports show price-return means/medians, +50%/+100%, previous observed high reclaim, sampled adverse/max excursions, liquidity changes, matched spreads and all missing denominators. Day-cluster descriptive uncertainty is withheld below 100 measured entries/20 days; multiday regime/selection/heavy-tail limitations remain. Missing-as-full-loss is an adverse scenario, not a measured loss or economic bound. No predictive classification is upgraded from INSUFFICIENT EVIDENCE in this unreconciled prototype.

$100/$500/$1,000 economics reuse #314's unchanged pure exact-size quote evaluator, with additional mint/pool/quote/side/time binding. Entry quote must be contemporaneous with the decision, not a stale earlier price; exit sells the exact tokens acquired. Known fees, slippage, transaction costs, conversion and route restrictions are mandatory. Otherwise estimated execution returns stay **unavailable**. Quotes are estimates, not fills. No arbitrary haircut converts aggregate liquidity into executable returns.

## Local file journal, not hosted custody

`file-journal.mjs` provides exclusive-lock, append-only JSONL with file/directory fsync, 64MB cap and explicit expected-head comparison. It refuses symlinks, stale expected heads, abandoned locks and partial tails. Keep the returned head receipt independently to detect truncation. A self-consistent local file without an independently retained anchor cannot prove preservation. A crash or uncertain append requires read-only reconciliation; there is no automatic lock clearing, history repair or retry. No encrypted-storage or tamper-proof-host claim. Do not put private wallet labels or credentials in these files.

## Remaining decisions and rollback

1. Reconcile actual A contract; independent B/C review of the provisional adapter and thresholds.
2. Supply lawfully retained authenticated history or separately authorize bounded prospective acquisition, rights, host/storage, retention and budget. None is authorized here.
3. Only then consider a separate protected-preview integration/activation. There is no new API, cron or source path in this PR.

Retire only this branch/modules/new journal if rejected; keep original worker history and release refs. No existing journal/STOP/counter is reset. Both Vercel project roots suppress this branch and the commit uses `[skip render]`. No deployment, SQL execution or genuine case-study observation is claimed.
