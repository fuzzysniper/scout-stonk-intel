# wave-score/1 + wave-followup/1

Frozen before any genuine outcomes are examined. Experimental thresholds are explicitly unvalidated; these are not optimized REVIVAL rules. REVIVAL #302 and its preregistration are unchanged.

The immutable digest in `PROTOCOL.sha256` hashes canonical sorted-key JSON of `{VERSION,POLICY,FOLLOWUP}` exported by the committed modules. A test enforces equality. Any threshold, sampling or enrollment change requires a new version/cohort and independently reviewed digest; never silently rescore old decisions.

- Three completed equal 15m UTC windows; 60m consolidation ending before the last window; at most 5m historical market spacing and current-market age.
- At least 2x sampled initial expansion; consolidation median 50–90% below earlier observed peak; range/median <=15%, range compression <=50%, USD liquidity retention >=50%.
- Captured early-cohort net sold >=70% of opening inventory, explicitly sellable remainder <=30%, repeat flippers <=25% of covered active wallets.
- Sell USD <=80% of preceding window twice, raw tokens sold strictly declining, seller count nonincreasing and lower by third window, large ($1,000) sell count/observed per-sell impact nonincreasing. Last buy USD/diversity retain >=70% of first window; last buy volume >=$100.
- At least three apparently independent accumulator components. Net positive purchases in >=2 windows; retained-purchase lower bound >=70%; churn sells/buys <75%. Repeated equal-raw buys within2s at least twice flag synchrony. This is a conservative dependence screen, not ownership proof.
- >=5 current buyers, no diversity decline, buy USD >=1.25x twice, positive net USD flow in final two windows, buy share >=65%.
- Current price >=1.1x prior consolidation high with supported demand is already EXPANDING. Below .9x consolidation low invalidates accumulation.
- Distribution flags: >=35% USD liquidity drop, creator net selling >=50% of its opening early inventory, >=30% supply in one observed nonprotocol owner, or explicitly evidenced creator LP removal. Fee claims are shown separately and do not set the LP-removal flag. No claim all risk is measured.
- DORMANT: all three fully covered windows total <$100 each. Missing trades without complete interval coverage are not dormant.

Forward observations are first receipt at/after 15m/1h/6h/24h, within3m. Measured source timestamp lies at/after due, <=receipt, and <=60s stale. First invalid/error receipt stays in the denominator and cannot be repaired by favorable replacement. Confirmed pool removal and unavailable evidence remain distinct. Followups remain pinned to original mint/pool/quote and original prior peak.

Primary enrollment: first eligible ACCUMULATING/REAWAKENING per mint, unless already enrolled as a control. Controls are non-triggering RESET/DORMANT in the same scan, no prior enrollment, matched on drawdown within0.1, liquidity within2x, covered lookback within2x. Rank by absolute drawdown difference + absolute log liquidity ratio + absolute log lookback ratio; exact-mint lexical tie break. Controls that later qualify or disappear are never dropped. Their later first-eligible event/outcomes are retained separately, avoiding primary duplicate exposure. Report all unmatched signals and missing pair outcomes.

Descriptive estimands: spot-price changes and matched price-change spreads, with observed/matured/missing denominators; +50/+100 and prior observed high reclaim; sampled maximum/adverse excursions; no intraperiod-high claim. Exact-size $100/$500/$1,000 evidence may supply a separately labeled execution estimate with known fees/slippage/conversion/transaction costs. No candle/market-cap fill and no liquidity haircut. Missing-as-full-loss sensitivity is reported separately; it is not evidence a sale failed or a loss occurred. There is no held-out or prospective evidence yet and no positive predictive/economic conclusion can be generated.

Finite resource caps:10,000 trades,1,000 wallet balances,2,500 market points,500 evidence IDs,1,000 links,50,000 synchrony comparisons,4MB scoring input;200 candidates/event,10,000 journal events,8MB/event,64MB local journal. Cap exhaustion rejects input or reports explicit unknown; it never silently truncates a favorable subset.

These rules define observational hypotheses, not proved decision advantages. Falsification includes poor or negative net outcomes versus contemporaneous controls, disappearance of apparent accumulation after movement/funding reconciliation, sensitivity to a few winners/regimes, or coverage/fee/exit evidence too incomplete to support evaluation. Publication of an economic edge requires a separate prospective protocol and source-authentication review.
