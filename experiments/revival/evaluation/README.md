# REVIVAL B — offline, preregistered evaluation

**Current finding: INSUFFICIENT EVIDENCE. Genuine sample count: 0. Economic feasibility is not established.**

This is a disconnected evaluator, not a source collector, trading system, public signal or deployed financial claim. All demonstration identities, observations and outcomes are invented. No existing source, recovery, authentication, budget, STOP, release or application code is changed. Refs #149; #270 remains future research context, not activated.

## Frozen protocol and prior evidence

`protocol.json` version `REVIVAL-V0-B-1.0.0` was committed and published in protocol-only commit `286883a43e9b40c920145fa0ea8dcef666cbb633` **before implementing the demonstration or inspecting any genuine forward outcomes**. Its exact byte SHA-256 is:

`12dc6f9c346f52f06bd14ecf8fdaa4b4da93900cd7090ac2c69d0a45227b3747`

`core.mjs` verifies this digest on import. Later amendments require a new version and retained original; no amendment may be selected from favorable outcomes. GitHub records the public commitment, but a local digest alone is not an independent timestamp or proof of source truth.

Reviewed #149, #150, #151, #152, #266, #270, #274, #291 and #301. The earlier #151 audit describes 358 retained reward captures across seven fixed mints, with approximately 4.6–4.7-hour median gaps; these are **not** an eligible-universe census, completed hourly market series or executable entry/exit quotes. #152's price-path demonstrations are invented, not real outcomes. Existing native mint facts and holder samples cannot fill these gaps. No genuine forward input was downloaded or analyzed here. Existing Helius subscription evidence does not establish rights or coverage for this different research dataset.

Baseline private-beta ref independently verified at `1d32ba95343698af739b9893310e481f1888cbf0`; main separately observed at `f711b79d7fa5aac8acce2bc41c6a095bdd2d4dab`. This dependent draft changes neither. Scheduled collector history is untouched.

## What is executable

Agent-run commands from repository root (no founder terminal task):

```sh
node --test tests/revival-evaluation/*.test.mjs
node experiments/revival/evaluation/demo.mjs
```

- `core.mjs`: strict mint/pool/WSOL identity, clocks, original unrevisioned bars, independent V0 eligibility, first-event coverage and deterministic controls.
- `execution.mjs`: exact-size constant-product quote evaluation with integer token atoms/lamports/USD micros, explicit pool and transaction costs, SOL conversion, impact, minimum received, 1% adverse execution haircut and bounded entry/exit timing. Public candle highs, closes, cap and liquidity totals never become fills.
- `analysis.mjs`: denominators, failed/missing separation, tails, winner contribution, matched week-block bootstrap, chronological split, fixed-capital capacity and conservative state gates.
- `study.mjs`: complete offline cohort orchestration and held-out comparisons. `evaluateStudy(object)` does not read arbitrary paths or acquire anything. Each input outcome remains subject to identity, clock, fee and rights checks.
- `contract.ts`: versioned B input and mobile-readable report interface. `synthetic.mjs` / `demo.mjs`: reproducible invented mechanics, never genuine evidence.

The engine supports only canonical SOL/WSOL **constant-product** pools with explicit zero transfer fees and resolved transfer restrictions. CLMM/DLMM, transfer-tax tokens, unsupported extensions, unknown fees, multi-hop routing and unknown executable conversion remain withheld. This coverage restriction is visible; it must not become an exclusion of losses after outcomes are known.

## Causal selection and missingness

Each completed UTC hour uses exactly seven contiguous bars: the current completed hour and six preceding complete positive-volume baseline hours. Bars must have been available within 120 seconds of their own close. Evaluation also occurs within 120 seconds of the current close. Conflicts, revisions and delayed backfills are rejected, not used selectively.

First-event admission requires every hourly evaluation from the first possible age-48h hour through the signal. The `historyFromGenesis` source assertion alone is insufficient; missing evaluations prevent first-event acceptance. An independently reviewed universe census must also account for unindexed, dead and missing mints/hours. Supplied-record acceptance is **not** universe coverage. Public API catalogs are not presumed exhaustive.

Entry target is actual detection receipt +300 seconds, with an inclusive 300-second availability tolerance. Exit target is actual modeled entry +24h, with the same tolerance. The earliest observation for that exact mint/side wins; an invalid, failed or conflicting first observation cannot be skipped for a later profitable quote. Evidence must be at most 30 seconds old, available at execution, and valid at that time. No retry is modeled.

| Observation | Primary treatment |
|---|---|
| Confirmed entry failure | Retain cash minus evidenced conversion/attempt costs; no retry |
| No usable entry evidence | Unknown opportunity; retained in counts; cash-only and full-loss sensitivities separate |
| Confirmed failed exit / removed liquidity | Zero token proceeds, evidenced costs, unused reserved fee cash preserved |
| Missing/invalid exit evidence | Unknown, **not** a confirmed rug; full-loss downside and unbounded upside |
| Horizon not complete | Censored, visible in counts; never a closed winner |
| Unknown fee/restriction/quote conversion | Withheld; zero is not imputed |

Quotes and route simulations are evidence for a **modeled historical execution**, not proof an order would actually have landed. Transaction fees include base, priority, account creation and other nonrefundable costs; their sum must match. A pre-reserved, capped exit-fee balance prevents borrowing to exit. No rent refund is invented. MEV/adverse execution is a declared stress haircut, not measured protection. USD conversion on each leg requires its own executable evidence. Integer outputs round down; rounding remainder stays cash.

