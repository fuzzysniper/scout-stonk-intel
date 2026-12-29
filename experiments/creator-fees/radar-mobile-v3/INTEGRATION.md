# Additive integration contract

Baseline: #312 b67c1326de305d188109bfa4315f4eb99a8b7268. Prior history: #307 4ce8b136bd1255985de0dbce53bd2e729713ab24 (reviewed contract only; engine not copied or activated).

| Producer | Consumer / boundary |
| --- | --- |
| /api/radar, version radar-pilot-1 | normalizeScan; passing matches only, separate family, source/retrieval timestamps. First seen is this browser session/family, never global discovery time. |
| /api/discover, version radar-discovery-2 | Same display schema, independent cohort. New pairs do not get a fabricated rolling-hour acceleration. |
| /api/market | Exact mint, selected-pair cap/liquidity/5m response; no invented age, origin or executable quote. |
| /api/profile | Provider token creation time/holders. Radar V1 age stays unknown until evidence arrives. |
| /api/intel | Jupiter source, updatedAt vs fetched, reported windows, listed dev metadata, optional finalized holdings. Wallet delta requires same mint/owner/decimals and increasing slot. |
| /api/lookup | Existing fee kind/splits/decimals unchanged. Accrued SOL/WSOL stay separate. Relay counter and processor net settlement are explicitly scoped, never bank receipt. |
| Optional scout-distributions/1 | Exact mint, public-rpc mode, finalized-status entries and partial coverage required by feeView. No current endpoint supplies it. #307 remains acceptance-blocked. |
| Existing B report, radar-pilot-1 | adaptWorkerReport; nine exact horizon denominators/medians, controls and paired spread. Imported file is locally supplied, not independently authenticated. |
| Existing browser export | adaptBrowserLog; family isolation, original entry and horizon quote validation, observed/missed/pending denominators, no fabricated controls. |

## B #314 compatibility

Pinned B head d7d6c8c33410e570918801973587ade90864ced0, actual scout-radar-observation/2 contract. adaptHostedReport accepts an explicitly imported report, keeps both families separate, renders reported health and the explicit lastSuccessfulScan clock, and preserves awaitingWithinGrace in matured denominators. Empty/denied responses never become zero performance. Compact reports do not supply best/worst token identities; these remain unavailable.

Test-only byte-exact copies of B's performance.mjs and contract.mjs are Git-blob checked before execution. Tests run real B performance/health on unmistakably SYNTHETIC local cohorts into C's actual adapter; no database or hosted integration is claimed. No B files changed.

**Operational HOLD:** B's /report requires a server READ_TOKEN. Do not put this token in a browser. A separately reviewed owner-authenticated server proxy is needed before a hosted performance connection. File import is not independent source authentication. No browser endpoint, monitoring or B gate is activated by this adapter. Legacy V1 reports have no last-scan field; that clock stays unknown.

## Supported vs unavailable

- Unique buyers/sellers: UNKNOWN. Jupiter net buyers and trader counts do not substitute.
- Holder growth: provider-reported % and optional difference between two manual snapshots, with clocks/gaps.
- Buyer concentration / largest buyer: UNKNOWN; top-holder supply is a different denominator.
- Repeated transaction patterns: UNKNOWN; no validated classifier connected.
- Creator supply change: exact public token-balance delta for the same listed address, not proof of creator identity or sale.
- Confirmed creator sales: UNKNOWN without a reviewed swap decoder plus creator attribution.
- Previous creator launches: provider count only; individual launch attribution remains unverified.
- Fee collection behavior: #307 optional partial-history seam, not activated; current balances do not establish payments.
- Funding: separate bounded reader reports explicit SOL transfers; common control and actual source-of-funds claims remain UNKNOWN.
- Launch platform filter: unavailable; DEX venue filter is supported. A suffix or trading venue never establishes launch platform.

Wallet relationship results require a future reviewed bounded service adapter before display as acquired evidence. No arbitrary imported wallet JSON is upgraded to verified evidence.

## Mobile contract

No automatic fetch on initial load, a hash link, navigation, visibility change or timer. Only deliberate Scan, Check or Refresh actions acquire data. Timers update stale labels only. Exiting a token preserves Radar scroll and filters. Exact CAs, source hashes, source times and original pair/account links remain in disclosures. Caches are memory only and capped; refresh cancellation prevents previous-token results overwriting the current token.

Device persistence is explicitly opt-in and contains only CA, name, symbol and saved time. Synthetic state uses a separate in-memory store; it cannot enter browser performance cohorts or real saved lists.
