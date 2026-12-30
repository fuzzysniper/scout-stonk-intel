# First research wallet — evidence, not reconstructed claims

Wallet: `BwRFwsE1bURRcLwdQbo9M7A1GRTUgkAswXHo7EeH7pFx`.

| Proposed exploratory finding | Independently validated status |
| --- | --- |
| 50 closed positions | Unknown; genuine reconstructed positions **0** |
| Approximately 22% win rate | Not reproduced; no corrected rate available |
| Negative aggregate estimated performance | Not reproduced; aggregate PnL unknown |
| RUSHPAD / NIFE / QUANT / SOLC substantial winners | Unverified; no exact mint/signature/fee/cost ledger supplied |
| SPC / YOKAI losses | Unverified; tickers cannot identify positions |

No retained transaction history for this exact wallet was found in the reviewed
parent repository's experiment/docs/research/data/test/lib paths. The available
workspace network allowlist does not include the public Solana RPC host; **no RPC
call was attempted**. Allowed market/registry endpoints do not establish this
wallet's closed-account history or cost basis. No new provider request, credential,
spend or acquisition was made. This is an access/evidence limitation, not a provider
404, a zero-trading finding or a fabricated live result.

## Retained STONK identity: genuine, dated, limited

Independently rechecked the original retained registry bytes in
`docs/evidence/pair-reward-audit-2026-10-14.json`, originally committed at
`df4e87658c5dd64fef9461d174333d824c8b1c7c`:

- Document SHA-256: `4ff3c223122ca1479bade0e09889aa4837803cab137c26a9e714999a2ea0b50d`.
- Packet 0: `/api/public/v1/pairs`, HTTP 200.
- Body SHA-256: `d611701357f34520ec4be2acc2bb1f48add9a3405d07479db2e7374b3f9e9733`.
- Captured `2026-10-14T22:33:17.185179+00:00`; generated `2026-10-14T22:28:32.776Z`.
- Exact STONK mint `6GmAFSYs4gk3FDao5FzzySQpPZaWsa4rUJHacpMpUNgx`, nine decimals,
  original SPL Token program; registry reports ticker ambiguity.

`retained-stonk.mjs` verifies document/body hashes and identity before returning
only this metadata. This is **dated provider registry evidence**, not current
onchain ownership, price, USD/SOL parity, distribution performance or publication
rights. No restricted financial rows are newly copied. Source rights and current
mint verification remain separate requirements. #319's generic synthetic
non-WSOL fixture is unchanged; it is not the genuine nine-decimal identity check.

## Smallest useful next evidence

Agent A's versioned contract plus an authorized retained bundle containing this
wallet's finalized raw transaction receipts, full owned-account/closed-account
coverage, exact token/pool/quote identities, net swap decoding, native/protocol/tip
costs and contemporaneous quote/USD conversion would permit an independent replay.
Retain every failed transaction, open/unknown position and missing page. A wallet
address signature page alone does not prove complete history: token-account
activity and previously closed accounts may be absent. Do not select only the named
winners/losses or assume a provider's unqualified “50 trades” means 50 round trips.

Convergence additionally requires the candidate-wallet universe, funding/role
evidence and interval coverage actually retained before outcomes, plus failed and
matched cases. Later reconstruction may support descriptive accounting but cannot
manufacture prior detectability or prospective validation. No new acquisition is
implemented or activated by this draft. The owner need not run terminal commands.

## Present verdict

**Implementation reviewable; genuine wallet-performance and predictive acceptance
HOLD.** Synthetic outcomes validate arithmetic and missing-data behavior only.
Finding the same wallets in losing cases, disappearing overlap after proper
funding/coverage exclusions, performance dominated by a few winners, or poor
retention/net returns after genuine fees would undermine a wallet-quality thesis.
None of these outcomes is assumed in advance.
