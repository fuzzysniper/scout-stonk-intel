# Pinned protocol review

Official repository: https://github.com/pump-fun/pump-public-docs

Current revision: **e244b35ba70864c029411e81ed1bbd4dee4d2926**.
Historical revision: **f0ef005c386adeeb783c27fdcc4ddd9d49b255c5**.
Files and current Git blob identities are recorded in `source-pin.json`. Selected IDL instruction/event/type definitions are retained in `catalog.mjs`; there is no runtime download.

Reviewed official COLLECT_CREATOR_FEE, CREATOR_FEE_SHARING and SWEEP_FEES instructions, current/legacy pump, pump_amm and pump_fees IDLs. The official SDK usage snippets reference @pump-fun/pump-sdk 4.1.0 and pump-swap-sdk 2.1.0. **Their package implementations were not independently fetched or executed.** Existing #305 @solana/web3.js 1.98.4 supplies actual PDA derivation; the real SDK expected-address regression is prepared, not executed.

| Family | Recognition / treatment | Important limit |
| --- | --- | --- |
| collect_creator_fee / _v2 | Bound creator/vault + event + explicit SOL transfer | Creator-wide, never attributed to one mint |
| collect_coin_creator_fee | Bound AMM vault/quote/destination + event + WSOL transfer | Historical token metadata required; creator-wide |
| distribute_creator_fees / _v2 | Mint/config/curve/vault, shareholder BPS, event total and explicit transfers | Supported SOL quote paths only; actual movement wins over inferred allocation |
| transfer_creator_fees_to_pump / _v2 | Bound internal-vault observation | WSOL unwrap/rent not counted as recipient payout |
| sweep_creator_fee | Mint/pool/curve/quote and creator bucket event | Vault accrual only; no beneficiary payment inference |
| create/update fee shares incl v2 | Bound event fields; nested actual distributions parsed separately | Historical OLD shareholders must not be replaced by new config |
| revoke/transfer sharing authority | Separately pinned legacy event/account layout | Current IDL stubs have empty account lists; no guessed offsets |
| set/replace creators and routing | Only retained recognized bound mint/config/pool event fields | No invented previous state or wallet-identity claim |
| crank_donation_fee_pda | Mint/config-bound event, relay transfer when explicit movement reconciles | Event-only/direct account mutation remains unreconciled, not a verified downstream payout |

Anchor event-CPI authority, program parent and discriminator are checked. Log-only events are not promoted. Unknown layouts, missing CPI depth, unsupported quote/token programs and pruned transactions become gaps. Version 0 loaded addresses are used exactly as RPC returned them; missing lookup-table resolution fails closed.

A pinned IDL is a decoder specification, not an attestation of deployed program code or archival-provider completeness. This draft does not support every historic program revision. It also does not prove that a current address enumeration covers earlier creators, configurations, relays or noncanonical pools.

## Accounting boundaries

One transaction movement is counted once by signature and instruction position. Conflicting duplicate data makes totals unavailable. Transaction-level native balance deltas are corroborating context only: rent, fees, WSOL closure and unrelated transfers make naive deltas unsafe. Explicit token movements require historical WSOL mint/decimals and destination ownership where applicable.

Per-event BPS and actual receipt amounts are retained independently. Rounding is not silently repaired. Routing event absence does not establish unchanged routing. Same-slot distributions do not have an invented order.
