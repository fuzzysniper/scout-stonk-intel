# REVIVAL V0: field-by-field evidence feasibility

**HOLD for acquisition and economic inference. Genuine eligible samples remain 0.** This review reads retained repository evidence only. It does not certify that previously retained provider data is licensed for a new research purpose. No raw financial values are republished. The frozen protocol, thresholds, estimands, evaluator and existing tests are unchanged.

Protocol: `REVIVAL-V0-B-1.0.0`, SHA-256 `12dc6f9c346f52f06bd14ecf8fdaa4b4da93900cd7090ac2c69d0a45227b3747`. Reviewed implementation: `76077854c4bcfb0a9b5ca20e78f5928903400582`. Exact hashes/counts and a reproducible metadata-only inspector are in [RETAINED_INVENTORY.json](RETAINED_INVENTORY.json) and `retained-inventory.mjs`.

## Retained evidence, not presumed reuse permission

| ID | Actual retained artifact | What is established locally | What is not established |
|---|---|---|---|
| R1 | `data/reward-snapshots.json` at the reviewed implementation | 603 records under seven exact mint keys; field inventory includes reward counters, holder count, quote identity and observation/provider clocks | Not 603 REVIVAL samples. No completed hourly market bars, executable routes, Pump.fun census or prospective outcomes. Earlier #151's 358 count described an older revision. Future research/retention rights not cleared here. |
| R2 | `docs/evidence/pair-reward-audit-2026-10-14.json` | All **28/28 original body hashes** match retained UTF-8 bytes; capture clocks span 2026-10-14 22:33:17–22:34:34 UTC. Exact provider identity at capture can be inspected | Hash agreement is integrity, not independent origin authentication, license, current truth, complete catalog or hourly history. Prices/financial quantities remain withheld. |
| R3 | `research/reward-candidates.json` | 16 pinned identity candidates; **0 canonical WSOL quote rows**; activation disabled. Catalog hash `7334efa7ccaaa8cf54d0eeb864cc407a0a4ca419dca92f94cab47467c957f7c6` | No candidate satisfies the required quote identity on this evidence. Pump.fun origin/graduation/first-event coverage and economic outcomes unavailable. Retention, raw redistribution and commercial use explicitly unverified. |
| R4 | `experiments/consumer-mvp/evidence/retained.ts` | Dated metadata projections with exact source references and original hashes | Explicit `financialQuantities: withheld`, `permission: unverified`; no authority to relabel raw data as research-licensed or fresh. |
| R5 | `docs/trader-pulse/SOURCES.md`, `docs/v4/market-rights-and-legacy-audit.md` | Prior official-document review of token-pairs endpoint, reported fields and 300 requests/min advertised limit | No verified complete universe, completed-hour cutoff, metric update clocks, retention or competing/derived-product permission. Existing live path not invoked or changed. |
| R6 | `docs/v4/ca-intelligence-244.md` and `ca-intelligence-244-sources.json` | Pinned Jupiter documentation revision and hashes; historical Tokens V2 rates, units and rights blockers | Rolling stats/update time are not completed UTC bars or executable prices. No current entitlement, source qualification or cross-source license established. |
| R7 | `docs/v4/helius-session-266.md` | Dated paid-account and documented ordinary-RPC pricing/debit evidence, with explicit remaining gates | Not a fresh balance, usable source grant, broad launch-history/market-data product or REVIVAL license. Three-call native lane cannot be repurposed. |
| R8 | B protocol, code and synthetic fixtures | First public protocol commitment, fixed definitions, reproducible synthetic mechanics and negative tests | No genuine market input, live source observation, rights, economic edge or external authentication. |

**Lawful-reuse answer:** our own protocol/code/synthetic fixtures can support engineering tests. R1–R4 support a limited internal provenance inventory, but their recorded rights are unresolved for this new use; none supplies a complete rights-cleared REVIVAL row. Do not infer permission from public Git history, hashes, a paid account or an existing application display.

## Common source envelope: every field, every use

