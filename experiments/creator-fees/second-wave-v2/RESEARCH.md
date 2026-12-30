# Separate frozen study / 2

Protocol digest: **`4d33be463830009d9fbbcde964e2363a31f9d006147dc650ca3cad9e520e7273`**.

`PROTOCOL.sha256` is SHA-256 of canonical `{INTELLIGENCE_VERSION, INTELLIGENCE_POLICY, STUDY}` exported by `research.mjs`. Every journal record binds it and its previous record hash. The immutable PR commit additionally pins implementation and this explanation. Freeze occurs before any genuine forward outcomes; genuine validated N remains zero. V1 and REVIVAL protocols/thresholds are unchanged and not pooled with this study.

## Descriptive rules, not calibrated predictions

| Condition | Rule |
|---|---|
| ACTIVE DISTRIBUTION | Positive confirmed launch-linked gross sales in complete current 15m trade/attribution window |
| DISTRIBUTION SLOWING | Three complete equal 15m windows; positive prior rates; each subsequent raw gross sale amount at most 80% of preceding amount |
| INDEPENDENT ACCUMULATION | Complete movements/relationships, at least three distinct-observed and unlinked retaining clusters; >=70% retained purchase lower bound, net buying in >=2 windows; aggregate net buys positive |
| ABSORBING SUPPLY | Supported accumulation, current-window net independent buys and launch-linked sales both positive, price at least 97% and liquidity at least 85% of start |
| POSSIBLE EXHAUSTION | Slowing + supported accumulation + price/liquidity holding + verified current sellable inventory <=30% of first anchored controlled inventory; buy USD and buyer diversity each retain >=70% of first comparison window |
| EXPANSION | Supported accumulation; current sampled price >=110% of preceding consolidation high and current/previous 15m volume >=1.25 |
| FAILED RECOVERY | Relative to original supported earlier detection, sampled price <85% or liquidity <65%; identical mint/pool/quote/units required |
| INSUFFICIENT EVIDENCE | No supported condition, invalid/conflicting evidence, or genuine input without pinned A source adapter |

Priority when simultaneous: failure, expansion, possible exhaustion, absorption, accumulation, slowing, active distribution. This ordering is presentation, not conviction. Selling can continue during absorption/exhaustion. Substantial or unknown sellable inventory explicitly prevents an exhaustion claim. Retention thresholds are research hypotheses, not empirically estimated success rates.

Market endpoints must be within 60s. Consolidation uses the preceding 45m ending before the current 15m, at least three points, no gap >2m and boundary observations within 60s. Higher lows use three 5m bins with >=3 points and the same gap constraints. These are sampled lows/highs, not complete intraperiod extrema. Prior observed high is only from observations already available before consolidation, never future ATH.

## Enrollment and controls

At the decision clock, require absorption/possible exhaustion/independent accumulation, >=50% drawdown from the prior observed high and >=30m covered consolidation. Record every candidate decision, failed eligibility and expected-versus-observed universe coverage. First qualifying event per exact mint is immutable. A different pool cannot create another independent token sample or replace the original pool. Later state changes refer to original detection; no hindsight reclassification.

Match one same-scan actively distributing/slowing control without replacement: observed drawdown within 0.10 and liquidity within 2x. Minimize drawdown distance plus absolute log-liquidity distance; mint orders ties deterministically. Unmatched signals stay visible. Controls that later qualify, recover, disappear or fail remain controls; any later first detection is supplementary and never pooled as an independent primary observation. No post-outcome selection of “failed recoveries.” Age, venue, market regime and unobserved funding may still confound these modest matches.

The target is 30–50 first detections with contemporaneous controls, **not** 30–50 survivors or a statistical-power claim. Use a separately declared full eligible universe and prospective clocks, not hindsight lists of famous recoveries. Keep WOFL exploratory. Before genuine enrollment, A's exact source interface, lawful retention, receipt authenticity and universe coverage must be reviewed. No acquisition is authorized by this implementation.

## Outcomes and economic limits

Follow 5m, 15m, 1h, 6h, 24h and 72h from first detection. Use the first receipt in `[due,due+3m]`, source observation at/after due and no more than 60s before receipt. A wrong identity, malformed price, source error, not-listed response or confirmed pool-removal receipt consumes that first observation slot. A favorable later replacement cannot rescue it. Late receipts remain in the journal but cannot backfill a missed horizon.

Not listed, missing, timeout, invalid first receipt and evidenced removal remain distinct. Zero liquidity can be genuine; unknown liquidity is not zero. Missing prices never become a measured -100% return. Report missing-as-full-loss sensitivity separately, including observations still awaiting grace completion. Every eligible signal/control remains in the matured denominator.

Report descriptive mean/median price returns, positive counts, +50%/+100% observed counts, matched spreads, recovery/failure counts, liquidity change, time to first **observed** breakout/failure and sampled favorable/adverse excursion. These do not identify the actual first breakout or intraperiod high/low. The unchanged day-cluster uncertainty helper withholds intervals below 100 observed rows and 20 UTC days; even above those counts it does not remove multi-day regime dependence or heavy-tail instability. A 30–50 pilot therefore receives no fabricated interval or predictive classification.

$100/$500/$1,000 friction estimates require exact-size entry and exit quote evidence, exact raw purchased/resold token quantities, base units, pool/quote identity, bounded quote validity, source hashes, complete fees/slippage/route restrictions and transaction costs. The legacy numeric quote helper is reused only after exact-raw equality and safe representation checks; larger unsupported raw values remain unavailable. Quotes are not fills. Price candles, market cap and aggregate liquidity never substitute for executable quotes. All current genuine economic results are unavailable.

## What would falsify useful forward value

Failure to outperform matched controls after credible trading costs; performance concentrated in a few winners or one regime; disappearance/missingness that reverses results under conservative sensitivity; persistent controlled inventory despite lower sale rates; observed “independent” buyers later shown dependent; or no timely exact-size exits. A neutral/negative result is valid. This implementation cannot establish predictive or economic edge and always reports `INSUFFICIENT EVIDENCE` as the research conclusion.
