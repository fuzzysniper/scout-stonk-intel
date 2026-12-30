# SCOUT B2 — wallet history and convergence (SOURCE OFF)

Dependent on protected #319, `10502e3a5168be5f6408235b49024c31933f634d`.
All parent code, tests, protocols and first-observation journals remain unchanged.
Related research: #149 / #274. This module neither acquires data nor changes a
Radar classification, API, UI, database, source gate or scheduler.

**Genuine validated wallet positions: 0. Predictive value: not established.**
The first research wallet's proposed 50 positions / 22% win rate have not been
independently reproduced. A synthetic demonstration is not a replacement.

## Run

From the repository root with its locked dependencies and Node 24.22.3:

```sh
node --test --test-isolation=none experiments/creator-fees/wallet-intelligence-b2/test/*.test.mjs
node experiments/creator-fees/wallet-intelligence-b2/demo.mjs
node experiments/creator-fees/wallet-intelligence-b2/case-wallet.mjs
```

The demo prints synthetic calculations separately from the genuine-case HOLD.
There is no network client, credential, SQL, persistent state or executable trade
path. Source/SQL-blocked CI also replays the original #319 and #316 suites at
their immutable commits, rather than weakening their byte-scope assertions.

## Functional entry points

| Function | Input | Output / purpose |
| --- | --- | --- |
| `reconstructWallet` | provisional `wallet-history-b/1` | exact balances, FIFO episodes, partial realizations, quote units, costs and gaps |
| `evaluateWallet` | same | descriptive last 30/50/100 closed-position windows and outlier sensitivity |
| `evaluateConvergence` | `wallet-convergence-b/1` panel | time-bounded wallet overlap across winners, losers and matched controls |
| `evaluateMarketLayers` | unchanged #319 forensic input | unchanged parent result plus launcher/market/large-holder separation |
| `evaluateWaveWallets` | parent input, wallet histories | exact-wallet, same-cutoff context; never changes parent classification |

See [methodology](METHODOLOGY.md), [input and C integration contract](INTEGRATION.md),
[genuine evidence and blockers](EVIDENCE.md), and [validation](VALIDATION.md).
Typed outputs are in [contract.d.ts](contract.d.ts). Unknowns are nullable or
explicit HOLD states; never substitute a fixture or reinterpret quote proceeds.

## Review and rollback

This new folder and its focused CI are isolated. The only edits outside it are
the new branch's `false` flag in both existing Vercel deployment maps. A and C
remain owners of decoding and presentation. Remove this optional module/branch
to abandon the research; no state migration or counter reset is necessary.
All outputs retain `activate:false`. Hosting/source approvals remain separate.