These `SourceClockV1` fields apply independently to snapshot evidence, **each** bar, SOL regime evidence, execution evidence, executable USD conversion and failed-entry refund conversion. They must not all inherit one response-level clock when the underlying fields have different times.

| Field | Required evidence / meaning | Retained availability and prospective requirement |
|---|---|---|
| `kind` | Distinguish invented from retained original observations | R8 synthetic; R2 retained but not qualified for REVIVAL. Never relabel fixtures. |
| `id` | Stable original provider/source/schema identity | Partial R2/R4 metadata only; new source identity must be qualified. |
| `payloadHash` | Digest of **original** bytes, not reformatted JSON | R2 28 verified hashes; no qualifying market/route bytes. New original-byte receipts required. |
| `observedAt` | Metric/event UTC clock and declared semantics | R1/R2 provider times are for their fields, not completed bars or fills. Required REVIVAL clocks unavailable. |
| `receivedAt` | Trusted acquisition completion UTC | R2 has captures; cannot substitute those for metric/event time. New acquisition receipts required. |
| `availableAt` | Earliest time the research system genuinely possessed this version | Historical first availability for market outcomes unavailable; record prospectively, never reconstruct from today's download time or bar end. |
| `rights.analysis` | Written scope for this private prospective analysis | Unresolved. A boolean alone is not permission. |
| `rights.retention` | Raw/normalized/hash/error/audit retention and deletion/backup terms | Unresolved; existing transient-memory permissions do not cover a multi-month study. |
| `rights.derivatives` | Permission for private calculated outcomes and any later reporting | Unresolved; public financial publication remains separately withheld. |
| `rights.reference` | Attributable applicable terms/order/permission with expiry and provenance | No REVIVAL-specific clearance located; preserve immutable referenced approval and revocation handling. |

The frozen protocol also needs an acquisition envelope: **request start, response completion, status/error, exact endpoint/version, original byte count/hash, metric/window start/end, provider update time if present, and first availability**. B's `SourceClockV1` does not itself contain all these transport fields; retain a separately permission-cleared envelope linked by hash. This is a requirement, not a proposed A schema. Unknown provider time remains unknown; HTTP Date, slot, latest token `updatedAt` and acquisition time cannot replace it.

## Discovery input: `EvaluationSnapshotV1`

| Field | Required evidence | Existing / feasibility |
|---|---|---|
| `schema` | Exact versioned normalization contract | B version exists; A exact published contract still pending. |
| `chain` | Source-confirmed Solana mainnet identity | R2 reports Solana identities, but no eligible cohort. Never infer network from ticker. |
| `mint` | Original exact decoded 32-byte mint | Partial R2–R4 identities; no qualifying WSOL cohort. Preserve even after delisting. |
| `pool` | Exact pool account and base/quote/program association | Partial provider pool identities only; canonical Pump.fun graduation relationship unavailable. |
| `quoteMint` | Canonical WSOL mint `So11111111111111111111111111111111111111112` | R3 has zero matching rows. Native SOL UI labels must resolve to the actual quote asset. |
| `origin` | Pump.fun launch program/event evidence | Unavailable. A symbol, suffix, venue tag or current listing is insufficient. |
| `graduated` | Actual graduation event and then-known canonical pool | Unavailable; do not infer from token age or current price. |
| `canonicalPoolVerified` | Independently checked canonical relationship at that time | Unavailable. Do not choose the later surviving/highest-liquidity pool. |
| `capBasis` | Verified **circulating market capitalization**, methodology and circulating supply | Unavailable for eligible mints; `marketCap` label alone insufficient if provider substitutes FDV. |
| `capUsd` | Time-aligned price and circulation-based cap in USD | Isolated old reported figures do not qualify; no cap-to-fill conversion. |
| `priorPeakUsd` | Maximum **previously observed** cap under the fixed observation cadence | Unavailable. Future ATH, retrospective maxima or selectively backfilled peaks forbidden. |
| `liquidityUsd` | Sourced pool/asset-specific liquidity with original clock | Old reported liquidity, if present, is point evidence only; not executable depth or census. |
| `mintedAt` | Actual mint creation time, confidence/precision and first availability | Unavailable for eligible universe. Pool creation is not mint creation; finalized slot is not exact UTC. Ambiguous boundary => withhold. |
| `peakAt` | Original observation time of the prior cap maximum | Unavailable; a chart's eventual ATH date is not a causal observation. |
| `peakKnownAt` | When that exact prior cap evidence became available | Cannot be reconstructed after the decision without an authentic then-available record. |
| `hourEnd` | Exact completed UTC hour boundary | Can be specified locally, but genuine complete bar data unavailable. |
| `evaluatedAt` | Actual deterministic detection/receipt time | No historical qualifying evaluations retained. Record real processing latency, not candle close. |
| `historyFromGenesis` | Birth enrollment, prior-cap history, first-possible-event coverage and absence of unrecorded prior signals | Unavailable. Never set from a current lookup or a small retained sample. |
| `bars` | Seven contiguous, complete, unrevised hourly observations with then-available clocks | Unavailable. Rolling screener 1h counters cannot be differenced into exact bars. |
| `evidence` | Complete common source envelope above | Partial R2 transport/hash evidence only; no eligible snapshot. |
| `solSevenDayReturn` | Broad SOL prior-7d return fixed before the signal | Unavailable. Needed for regime checks, not a new optimized V0 filter. |
| `solRegimeEvidence` | Separate source/clock proof for that return | Unavailable. Unsupported regime label stays unknown. |

