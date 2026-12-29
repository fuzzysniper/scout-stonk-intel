# Read-only live verification plan — not executed

Public read authorization exists for this assignment. It does not enable production, deployment, accounts, paid plans or credentials.

Fixed endpoints:
- Solana public mainnet RPC: https://api.mainnet-beta.solana.com
- Donate.gg public reporting: https://api.donate.gg/api/v2/
- Official protocol sources: pinned GitHub revisions in source-pin.json.

Per run maximum: **80 attempted HTTP requests**, **16 MiB response bodies**, **180 seconds**, sequential reads, at least **750 ms** between attempts, at most **12 seconds** per read, **no retries**. Rate-limit/transport errors stop acquisition and retain a partial/unknown report. These are application caps, not a claim about provider quotas or SLA.

RPC allowlist: getSlot(finalized), getSignaturesForAddress(finalized), getTransaction(finalized, encoding=json, maxSupportedTransactionVersion=0). At most 8 discovered addresses, 2 pages/address, 25 signatures/page, 60 unique transaction fetches; signature listing and optional processor reads consume the same 80-call budget. A typical 6-address Freenet pass with one page each uses 1 + 6 + up to 60 RPC reads, plus up to 3 processor reads. Full pages can reduce available transaction capacity. Limits may prevent complete 24h or 7d history.

Processor GET allowlist: coins/101/MINT?statsMode=gross, same with net, optional charities/UUID. No undocumented scraping, social login, mutations or writes.

No paid API, key or account is used; this code incurs no configured paid-provider charge. Public rate limits, archival retention and data-use terms were NOT independently verified in this session; do not promise free unlimited access or redistribution permission. Before operational integration verify current Solana public endpoint policy and Donate.gg permitted use, retention, attribution, rate limits and settlement semantics. This prototype does not bypass throttling.

Store original raw responses, SHA-256, requested parameters and observed UTC locally. Match chain signature/slot to the finalized ceiling, remove failed transactions, compare actual recipient movement with pinned event fields, separate relay/internal stages, preserve uncertainty. Do not publish unrelated wallet history, personal data or raw reporting payloads without review.

Acceptance order:
1. Execute existing SDK PDA expected-address tests and Node/browser suites.
2. Run bounded public acquisition; retain original payloads and actual signatures.
3. Independently replay the retained payloads through this parser. Investigate unsupported direct mutations/log-only/legacy paths before calling their amounts verified.
4. Compare on-chain observed subtotal and relay stage separately with processor reports; investigate clocks/periods before subtracting or declaring a discrepancy.
5. Only after genuine acceptance, A/B coordinator may integrate the additive contract. No hosted change is authorized here.
