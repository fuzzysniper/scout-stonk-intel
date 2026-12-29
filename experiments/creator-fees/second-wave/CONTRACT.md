# B integration contract — provisional nested schema

`import {evaluateWave} from '../private-preview/lib/wave-score.mjs'`

Function is synchronous, deterministic and side-effect free. All input timestamps are positive safe-integer UTC milliseconds. Raw token/quote amounts are canonical unsigned u64 strings; calculations retain BigInt, report raw quantities as strings. No decimal count or quote/USD conversion is guessed. Exactly matched base mint, pool and canonical WSOL are required. SOL-only/native account inputs need A's explicit normalization, not string substitution here.

**Verified A checkpoint: unavailable.** Only the user-specified `wave-v1` envelope/trade field names are established. None of the following nested profiles is asserted to be A's actual schema. A mismatch returns insufficient evidence. This version supports no source acquisition.

## Snapshot

```text
version: "wave-v1"
mint, pool, quoteMint: exact 32-byte base58 addresses (WSOL quote only)
asOf: decision receipt clock
trades[]: {ts,slot,signature,index,side,wallet,baseRaw,quoteRaw,usd,priceUsd}
coverage: {
  profile: "wave-b-coverage/1", knownAt, tradeEvidenceIds[],
  intervals: [{start,end,complete,knownAt,evidenceIds[]}]
}
wallets: {
  profile: "wave-b-wallets/1",
  protocolAccounts[], protocolAccountsComplete: boolean,
  balances: [{wallet,at,raw,sellableRaw:string|null,movementsComplete,knownAt,evidenceIds[]}]
}
evidence[]: {id,source,sha256,receivedAt,sourceAt:number|null,mint,pool,quoteMint}
```

Trades are ordered by `ts`; `(signature,index)` is unique. A signature decodes to exactly 64 bytes and cannot have conflicting slots/timestamps. `side` is buy/sell relative to exact base mint. `usd`/`priceUsd` are finite positive supplied evidence, not computed from market cap or an arbitrary quote peg. Unsupported quote conversion must not enter this profile. Input `index` is A's stable flattened instruction identifier; do not silently collapse inner instructions.

Intervals describe complete classified trade/movement coverage, not merely page requests succeeding. An observed complete zero-trade interval is valid coverage; absent or incomplete intervals are gaps. Every referenced evidence ID exists, matches all three identities, and was received no later than the fact's `knownAt`, which cannot exceed `asOf`. Historical facts have event time <= knownAt. Hash shape does not authenticate source truth.

## History

```text
version: "wave-history-b/1", profile: "wave-b-input/1", synthetic: boolean
mint,pool,quoteMint,start,knownAt
market[]: {ts,priceUsd,liquidityUsd,knownAt,evidenceIds[]}
early?, holdings?: {at,complete,members:[{wallet,raw}],knownAt,evidenceIds[]}
creators[]: {wallet,at,knownAt,evidenceIds[]}; creatorsComplete: boolean
links[]: {kind:"common_funder"|"synchronized",wallets[],at,knownAt,evidenceIds[]}
linksComplete: boolean
impacts[]: {signature,index,preMidUsd,postMidUsd,knownAt,evidenceIds[]}
extractions[]: {kind:"liquidity_remove"|"creator_fee_claim",wallet,ts,usd,knownAt,evidenceIds[]}
extractionsComplete: boolean
distribution?: {at,basis:"owner_aggregated",complete,supplyRaw,owners:[{wallet,raw}],knownAt,evidenceIds[]}
previous?: {version:"wave-score/1",mint,pool,quoteMint,asOf,state}
```

Market history has strictly ascending unique timestamps, no future/late facts, at most 5m gaps through consolidation, and a current point at/after the completed-window boundary no more than 5m old. History start is captured lookback, **not** launch time. Early cohort selection must be established without future outcome selection; membership is a supplied scoped cohort, not the entire distribution. Opening holdings should precede consolidation. Complete raw owner coverage must sum exactly to supply; partial coverage is explicit. Protocol supply exclusions affect numerators, never silently shrink the supply denominator.