## Hourly observations: `HourBarV1` (all seven individually)

| Field | Required evidence | Existing / feasibility |
|---|---|---|
| `mint` | Exact token identity | No qualified hourly series. |
| `pool` | Same verified pool for the bar, with pool-change history retained | No qualified series; do not splice old and new pools. |
| `quoteMint` | Canonical SOL/WSOL relationship | No qualified hourly series. |
| `start` | UTC start inclusive | Unavailable in retained screener rolling windows. |
| `end` | UTC end exclusive, exactly start +1h | Unavailable for genuine retained hourly market series. |
| `complete` | Complete source coverage or explicit missing intervals | Unavailable. A response arriving after an hour is not completeness proof. |
| `revision` | Original accepted revision, conflict/revision ledger | Unavailable. Late correction preserved separately, never favorable replacement. |
| `volumeUsd` | Defined side/accounting and original conversion into USD | Unavailable for completed hours. Missing is unknown; observed zero is zero. Volume is turnover, not organic demand. |
| `openUsd` | First defined price in the completed interval | Unavailable. Empty intervals need explicit semantics, not carried prices. |
| `closeUsd` | Last defined price in the same completed interval | Unavailable. Positive close/open is a signal condition, not an executable return. |
| `evidence` | Per-bar clock, first availability, bytes, source and rights | Unavailable. Publication must meet the frozen 120-second deadline. |

The six baseline hours must have positive volume to qualify; a genuine zero is a **known nonqualification**, not a transport outage. The new adversarial test documents a current B limitation: rejecting a zero baseline also omits that hour from `evaluated`, so a later positive candidate can get `FIRST_EVENT_HISTORY_GAP`. **HOLD for genuine cohort acceptance until this coverage/nonqualification distinction is independently reconciled without changing the signal threshold.** This review leaves the accepted engine and existing tests untouched; the limitation is not disguised as a passing economic case.

## Economic validation: `ExecutableObservationV1`

