# B2 accounting and inference limits — version 1

This is an additive descriptive policy, not a change to #319 or REVIVAL's frozen
research protocol. Numeric choices live in `policy.mjs`; no outcomes from the
research wallet were available when they were set.

## Positions, costs and coverage

- A position is one exact mint's flat-to-flat episode across the supplied owned
  token accounts and pools. A later re-entry is another episode. Closing a token
  account is not a sale or another position. Opening inventory with unknown cost
  is left-censored. Transactions are ordered by finalized slot and explicit
  transaction index, with nondecreasing source time; signatures are not a clock.
- FIFO uses exact rational BigInt USD atoms (scale 12), including partial lot
  allocations. Raw amounts remain canonical integers. Projection to JavaScript
  numbers is for descriptive display, not transaction construction or settlement.
- Only normalized **net wallet swaps** are purchases/sales. Consumed instruction
  indices cannot overlap. Intermediate routing transfers cannot be counted again.
  Internal transfers preserve inventory/cost; external transfers do not become
  purchases. External inflows have unknown basis. External outflows are not sales,
  wins or observed proceeds. Cross-position-token swaps are deliberately unsupported
  until A supplies an explicitly reviewed accounting normalization.
- Swap quote deltas must already include protocol fees. Wallet-paid network fees
  and explicitly attributed extra native costs are allocated equally across the
  successful transaction's normalized swaps, once. This is an allocation convention,
  not an inferred route fee. Fees of failed/transfer-only/account-only transactions
  remain separately visible and reduce the complete aggregate realization.
  Sponsored fees are not charged to this wallet. Unknown tips/cost coverage withhold
  USD eligibility. Rent deposits/refunds are separately reported, never profit.
- Each exact quote has its own raw cash-flow ledger. STONK and WSOL are separate
  SPL assets; native fees are `NATIVE_SOL`. USD needs same-asset observations at or
  before the transaction, no more than 60 seconds old. No ticker, peg, current
  price or SOL-conversion substitution. Raw quote net flow excludes native fees.
- Partial realized P&L and remaining inventory are separate. A contemporaneous
  spot mark is explicitly **not an executable exit** and excludes future exit costs.
  Missing/stale marks remain unknown. Token-2022 extension uncertainty blocks
  quality eligibility. This is not a full wallet NAV or tax calculation: quote
  asset holdings/transfers and all non-token positions are outside the model.
- Six coverage flags, pagination exhaustion, gap reasons, explicit opening and
  ending accounts (including closed accounts), failed transactions and optional
  listed-signature count remain visible. A known missing count is reported only
  if a retained count supports it; lifetime total is unknown. An invalid balance
  reconciliation fails the input, rather than dropping the offending transaction.

## Descriptive wallet quality

The last 30, 50 and 100 **closed episodes with observed purchases** are selected
chronologically before pricing eligibility. Unknown/unpriced episodes stay in the
selected denominator; do not replace them with earlier winners. Open positions,
external-transfer closures and closed episodes without an observed purchase have
separate counts. Coverage-complete and window-complete do not mean source-authenticated.

Report observed wins/losses/breakeven, priced-only win rate plus all-selected
missing-outcome bounds, median/equal-position/capital-weighted returns, profit
factor, holding time and positive-profit concentration. A zero loss denominator
has undefined profit factor, not infinite skill. Remove the largest 1/3/5 positive
PnL episodes and show the remainder. Actual entry-cost buckets <=$100, $100–$500,
>$500 describe the observed size distribution; they are not scalable $100/$500
execution simulations. Failed/unallocated costs remain outside per-position windows
and explicitly inside the separate complete aggregate.

Drawdown is the chronological **closed-trade PnL curve in USD**, not portfolio NAV,
capital drawdown percentage or an intraperiod mark-to-market maximum. With unknown
selected outcomes it is withheld. Entry timing uses only retained launch/prior
observed peak information available by the first buy receipt. Sampled later price
crossings do not become future ATHs. A receipt retained after expansion cannot
claim prior detectable accumulation. No wallet score, confidence percentage,
forecast or predictive validation is produced.

## Convergence and controls

Each exact-mint case fixes an entry, selected pool/quote, pre-entry selection time,
expected peer-wallet denominator and a decision at the end of a +/-15 minute
window (at most one minute receipt allowance). A retrospective entry study is
labeled retrospective; it is not a prospective signal. One case per mint and one
control per entry prevent changing-pool duplication and reused controls.

Independently-looking overlap requires complete interval coverage **retained at the
decision time**, supporting account/unit/relationship knowledge, net purchases,
and >=70% of selected-pool purchases retained at the window end. External inflows
and purchases through other pool/quote combinations are subtracted conservatively.
Later disposals cannot rewrite the frozen window. Incomplete/late histories and
missing expected wallets stay in coverage denominators; complete-case means are
identified as such and are not whole-market statistics.

Launch-linked/suspected insiders, exchange services, routers, LPs, bots, fee
recipients and ambiguous roles do not count as independent accumulators. Shared
funding or synchrony excludes independent-looking overlap but does **not** prove
common ownership. Infrastructure/fee-distribution links alone are not ownership
links. Distinct observed funding also cannot prove separate beneficial owners.

Controls must have been selected before either entry, from a retained eligible
universe. Match entry clocks within five minutes, age/cap/liquidity ratios within
2x, drawdown within 0.1. Supplied pre-features must be known before entry. Unmatched
controls remain visible. Compare win/loss/unknown/control groups and overlap;
later winners, losers, dead tokens and later qualifiers cannot be removed to
improve a result. An outcome preceding the decision is flagged and cannot validate
forward value. No significance/power claim is made from this small descriptive panel.

## Distribution separation

The parent result is unchanged. New layers distinguish observed launch-linked
selling, broader selected-pool sell pressure, independent accumulation and exits
by other large holders. Three adjacent 15-minute windows compare raw sell volume,
USD sell volume, unique sellers and large-sell counts. A possible exhaustion label
requires declines with demand retained, stable price and liquidity; a drop in both
sides of activity is not absorption. Scope is the covered pool, not all venues or
all sellable inventory. Large-holder transfer-outs are not sales. Launcher inactivity
with another whale selling is explicit mixed evidence, not launcher exhaustion.

Wallet history can attach to #319 only at exactly the frozen observation cutoff.
Future history is rejected rather than silently truncated or retimed. Quality is
context, never an extra vote that changes the parent state. Parent first-detection,
forward horizons and missing/disappeared denominators are preserved byte-for-byte.
