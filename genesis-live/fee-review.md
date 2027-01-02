# GENESIS fee review · 2027-01-01 UTC

Research only. The stage adapter has no economics dependency and returns execution null.

## Reviewed sources

Both npm tarballs were checked against the registry's SHA-512 dist.integrity and their contents read. The gitHead values below are npm metadata. The bytes reviewed were the published packages. [Pump public docs](https://github.com/pump-fun/pump-public-docs/tree/e244b35ba70864c029411e81ed1bbd4dee4d2926) identify both SDK packages. Versions below pin the packages actually tested.

| SDK tarball | SHA-256 | gitHead |
| --- | --- | --- |
| [@pump-fun/pump-sdk 4.3.2](https://registry.npmjs.org/@pump-fun/pump-sdk/-/pump-sdk-4.3.2.tgz) | 4460d9df557ffd509eb41470264605ba1f7ab5f5253b1401ba3837f0a32de0ad | cd1906134e479866d76e46e54bff9db5584a202f |
| [@pump-fun/pump-swap-sdk 2.2.0](https://registry.npmjs.org/@pump-fun/pump-swap-sdk/-/pump-swap-sdk-2.2.0.tgz) | b3afc4bcb1cca18c4460c3f41c08be8022bf44b4d6f7de22fac28b7c3edf2a57 | 34903ca54a7110942db9573b2271a6a3e9c9e1d9 |

Curve sources are src/bondingCurve.ts and src/fees.ts. Pool sources are src/sdk/buy.ts, sell.ts, fees.ts and util.ts.

## Findings for native SOL, untaxed, single-leg swaps

- Curve inputs X and Y are virtual token and virtual quote reserves. PumpSwap X is the base vault amount and Y is the quote vault amount plus the signed i128 virtual quote offset. Neither effective quote nor market cap establishes available liquidity.
- Exact-input curve buy V3 and PumpSwap buyQuoteInput derive net = floor(budget × 10000 / (10000 + sum of rates in bps)). Each active fee is rounded up individually on the net. Subtract any excess of net plus fees over budget from net. Set input = net − 1. Base out = floor(X × input / (Y + input)). Reject dust. Legacy curve buy helpers differ in rounding. Completion-crossing V3 has a second leg, omitted here.
- Exact-output base buy cost before fees on the curve uses floor(Y × base / (X − base)) + 1. The pool uses ceil of the ratio. These differ by one when division is exact.
- Exact-input sell gross = floor(Y × base / (X + base)). Net subtracts each active fee rounded up separately on gross. PumpSwap requires vault quote minus accrued protocol and creator fees to cover gross less LP fee. Negative net must be rejected.
- Rates depend on the appropriate fee account, canonical pool, quote, tier supply, mayhem, creator identity and configurable override. Curve market cap uses live supply except in mayhem. Do not hardcode example rates. The complete migration predicate in pump-sdk requires all four curve reserves zero. The captured STD curve met that condition at slot 488606024.
- A fresh live quote needs same-slot fee/config reads, actual instruction and tax applicability, migration handling and transaction-level reconciliation. The curve arithmetic helpers above do not apply a launch-slot tax. The observed Global block-zero tax parameter was 100 bps at slot 488606024. No claim about tax paid follows. Network costs, tips, account creation, slippage and fill timing remain separate.

## Reproduce offline arithmetic comparisons

In a fresh isolated research directory with the test file, install the following exact direct versions. No SDK is required by the app.

```sh
npm install --ignore-scripts --no-audit --no-fund --save-exact @pump-fun/pump-sdk@4.3.2 @pump-fun/pump-swap-sdk@2.2.0 @solana/web3.js@1.98.4 bn.js@5.2.2
node --test fee-comparison.test.mjs
```

The Node 24.24.0 run used verified tarballs and pure JS bindings. Five tests passed with 33 assertions using synthetic rates and budgets. The comparisons include negative, zero and positive pool offsets, independent fee rounding, negative net rejection and insufficient real quote rejection. These are arithmetic tests only. No live swap was executed or simulated.