| Field | Required evidence | Existing / feasibility |
|---|---|---|
| `mint` | Original exact acquired/sold mint | No qualifying executable observation. |
| `pool` | Original admitted pool, route/program evidence | Unavailable; pool migration is not permission to substitute a convenient exit. |
| `quoteMint` | Exact WSOL quote | Unavailable for executable retained samples. |
| `side` | Buy versus sell direction | Must be explicit in each exact-size quote. |
| `at` | First genuinely available executable observation at/after target within tolerance | Unavailable historically; never use candle timestamp/high/mid-price. |
| `evidence` | Original executable-evidence envelope | No qualifying route receipts retained. |
| `kind` | Quote versus independently observed failure | An HTTP timeout/404/screener disappearance is not a demonstrated failed exit. |
| `poolType` | Verified constant-product model and program version | Unavailable for target cohort. CLMM/DLMM unsupported by frozen evaluator. |
| `restrictionsChecked` | Relevant transfer restrictions and simulation assumptions verified | Unavailable; null mint authority is not sellability. |
| `transferFeeBps` | Explicit verified zero transfer fees | Unavailable; unknown is not zero. Nonzero/unsupported tokens withheld, counted in coverage. |
| `reserveToken` | Original integer base reserve at the quoted state | Unavailable; market cap and USD liquidity cannot substitute. |
| `reserveQuote` | Original integer WSOL reserve at same state | Unavailable; reserves alone do not guarantee execution. |
| `feeBps` | All pool/protocol/creator/routing fees applicable to this route/state | Unavailable. No inherited default from a different venue/market-cap tier. |
| `solUsdMicros` | Directional executable SOL/USD conversion price in exact units | Unavailable; USD mark prices are insufficient. |
| `conversionCostBps` | Actual quoted conversion spread/fees, clearly separated | Unavailable; cannot assume frictionless SOL/USD. |
| `txFeeLamports` | All-in applicable transaction cost, including failure-cost assumptions | Unavailable; simulated quote is not proof fees were actually paid. |
| `costComponents.base` | Source-supported base fee | Unavailable for planned transaction. |
| `costComponents.priority` | Source-supported priority fee | Unavailable; historical successful transaction average is not this attempt's fee. |
| `costComponents.accountCreation` | Applicable account/rent cost | Unavailable; no invented account existence or refund. |
| `costComponents.other` | Other nonrefundable costs including conversion where applicable | Must be evidenced, with explicit zero if genuinely zero. |
| `exitFeeReserveLamports` | Prospectively reserved exit cost within declared cap | Planning value, not a sourced holding; cannot borrow or retroactively resize. |
| `conversionEvidence.executable` | Supported exact conversion quote/route, not a boolean assertion | Unavailable. |
| `conversionEvidence.direction` | USD→SOL on entry, SOL→USD on exit | Unavailable; do not reuse a buy-side quote in reverse. |
| `conversionEvidence.source` | Common source fields, including fresh clocks/rights | Unavailable. |
| `quote.simulationPassed` | Read-only simulation result with exact route, amount and state assumptions | Unavailable. Paper token balances/recipient accounts need an explicitly qualified simulation model; no wallet/funding/transaction submission permitted. |
| `quote.inputAtoms` | Exact notional-dependent atomic amount | Must reflect $25/$100/$500, fees and prior modeled token quantity; unavailable now. |
| `quote.outputAtoms` | Original quote output consistent with depth and fees | Unavailable. Not a candle-derived fill or later favorable quote. |
| `quote.minOutputAtoms` | Original minimum received / slippage contract | Unavailable; no assumed execution guarantee. |
| `quote.validUntil` | Evidence validity at first availability and entry/exit time | Unavailable; cached quote expiry is not refreshed locally. |
| `failure` | Specific observed unfillable/removed-liquidity evidence | Unavailable; absence alone => missing evidence. |
| `failureConfirmed` | Independent proof under declared route/simulation scope | Unavailable; distinguish modeled rejection from a real paid failed transaction. |
| `failureRefundConversion.executable` | Executable conversion of remaining modeled SOL after failed entry | Unavailable; without it cash valuation stays unknown. |
| `failureRefundConversion.direction` | Explicit SOL→USD | Unavailable. |
| `failureRefundConversion.source` | Common source fields and first availability | Unavailable. |
| `failureRefundConversion.solUsdMicros` | Original exact-unit conversion price | Unavailable. |
| `failureRefundConversion.feeBps` | Applicable conversion fee | Unavailable. |
| `failureRefundConversion.transactionFeeLamports` | Applicable additional refund/conversion transaction cost | Unavailable; zero only if evidenced, not because no real trade was submitted. |