Receipt-backed balance movements must reconcile opening + buys - sells to current inventory. Unclassified transfers, missing balances or inconsistent inventory make exhaustion/retention unknown. Any transfer-bearing series without complete movement evidence must mark `movementsComplete:false`; a falling balance is never promoted to a sale. Funding links may include intermediaries not selected as accumulators. Every connected group counts once; no shared-funding fact proves common ownership. At most 50,000 automatic synchrony pair comparisons; cap exhaustion makes independence unknown.

## Output for C

```text
version: "wave-score/1"; asOf; mint,pool,quoteMint (validated results)
state: one of the seven declared states
signals: {
 initialReset, farmerExhaustion, sellerExhaustion,
 walletConvergence, demandReignition, distributionRisk
}
Each signal: {status:"supported"|"contradicted"|"unknown",metrics,evidenceIds[],limits[]}
coverage: {valid,gaps[],unknownSignals[],tradeCount,completedWindows[],marketPoints}
evidence[]: original receipt references with source clocks
contradictions[]; invalidationConditions[]
transition: {from,to,at,previousAt,changed}
synthetic; integration; inputVersion; inputProfile
activate:false; genuineValidation:false; limitations[]
```

Malformed inputs return `INSUFFICIENT EVIDENCE`, `coverage.valid:false`, categorical gaps, `signals:{}`, null transition/asOf, and OFF flags. The caller must retain original input separately, never display a stale prior success as current. All percentages in metrics are measured ratios with named denominators, not confidence. BigInt ratios are displayed to six decimal places; raw strings/denominators remain authoritative and the sellability threshold uses exact integer cross-multiplication. Render unknown values as unknown; do not translate a low risk flag count to safe or an experimental state to a recommendation.

## Offline event/report contract

`appendEvent(records,event)` returns a new hash-chained array. `replay(records,{expectedHead})` validates the protocol, sequence, prior hash, immutable inputs and monotonic receipt time. No dynamic engine versions are loaded. Events always carry `{kind,at,synthetic,activate:false}`:

- `scan`: `{universe:{scope,complete,expected},candidates:[{mint,pool,quoteMint,snapshot,history,execution?}]}`. Entire expected denominator must be declared; scope is finite observed coverage. Max200 per event. A missing or invalid candidate still becomes a failure/decision record. Duplicate mint in a scan fails closed; record a separate failure event rather than select a favorable pool.
- `observation`: `{mint,pool,quoteMint,status,sourceAt,source,responseSha256,priceUsd?,liquidityUsd?,removalEvidenceSha256?,execution?}`. Status observed/not_listed/source_error/confirmed_pool_removed. Timeout can have null source clock/hash. An invalid first receipt remains preserved and blocks favorable replacement.
- `failure`: `{code,mint?}` categorical uppercase/underscore code only; no raw error body.
- `tick`: offline clock advance; proves missing horizons, not a scheduled execution.

`execution` optionally maps `100/500/1000` to #314's exact-size quote fields plus `quoteMint`, with immutable mint/pool/side/size/time/synthetic binding. No source quotes are acquired by this engine.

`researchReport` returns `wave-research-report/1`, frozen protocol/head, source-OFF, **genuineProspectiveSamples:0**, conclusion, scan/failure/first-eligibility coverage, separate synthetic/exploratory/prospective-unverified cohorts, role/horizon denominators, matched comparisons, sampled paths and first-eligible supplemental outcomes. It is suitable for a compact mobile card: state/age, core evidence gaps, observed versus missing N, median price change, matched spread if jointly observed, and an explicit unavailable execution result. Full source/economic details stay accessible.

The four named case mints are permanently exploratory if genuine data is later supplied. All declared genuine input remains **unverified** until a new reviewed contract/source-authentication integration. There is no switch to manufacture a genuine sample from a test fixture.