## Comparators, estimand and capital

Primary estimand: mean 24h net-return difference between a first signal and its pre-outcome matched distressed control, intention-to-attempt among **matchable** signals. Resolved-only summaries are labeled conditional; unknown pairs have no finite upper bound and cannot establish positive edge. Unmatched signals remain in the report with reasons and all-signal cash comparison. Results do not generalize automatically to unmatched signals.

Controls are selected from the same hour's then-eligible distressed universe, observable by detection. Matching uses fixed age/cap/liquidity ratio calipers and drawdown distance; ties use exact mint. No replacement in the primary analysis. A mint already used as control is not counted again as a primary signal, but its later signal remains in all-signal reporting. Controls that later qualify or die are never removed. Momentum selects the largest then-observed positive hourly return; random selection uses a fixed SHA-256 seed order. Cash is nominal zero, not inflation-adjusted.

The opportunity estimand does **not** assume $100 can fund every overlapping trade. A separate $1,000, ten-slot, noncompounding schedule reserves each $100 through the latest possible exit and reports capacity exclusions. It is a capacity schedule, not portfolio NAV/P&L. Cross-mint common ownership/funding is not established by shared transactions; no creator/funding features tune V0.

## Inference, sensitivity and falsification

The anchor is the first enrolled evaluation day, not the first winner/signal. First 28 complete UTC days: development. Next four days: embargo (longer than the 72h secondary horizon plus tolerances). Next at least 84 days: untouched held-out evaluation. Enrollment and protocol commitment must precede outcomes. Development results cannot tune this V0 and then be relabeled held-out. Same exact mint is assigned once across primary roles before splitting.

Power planning uses a 5 percentage-point matched advantage, paired SD 0.50, 80% power, two-sided 5% alpha and design effect 2: **1,568 resolved held-out pairs**, at least 12 UTC-week blocks and at least 100 pairs in each pre-signal SOL 7d-return regime. These are planning assumptions, not empirical variance or a power guarantee. Heavy tails may require substantially more data. Report mean, median, 5th percentile, worst-5% mean, win rate, expectancy, exitability, top-one/top-five positive contribution and leave-winner-out differences. No winsorization hides winners or rugs.

Uncertainty uses 2,000 deterministic UTC-week block bootstrap replicates, keeping each matched pair intact. Unknown cross-week/creator dependence and infinite/unstable-tail risks remain; an interval is not proof against them. Twelve blocks is a minimum, not certainty. Regime labels need a source-clocked historical SOL return; an unsupported label remains unknown.

Secondary horizons: 1/6/72h; sizes: $25/$500; delays: 10/15min after detection; slippage: 2%/5%; doubled modeled fees. Each size/stress requires exact-size quote evidence. Use `scenarioObservations[scenarioKey(options)]` for a separately captured scenario; missing size-specific evidence remains unknown, not rescaled from a $100 mid-price. Sampled executable liquidation MAE/MFE exclude unknown intervals and never claim true path extrema. Creator distribution, holder persistence and funding concentration remain descriptive future analyses only when legitimate historical records exist.

`PROMISING — REQUIRES PROSPECTIVE VALIDATION` needs independently reviewed genuine evidence, chronology, >=95% universe and resolved-outcome coverage, >=95% exitability, the sample/regime gates, no unresolved primary pair, positive stress results, lower paired CI >5 percentage points, positive leave-top-five and both regime means, and top-five contribution <=50%. Missing upper bounds prevent a positive claim. An adequate resolved cohort failing these tests yields `NO DEMONSTRATED EDGE`; a deficient cohort yields `INSUFFICIENT EVIDENCE`. `REPLICATED UNDER DECLARED CONDITIONS` is reserved for a later independently preregistered prospective cohort and separate external review; this one-cohort engine cannot issue it.

Falsifiers: net held-out advantage below the threshold; costs/delay/failed exits erase it; only a few winners or one regime explain it; prospective replication fails. Unavailable inputs/rights falsify launch readiness, not the underlying economic hypothesis. Secondary results cannot rescue a failed primary.

## Mobile report handoff and limits

C should lead with **state · genuine N · matched N · coverage · unknown exits**. Show synthetic status permanently. Fold statistics, source clocks, receipt hashes, protocol digest and limitations one tap deeper. Null is unknown, zero is measured zero. Do not show a probability, buy/sell action, safety badge, ranking or positive-return teaser from this demo. No new UI is implemented here.

A exact-contract compatibility is pending until its published immutable checkpoint can be compared. B uses an isolated strict adapter, not a guessed import or permissive alias. Integration must retain original mint, quote, pool, receipt and first-availability clocks, bar revision status, cap basis and universe-coverage evidence. A signal alone cannot supply executable outcomes. C's separate #303 work is untouched.

All retained input rights, original payload hashes and review attestations are **claims to verify independently**. This evaluator does not cryptographically authenticate a provider, establish a license or authorize publication. Genuine private figures remain unpublished unless separately permitted. No source collection, private API call, SQL, wallet, secrets, paid services, storage installation, deployment or release is performed or authorized.

Rollback: discard this draft or remove only its isolated research/tests/new read-only CI and its exact branch suppression entry. There is no external state or counter to reset.
