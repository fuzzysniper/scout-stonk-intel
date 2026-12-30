# Additive B3 descriptive policy, version 1

These are transparent research predicates in `policy.mjs`, not optimized outcomes
or changes to #319's frozen classification. No genuine outcome was acquired.
The existing #319/B2 engines and their guards are imported unchanged.

## Five answers

**Selling:** Use three consecutive equal 15-minute windows of confirmed raw token
sales by the supplied launch-linked account set. Persistent decline reuses #319's
<=80% comparisons; persistent increase requires >=125% in each comparison with a
positive starting baseline. Inactivity means zero observed sales in the current
complete window. Missing attribution or an empty launch-linked set is unknown.
Neither inactivity nor decline proves the absence of other sellers or inventory.

**Inventory:** Reconciled attributed balances and explicit current sellability
remain separate. Unknown withdrawal/transfer restrictions produce null sellable
inventory. A zero in covered accounts is not all-insider exhaustion. New accounts,
refills or changed rights invalidate the conclusion. All amounts carry exact mint,
base decimals and total-supply denominator. There is no SOL/STONK substitution.

**Accumulation:** A large wallet has >=0.1% of the supplied token supply at a covered
window endpoint. Current 15-minute net buying/retention must agree with repeat
buying in the trailing hour (at least two distinct buy transactions), >=70% retained
purchases, and at least two independently-looking large buyers. This size definition
is a research convention, not verified investor skill. All wallet rows and excluded
or uncertain funding reasons remain visible.

Internal transfers are not purchases. External inflows are subtracted from the
balance-change retention lower bound. Repeated buy/sell turnover increases gross
purchases but cannot manufacture retained inventory. Coverage requires trades,
movements, relationships and reconciled opening/closing balances; incomplete-window
raw rows are labeled observed subtotals. Trailing 15m/1h/6h windows describe different
lookbacks and are **not** automatically a forward holding cohort.

**Breadth:** Concentration uses all covered selected-pool buy raw tokens, with
largest/top-three shares and a separately labeled retained-independent denominator.
The removal table deletes each retaining eligible accumulator in turn, including
the largest by retained purchases (ties use exact wallet ordering). It requires
at least three remaining retaining buyers, positive remaining net buying, remaining
retained purchases and net buying at least as large as **all observed market sales**,
and observed price/liquidity holding >=97%/85%. Launcher sales are a separate ratio,
not a substitute for other whales' selling. Every removal must pass; one passing
case cannot hide another failing one. With zero observed selling there is no
absorption test; missing prices/coverage remain unknown.

This is an arithmetic sensitivity screen on supplied flows. It holds observed
prices fixed and cannot estimate the market path without a buyer, causal impact,
executable depth, counterparty matching or demand survival. No predictive label or
permission to trade follows from a pass.

**History:** Reuse B2's exact FIFO accounting and its 30/50/100 closed-position
windows. Fills, multiple entries, partial exits and open exposure do not become
completed positions. For additional descriptive consistency, inspect the last
90 closed episodes in three nonoverlapping blocks of 30, each with at least ten
unique mints and complete cost/history coverage. Do not replace unknown episodes
with priced survivors. Check positive net results both before and after removing
each block's three largest positive contributions. Cross-block overlapping exposure
and unallocated failed/non-swap transaction costs prevent a positive consistency
classification. Unallocated costs and aggregate realization (including partials)
remain explicit. This is not a full wallet NAV or a new cost allocation model.

Even all three positive blocks yield only `DESCRIPTIVE_CONSISTENCY_ONLY`, never
proven repeatability. Blocks can share market regimes, strategy and opportunity
selection. Matched benchmarks and independent prospective evaluation are still
required. The three overlapping B2 30/50/100 windows are not three replications.

## Funding uncertainty

Only candidate actors with distinct **observed** funding qualify. Known private
common funding, synchrony and unresolved shared-funder evidence exclude independent
overlap; they do not establish common ownership. Exchange/router/service or fee
distribution links alone do not merge users into one owner. They also cannot turn
unknown funding into proven independence or override unresolved parent linkages.
Exchange/router/LP/bot/insider/ambiguous roles do not count as independent buyers.
Beneficial-owner independence remains `UNKNOWN` in every row.

## Frozen retention cohort

An optional cohort fixes an exact 15-minute selection interval and wallet list,
with an original coverage receipt within one minute after its end. Account/role,
event and coverage evidence must already have been known by that receipt. A late
first receipt stays unavailable; no retiming or favorable replacement occurs.

At cohort-end +15m/+1h/+6h, require complete movement/trade evidence retained no
later than one minute after that target. Immature horizons differ from missing or
late evidence. Every later sale or external transfer is conservatively charged
against the original retained purchases first. New buys or incoming transfers do
not restore that cohort. Retention is a lower bound, not a sale, realized return or
completed position. Original first-observation storage/journals are unchanged;
this pure calculation cannot itself prove independent receipt custody.

## Clocks and scope

The decision cutoff is immutable. `now` is explicit and must come from the future
caller's trusted evaluation clock, not from untrusted packet time; a future cutoff or a snapshot
older than 60 seconds returns unavailable. Source clocks are copied from receipts,
not invented from evaluation time. Source/receipt/decision times remain distinct.
Wallet history must have exactly the same cutoff; future history is not silently
trimmed. Same-pool observed quantities are not universal market coverage.

Bounded JSON: 32 MB envelope, 50 actors, 20 histories, 100 extra funding links;
existing parent caps still apply. There are no probabilities, retries or acquisition
budgets because there is no source client. Genuine counts stay zero while A is unpinned.
