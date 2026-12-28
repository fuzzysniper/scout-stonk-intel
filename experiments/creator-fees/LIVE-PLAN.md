# Separately reviewable read-only verification plan — NOT authorized execution

No source client is installed or called. No wallet, signature, transaction submission or fee claim is needed for reading public accounts. Do not change the protected application or activate a source under this draft.

## Minimum first proof

Approve one named mint (FREENET), one provider, a frozen program/IDL/SDK combination and one finite read budget. First, run the local SDK/address and adversarial tests with a reviewed exact SDK version. Do not proceed if the supplied derived addresses disagree; investigate identity/version differences, never patch expected values to pass.

Provider candidate: official Solana mainnet public RPC, https://api.mainnet-beta.solana.com. Requires finalized getMultipleAccounts, getMinimumBalanceForRentExemption, getBlockTime and archival getSignaturesForAddress/getTransaction for history. Public endpoint archival completeness/service availability is NOT guaranteed. A paid provider is not assumed or permitted by this plan.

**Current rate entitlement and data-use terms have not been independently verified in this task.** A bounded attempt to retrieve primary cluster documentation via GitHub failed. The execution gate requires a dated primary terms/rate-limit review. Proposed client throttle is a conservative self-imposed cap, not an assertion of provider entitlement.

Initial account snapshot: up to eight accounts (mint, sharing config, bonding curve, canonical pool, bonding vault, WSOL ATA, supplied donation PDA, Donate.gg config) in one getMultipleAccounts at finalized commitment. Keep raw bytes, owner, executable flag, lamports, context slot and acquisition UTC. Unknown Donate.gg layouts remain uninterpreted.

1. One getMultipleAccounts (8 accounts): 1 request.
2. One getMinimumBalanceForRentExemption for native vault data length: 1 request.
3. One getBlockTime for the context slot: 1 request; null remains unknown.

**Phase 1 cap: 3 RPC requests, no retries, one mint.** It can establish only a current bounded account observation, not settlement, endorsement or lifetime totals. Comparing a coherent account batch avoids double counting a transfer in flight; record RPC-reported finality honestly, not independent consensus.

## Optional separate bounded history approval

- Up to two getSignaturesForAddress requests, one bonding vault and one donation PDA, limit 50 each, no pagination.
- Up to 50 getTransaction requests for unique selected successful signatures total, finalized commitment and supported transaction version.
- Classify actual program instructions / inner transfers and exact instruction index. Reject failed transactions, mismatched mint/config/quote, unsupported versions and ambiguous movement.
- Retain internal sweeps as movements, not new generated/distributed fees.
- Record selection/coverage boundaries. If 50 transactions or two pages cannot establish lifetime completeness, lifetime remains UNKNOWN. The supplied count of 43 is not a preselected expected chain result.

**Combined cap: 55 RPC requests (3 + 2 + 50), at most 1 request/second, no concurrency, no retries, 5-minute wall-clock ceiling, 10 MiB response ceiling.** Abort on 403/429, timeout, inconsistent identity or provider/terms uncertainty. This bounds attempts; it does not promise historical coverage.

Cost estimate: **$0 incremental spend only if the provider explicitly permits this public/free use**; no billing or paid key. Provider credit weighting, retention rights, exact rate ceiling and archive availability are unresolved; do not invent a price or use an existing secret. If public access is insufficient, stop and request review of a named supported alternative with its actual terms and quote.

## Beneficiary / processor proof

No Donate.gg API requests proposed until the program ID, authoritative IDL/seeds/version, endpoint/auth documentation, rights, pricing and stable beneficiary/settlement schema are supplied or located. A rights-cleared public export could be reviewed offline first; never request private bank details in chat.

Need recipient-address → beneficiary legal identity mapping, provenance for EIN, settled transaction IDs, period, currency, gross, categorized deductions, net and settlement state. Verify endorsement only from an authentic explicit statement. Final bank receipt remains UNKNOWN absent independently appropriate evidence; do not publish private financial documents.

Smallest next step: restore code execution and run the committed offline/SDK/browser suites, then obtain the authoritative Donate.gg schema and a dated public-RPC usage approval for the three-read snapshot. This is a review plan, not provider/source GO.