Each 1/6/24/72h horizon, size, delay/slippage/fee scenario needs the appropriate amount/state evidence. A primary $100 quote cannot silently validate $500 or a later time. A quote API alone may never establish all fields. Do not set `simulationPassed`, fee-zero or failure-confirmed flags to make a pipeline look complete.

## Study, controls, coverage and review inputs

| Input | Required evidence / status |
|---|---|
| `schema` | B's study input version exists; not an A contract. |
| `protocolDigest` | Frozen public commitment exists and remains byte-identical. |
| `kind` | Genuine/retained/synthetic origin must be independently established; current demos synthetic. |
| `datasetId` | Immutable dataset identity with version and manifest; no genuine study dataset yet. |
| `asOf` | Actual evaluation cutoff, without future observations; not a fabricated current timestamp. |
| `enrollmentAnchor` | Prespecified earliest enrolled UTC day, not first profitable signal; no session selected here. |
| `snapshots` | Complete eligible-universe observation ledger with nonqualifying and missing slots; unavailable. |
| `observations` | Exact-size delayed-entry/exit/failure evidence tied to original decisions; unavailable. |
| `scenarioObservations` | Independently clocked amount-specific secondary/stress evidence; unavailable. |
| `review.protocolDigest` | Must match original witnessed protocol, not an amended favorable result. |
| `review.registrationWitnessedAt` | Independent commitment before enrollment/outcomes; original GitHub protocol checkpoint available, new cohort registration absent. |
| `review.datasetDigest` | Exact retained dataset bytes and ordered receipts; unavailable for genuine study. |
| `review.externalReviewDigest` | Actual independent review artifact, not a dummy hash; unavailable. |
| `review.rightsAndAuthenticityReviewed` | Real review of all original sources, permissions and clocks; not established by this code. |
| `coverage.expectedEvaluations` | Count from complete birth/graduation enumeration and fixed age/time slots, including dead/unindexed/upper-bound breaches; unavailable. |
| `coverage.pointInTimeUniverseDigest` | Independently auditable original universe membership/checkpoints; unavailable. |
| `coverage.includesDeadAndUnindexed` | Evidence of enumeration/tombstones/gaps, not an assertion based on current listings; unavailable. |
| Matched-control age/cap/drawdown/liquidity | Same-time pre-signal snapshot values; all four unavailable for a complete eligible universe. Calipers remain frozen. |
| Momentum and seeded random controls | Same-time eligible non-signal population; do not exclude later qualifiers/deaths. Complete population unavailable. |
| First-event and primary-role uniqueness | Exact mint ledger across pools, strategies and time splits, with preserved prior roles; mechanics exist, genuine ledger absent. |
| Cash / $1,000 capacity schedule | Fixed protocol assumptions; no genuine capital or portfolio balance claimed. |
| Holdout, block intervals, power and regimes | Frozen 28d/4d/≥84d design, 1,568-pair planning target and thresholds exist; achieved sample/variance/coverage remain unknown. |
| MAE/MFE | Time-ordered executable intrahorizon liquidation observations; unavailable. Candle extremes cannot fill gaps. |
| Holder persistence, creator/funding features | Optional secondary only. R1 holder counters do not prove identity-resolved ownership, retention, common control or demand; no new collection proposed. |

## What cannot be reconstructed causally

Today's screener cannot recover its past **missing/dead universe**, first availability, contemporaneous circulation methodology, revision history, original earlier peak known at detection, first qualifying signal, earlier fee/reserve state, first executable delayed quote, failed attempt or disappeared exit. Later archival transactions might support a *separate retrospectively reconstructed study* if licensed and complete; they cannot establish what this observer possessed then or replace the frozen prospective information set. Current holder counts do not reconstruct earlier owners or prove organic demand. Later pool identity or surviving liquidity cannot repair the original route. Do not convert unknown fields to zero, use future ATH/FDV, select a later best quote, or drop out-of-range/disappeared tokens after entry.
