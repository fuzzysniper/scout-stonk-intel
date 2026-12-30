# Provisional input and evidence matrix

This is B's isolated `wave-evidence-b/2` profile. It is **not compatibility certification with A**. Every input currently carries `sourceContract: {name: "A_CONTRACT_PENDING", commit: null}`. Genuine observations remain unverified for classification until a separately reviewed exact A adapter exists.

Use exact 32-byte base58 mint, pool, quote, wallet and account identities. `baseDecimals` and `quoteDecimals` are explicit integers 0–18. Raw token amounts are canonical unsigned u64 decimal strings. Never substitute ticker, market cap, FDV, pool address, transfer count or assumed dollar peg. The input caps are 4 MB JSON, 10,000 trade/movement instructions, 1,000 actors/accounts, 500 evidence receipts, 5,000 market points and depth 23. Plain JSON only; accessors are rejected without execution.

| Input | Required evidence / semantics | If unavailable |
|---|---|---|
| `mint,pool,quoteMint,baseDecimals,quoteDecimals,asOf,start` | Exact identity, units, decision clock; no quote substitution | Reject envelope |
| `supplyRaw,supply` | Raw supply, account receipt, source/known clock; observation no more than 60s old | No fabricated supply denominator |
| `evidence[]` | Unique ID, kind, exact mint/quote/pool when relevant, source label, raw-body SHA-256, receipt clock, nullable source clock, synthetic marker | Reject inconsistent references; a hash does not authenticate its issuer |
| `coverage[]` | Explicit complete intervals for trades, token movements and relationships, with coverage receipt and known clock | Subtotals may be shown; complete-window totals/retention stay unknown |
| `actors[]` | Wallet, classification, funding evidence, whale cohort, observation/known clocks, relationship receipt | Unknown/shared funding and ambiguous/service actors excluded from independent counts |
| `accounts[]` | Token account, verified controller, wallet/withdrawable-pool kind, exact pool for pool inventory, account receipt | Never infer LP balance is controller-owned or withdrawable |
| `checkpoints[]` | Strictly ordered opening/current balances; complete means every registered account; nullable separately verified sellable amount | No inferred inventory, sellability or exhaustion |
| `trades[]` | UTC milliseconds, slot, 64-byte signature, instruction index, side, wallet, wallet account, exact selected pool, raw base/quote, receipt | No transfer/balance-delta-to-sale heuristic |
| Trade `usd` | Nullable proceeds; nonnull requires `same_time_quote_usd`, selected-pool market receipt with source clock within 60s | Raw sales remain; USD totals/volume ratios withheld if any constituent unpriced |
| `transfers[]` | Transfer/withdrawal, from/to, raw quantity, instruction identity and receipt; withdrawal source is explicitly registered pool inventory | No double counting withdrawal as sale; incoming refill not distributed supply |
| `links[]` | Shared-funder or synchronized links with observation/known clock and receipt | Unknown independence; links do not establish common beneficial ownership |
| `market[]` | Ordered selected-pool price/liquidity observations with source references | Missing endpoints or sparse intervals do not become higher lows/expansion |
| `holders[]` | Count, exact source, basis (`complete_owner_census`, `provider_report`, `sample`), clock | Different sources/bases are not comparable; growth alone never proves recovery |

`fixtures.mjs` is the executable schema example, explicitly synthetic. Receipts contain `id,kind,mint,pool,quoteMint,source,bodySha256,receivedAt,sourceAt,synthetic`. Facts contain `knownAt,evidenceIds`; event time must precede known time, and all receipts/knowledge must precede the decision. A nullable source generation clock is disclosed, not replaced with retrieval time. Trade receipt pool and quote identity must match the selected pool; withdrawal receipt must match the separately registered source pool.

The instruction key is `(signature,index)` across swaps and transfers; duplicates/conflicting clocks are rejected. For multi-instruction swaps A must provide one decoded economic event with an unambiguous instruction index, not gross transfer legs as additional trades. Traded volumes include buys and sells once per decoded event. Same-slot transactions lacking an established order can make inventory reconstruction fail; the engine does not infer a favorable order or repair balances.

Reconstruction starts from the first complete checkpoint and verifies every later checkpoint. An internal withdrawal debits the pool and credits the controller wallet: total controlled inventory is unchanged. Only an independently decoded sell increases distribution. Coverage assertions apply to the declared monitored set, not all holders or unknown insider accounts. Omitted controlled accounts cannot be discovered by this pure engine; A must substantiate discovery coverage.

## Window alignment and denominators

Distribution windows are half-open `[asOf-duration,asOf)` for 5m, 15m, 1h, 4h and 24h. Consecutive trend windows are three equal 15-minute periods. Coverage outside supplied history remains unknown. Gross sales are not unique supply: turnover/reacquisition can exceed opening inventory or supply. Every fraction retains its denominator; zero baseline produces null, not infinity.

Repeat accumulation uses the three consecutive windows. At least three unlinked, distinct-observed-funding candidate clusters must retain at least 70% of bought quantity and be net-positive in at least two windows. Incoming transfers from another controller are subtracted from retained-purchase lower bounds. Known shared funding/synchrony is penalized and separately reported, not reclassified as proven launcher ownership. “New” means new within the supplied covered lookback, never newly created or first-ever buyer.

Absorption compares **current 15-minute independent net buys and current 15-minute attributed sells**, alongside price/liquidity for that interval. The longer accumulation total cannot inflate that ratio. Price response is an association, not identified causal impact. Runway uses each window's gross observed rate and current attributed raw inventory: a conditional all-inventory-becomes-sellable/no-refill scenario, not a completion date.

## C consumption

Use `contract.d.ts`; always retain `synthetic`, exact mint/pool/quote/units, `observedAt`, coverage gaps and evidence confidence. `primaryState` is one prioritized descriptive condition; `secondaryStates` preserves simultaneous observations. Failed recovery requires the original same-identity earlier decision. Missing inputs yield the same required top-level fields with null metrics. No numeric confidence percentages exist. Keep full evidence and invalidations available on demand; never render supplied-unverified or synthetic data as live verified findings.
