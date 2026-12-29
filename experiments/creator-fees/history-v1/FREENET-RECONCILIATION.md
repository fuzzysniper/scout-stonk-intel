# Freenet — reconciliation status: HOLD

Mint: `4fLuSiBTiMsJRmYqnY5sGuVsaDR7UwRt3cZTur4npump`.

**C has not reproduced live history. Genuine newly acquired transaction signatures: 0.** The failed executor and lack of a callable public HTTP/RPC transport prevent this session from acquiring the authorized evidence. Synthetic signatures are never Freenet receipts.

## Retained evidence vs supplied references

#305 at a42df41ed3ac937b1ad35d2ee5f7d69a02ba7436 retains an upstream account observation for Freenet: finalized slot 487387729, block time 2026-12-29 12:02:08 UTC, fetched 12:02:09.591 UTC, split configuration, PumpSwap stage. It supplies hashes/account identities, **not original historical getTransaction payloads or payout signatures**. This is ORACLE's upstream evidence, not C's new execution.

Supplied historical Dec 28 observations:
- Sharing config: 2hBvGpTKgn67fbwubkvg3Ddu3pdKdjxEw6qq3JA6NcJc.
- PumpSwap WSOL vault: U68FoR37p54RSRfQDhcJkshCmRBG9xt4uAD46ULvkx7.
- Pump creator vault: 8FbZcERpU9DJmX97ZNULWzk3AaCMBaGTduQZEtZdF4G1.
- Donation PDA: 8HEfeMa18qbNWDTDu3ficfCmYeLTD8YuwDwpBfcQRH7D.
- Donate.gg config: DvQ2iKCzSbrc7fySnhWwQ1vzJbfdAdkuSKRLqNHhZmvb.
- One shareholder / 10,000 BPS / revoked admin; Freenet Project Inc., EIN 95-4864038.
- Reported historical gross distributions 397.63725744 SOL; unclaimed 22.40054672 WSOL.
- 43 settled donations; reported gross USD 23,862.50 / net USD 19,090.00.

These are supplied reference assertions, not exact totals independently reconstructed by this draft. The USD difference is 4,772.50 by arithmetic only; it is **not an independently verified fee/deduction explanation**. SOL and USD are not reconciled using an invented conversion rate or timestamp.

| Stage | Independently established by this draft? | Required evidence |
| --- | --- | --- |
| Trading fee generation | No | Actual relevant accrual events, not trading volume inference |
| Creator-vault distribution | No | Finalized supported event + matching explicit movements |
| Relay movement | No | Mint/config-bound crank + reconciled downstream movement; event-only direct lamport mutation remains unsupported |
| Processor gross/net settlement | No new request | Original Donate.gg responses with distinct reporting periods/clocks |
| Ultimate beneficiary receipt | UNKNOWN | Independent beneficiary/bank acknowledgement tied to relevant transfer |
| Official endorsement | UNKNOWN | Explicit independent official statement |

No supported diagnosis of an apparent interruption is available. Pending collection, pending distribution, relay inactivity, processor reporting delay, config change and redirection require independent temporal evidence. Missing donations are not evidence of redirection.

## Genuine case coverage

| Requested case | Current evidence |
| --- | --- |
| Direct / creator-wide collection | Upstream #305 observed fPDbXeW4X6sfAgdiJRsSVt1oa333LRGmxS6jbKGpump in creator mode, slot 487387734. This is current account evidence, NOT a collection transaction. Historical case pending. |
| Multiple fee recipients | Synthetic parser regression only; genuine transaction pending. |
| Charity routing | Freenet upstream/supplied config reference; genuine payout chain pending. |
| Recently emptied vault | Not established. Zero/unavailable current balance cannot supply historical cause. |
| No observed distributions | No genuine completed scan; must not label any token as having no payouts. |
| Unsupported history | Synthetic pruned/layout cases only. Upstream special-mode unknown token 8imdYLYrBWwxMQK1NzHw2nwUAC6FfvUSbRMaRJ2Tpump is not proof of unsupported transaction history. |

The next executor should collect and retain one bounded Freenet run, review original transaction payloads and any missing unsupported paths, then add genuine signatures and case captures. Do not substitute this document or fixtures for that acceptance.
