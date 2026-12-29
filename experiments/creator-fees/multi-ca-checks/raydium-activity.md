# Selected-pair creator fees and activity

SCOUT checks Pump first. If its curve account is missing, the selected DEX Screener base and quote mints and pool address become leads. A separate finalized Solana read checks the LaunchLab PDA and the selected pool. A second read includes the platform, fee configuration, optional override, mints and vaults in one slot. CPMM verification requires a canonical PDA and checked account bindings. Noncanonical pools, other AMMs, changing platforms and unsupported layouts may remain unverified. A missing match does not indicate a zero fee or misconduct.

## Review pins

- [Raydium CPMM](https://github.com/raydium-io/raydium-cp-swap/tree/4de13496fb3d80a69265cc9765f497f13a877908/programs/cp-swap/src) for PoolState, AmmConfig, CreatorFeeShare, fee units, vaults and both collection methods.
- [SDK V2](https://github.com/raydium-io/raydium-sdk-V2/tree/50aba7c43ae9136e1dda3e71281c15f1a6d62555/src/raydium) and [LaunchLab IDL](https://github.com/raydium-io/raydium-idl/tree/e7e0c96fe77bcf6a020b84a44c47a722aac8e359) for account layouts, addresses and status. These are reviewed schemas, not attestations of deployed binaries.

## Reproduction

Use Try SQUEEZE or paste CN7oLbk8j6ANdbZ2yoTC9w2BPU74r11jhkZimka6DtUQ. On 2026-12-29 the primary pair was SQUEEZE/GPRO at 5Fw2fqJth1togMq25GtNSGXoaQtDEB7ARVduFomaw2H4. The LaunchLab creator and CPMM creator matched. The launch platform named itself StonkFun. The check at slot 487475739 found a 20500 ppm creator fee on GPRO, gross accrued 1128809 base units, a 50000 ppm protocol share of fees at collection and no override. The saved squeeze.json records the RPC context, retrieval clock, SHA-256 of the original response and public account values. The balance may change between reads. No wallet identity or receipt is inferred from these counters.

The [sample collection](https://explorer.solana.com/tx/672XZviKzE1DAxby1eFGNWMxKoKNzzJKMb4SQw81SQu5mPLYEJhPUsdax5pzqoft1DsrryDHnK9RSj7vXk9sQnhm) occurred earlier at slot 487473338. The pool sent 3.404531 GPRO after any protocol split. Immediate transfers were 1.748154 and 1.656377 GPRO. The latter account owner matches the platform claim wallet in the later snapshot. No lasting allocation or ownership claim follows. The decoder uses the same mint, creator, vault and derived associated account throughout and checks pre/post deltas. It scans up to two successful transactions from four recent signatures on a single fee-side ATA. Failure to match this strict pattern is inconclusive. Collection and onward transfers are separate views of the same assets.

## Volume

The summary uses the linked DEX Screener pair's rolling USD volume. Compare 5m with (1h minus 5m) / 11 on the same response. A pair under one hour old, prior 55m below $100 or 10 trades, missing fields and inconsistent counts suppress the ratio. These are display safeguards, not tested predictions. Expanded details distinguish rolling trades and price, Jupiter token-wide activity and GeckoTerminal closed minutes. Closed volume requires consecutive minute timestamps. Delays of 2 to 10 minutes are historical only. Older figures disappear. Market refresh occurs about 30 seconds after each completed request while visible. Fee and collection snapshots refresh on Check.

Run node --test multi-ca-checks/*.test.mjs from experiments/creator-fees with the pinned Solana SDK resolvable. Direct API calls require preview environment and X-Scout inspect. No writes, signing, hosted storage or paid providers.
