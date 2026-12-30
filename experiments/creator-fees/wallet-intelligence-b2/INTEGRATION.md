# Versioned integration boundary

## Agent A: no invented compatibility

No published authenticated wallet reconstruction contract was found in the open
drafts inspected for this change. `wallet-history-b/1` is a **B-only provisional
input**. It requires `adapter: {name:'A_CONTRACT_PENDING', commit:null}` and always
returns `sourceConfidence:unverified_adapter` for nonsynthetic inputs. A boolean,
SHA string or completeness assertion cannot authenticate a receipt. Genuine
validated counts remain zero until a separate exact-A-contract adapter/review.

Before changing that status, pin A's actual schema and immutable commit, verify
original raw-response hashes and rights, decode exact mint/program/decimals and
instruction indices, reconcile wallet/account deltas including closed accounts,
verify finalized ordering, historical coverage and actual receipt clocks, and run
cross-contract adversarial fixtures. Do not infer source schema from these fixtures.

`fixtures.mjs` is a runnable, explicitly synthetic full example. `input.mjs` is the
executable validator. Top-level fields:

| Field | Required evidence / semantics |
| --- | --- |
| `wallet,start,asOf,synthetic` | exact base58 identity and immutable UTC millisecond cutoff |
| `assets[]` | mint, decimals, Token/Token-2022 program, position/quote role, extension knowledge, source and known clocks |
| `accounts[]` | owned token-account identity, mint, opening raw inventory, initial existence; include accounts closed later |
| `coverage` | exact start/end, six independent completeness flags, gap codes, receipts; optional independently retained listed-signature count |
| `retainedWindows[]` | optional interval completeness receipts actually retained by a historical decision; later full-history fetch is insufficient |
| `transactions[]` | finalized signature, slot, transaction index, source/receipt times, success, attributed fee payer/native costs/rent, receipt references, normalized actions |
| `fx[]` | exact quote or `NATIVE_SOL`, integer USD atoms/unit, price source time, receipt; no peg/FDV/ticker inference |
| `ending[]` | every supplied token account, raw balance and existence at cutoff; replay must reconcile |
| `marks[]` | optional reported spot USD/unit at exact pool/quote; explicitly not fill evidence |
| `tokenHistory[]` | retained launch/prior-price points and clocks, exact pool/quote; no later ATH substitution |
| `relationship` | role, observed funding classification and typed links, source/knowledge time |
| `evidence[]` | unique receipt ID, subject wallet, source label, SHA-256, kind, source/receipt clocks, synthetic marker |

Actions are `swap`, `transfer`, `open_account`, `close_account`. A swap supplies
`normalization:net_wallet_swap`, `quoteIncludesProtocolFees:true`, disjoint
`consumedIndices`, exact account/mint/pool/quote, side and positive raw deltas.
Transfers identify token accounts, not an inferred purchase. An unresolved decoder,
balance, fee or extension condition must remain a gap/HOLD, not a favorable default.

Bounds: 16 MB UTF-8/history, 2,000 transactions, eight actions/transaction,
1,000 accounts/assets, 12,000 receipts. Panels/context: 32 MB, 20 wallets;
convergence additionally 100 cases and 20,000 total transactions. These limits
describe supplied offline material, not a provider acquisition entitlement.

## Agent C: additive outputs, existing adapter untouched

C2 #318 `f689c4d4ebe59e4c1544f0675fc11118474fc582` consumes the actual #319
`wave-intelligence/2` engine. That engine, contract and fixtures are unchanged.
`evaluateMarketLayers(...).parent` is deep-equal to its original result. Do not
replace C's current decoder with an assumed B2-compatible one.

New optional output versions:

- `wallet-intelligence-b/1` with `wallet-quality-b/1` windows: always show coverage,
  selected/valued/unknown denominators, quote mint/unit and source confidence.
- `wallet-convergence-b/1`: groups and overlaps are exploratory associations, with
  unmatched controls, unknown outcomes, missing peers and point-in-time status.
- `wave-layers-b/1`: separate launcher, broader sellers and large-holder exits.
- `wave-wallet-context-b/1`: exact-wallet history at identical frozen cutoff.

All `activate` fields are false. Genuine case HOLD is not a numeric zero win rate.
STONK is never displayed as SOL. `approximate` USD is nullable; exact rational atoms
are retained. `modelled`/`eligibleForQuality` means accounting eligibility, **not
source verification or investor skill**. The context function never changes a
parent classification. Typed result/hold contracts are in `contract.d.ts`.

No automatic fetching, refreshing, replacement, storage or UI integration is
installed here. C can review these optional contracts independently; actual A ->
B2 -> C genuine integration remains pending and must retain existing source gates.
