# GENESIS read-only Pump stage evidence

Node 22+ and @solana/web3.js 1.98.4. Run `node --test protocol.test.mjs`. No network calls in tests. Runtime uses one finalized getMultipleAccounts on the public Solana mainnet endpoint. A custom RPC callback receives method, parameters and cancellation signal and must return the unwrapped finalized result for that exact ordered address set. Custom callbacks are responsible for transport deadlines, provider identity and preserving response hashes.

## Upstream revision

[Pump public docs, e244b35ba70864c029411e81ed1bbd4dee4d2926](https://github.com/pump-fun/pump-public-docs/tree/e244b35ba70864c029411e81ed1bbd4dee4d2926), reviewed 2027-01-01 UTC. SHA-256 of source bytes.

| File | SHA-256 |
|---|---|
| idl/pump.json | a6c28543705f154d55215f6b12ecebdd1208bde6b68ea3b0dd30021b522a09c7 |
| idl/pump_amm.json | b7d8c57a4d9c4dd0109a9ab893052352333252d4eedced10ac091d4d66cab89b |
| README.md | 5783f4fac92371667aac8ec0d82565a4b25e458f1710981468636e7bb7caffb7 |
| docs/VIRTUAL_QUOTE_RESERVES_FEE_ADJUSTMENT.md | 76fd3c72d644ee4ce2ba201279beb7e326f71f3954451874e44abfd16812901a |

Current reviewed formats only. BondingCurve 206 bytes. Global 1104 bytes. Pool 287 bytes or 301 with 14 trailing zeros observed in the capture below. Native SOL pairs and six-decimal mints only. The curve creator field is mutable and can be a fee recipient PDA. The tax-exempt creator and pool coin creator are separate observations. No assertion of beneficial ownership. A completed curve with remaining virtual reserves and no canonical pool is labeled MIGRATING to indicate the gap in evidence. It does not assert a migration has begun. Graduation requires a canonical pool and both validated vaults at the same slot. No executable price, verified graduation timestamp, creator sale or real withdrawal estimate follows from a stage receipt.

Current-global-relative progress is an estimate. It is suppressed for mayhem and mismatched initialization invariants. Pool effective quote includes the signed virtual offset. This quantity can differ from liquid exit reserves. Curve block-zero tax is read from on-chain Global, never hardcoded from historical documentation. No fee tiers or SDK executable economics are asserted.

## Finalized live checks

These are historical public acceptance probes, excluded from forward performance statistics. Both were observed at mainnet slot 488606024 on 2027-01-01. UTC times below are client receipt times. The input hash is SHA-256 over the RPC response body.

- 13:14:20.435Z, 4899 ms, PRE_BOND, mint `3sDAvSz8cxJSs8yQtonc2gs83AKpFCRdxzuH9sRGpump`, curve `BiCifRGKjD61vv3y9kEhJ47gzYUzYdcNLsnC1oiGAVB8`, [CreateV2 at slot 488605426](https://solscan.io/tx/2Gie7rCpkQqePFYdY7bdjhpdNpAgJVwgqAYjgweHs97aDeo6cKoBTf997Rz5XPWdowGvPgWREWfbRkGGbqu4oNrZ), hash `31f09452edf2bb18fb8b9b72d95c078bdd3487f4561a79b88c802f7ea98268b0`. Mayhem mode, no progress estimate.
- 13:14:20.447Z, 4854 ms, POST_BOND, mint `4GKiQSEWPvEdHq9jtHgECk9ttHxMvrLEwmbArQBH1Gpw`, [CreateV2 at slot 488376637](https://solscan.io/tx/5qrV6N2VNCa4DGLGvtaoM5CqJoeP1yD1ocGBTgEqyneMMT3vKWd5T926QiHAebb6Aahpq9M7baSmWB5bSAxuiJgE), [MigrateV2 at slot 488386483](https://solscan.io/tx/5t7GitApVvz5sAfkJH8iXcsKC8NepNMxR7VddYGyXB86GwueJdpJkj3AsNierdakHMme3Qd8a9681BSktYuNrFiC), hash `2ae4878cb89364c231fc8b3ea77325450a1237d1ad71b2539c9b08920128b6f4`. Derived curve, pool and both vault addresses matched the migration transaction. The two probes do not characterize throughput or rate limits.
