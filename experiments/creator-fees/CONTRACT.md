# CreatorFeeEvidenceV01

Version creator-fees/0.1 accepts only synthetic or supplied-reference sources. A future authentic ingestion contract requires separate review, provider permission and evidence retention rules; changing mode to "live" is rejected now.

Every receipt retains source type/reference, observation time and precision, slot if supplied, expiry if supplied, explicit staleness, scope, original reported fields and optional account/transaction identity. A date-only historical reference is not promoted to a second-precision timestamp. A slot is never converted into an invented UTC time.

Claims reference exact receipt IDs. Missing IDs, duplicate receipts, mixed source modes and unsupported versions reject the report. Synthetic relation labels are curated test expectations, not an automatic fraud classifier. VERIFIED means supports within the explicitly synthetic scope; CONTRADICTED requires a contradictory fixture observation; UNKNOWN means missing or merely supplied reference; STALE invalidates current conclusions after expiry/change. Missing evidence is not contradiction.

Amounts use unsigned decimal integer strings (SOL/WSOL lamports, USD cents, integer counts). BigInt arithmetic avoids precision loss above 2^53. Unknown is null, distinct from zero. A floor allocation reports any integer remainder; it does not assume the protocol awards it to a particular recipient.

## Pump adapters and boundaries

Pinned primary documentation/IDL snapshot:
https://github.com/pump-fun/pump-public-docs/tree/e244b35ba70864c029411e81ed1bbd4dee4d2926

- Pump Fees sharing: [sharing-config, mint] under pfeeUxB6jkeY1Hxd7CsFCAjcbHA9rWtchMGdZ6VojVZ.
- Pump bonding curve: [bonding-curve, mint].
- Pump creator vault: [creator-vault, sharing_config] under 6EF8rrecthR5Dkzon8Nwu78hRvfCKubJ14M5uBEwF6P.
- AMM authority: [creator_vault, sharing_config] under pAMMBay6oceH9fJKBRHGP5D4bD4sWpmSwMn52FMfXEA.
- AMM WSOL ATA: [authority, classic_token_program, WSOL] under the Associated Token Program.
- Canonical pool: [pool, u16_le(0), Pump [pool-authority,mint] PDA, mint, WSOL].

Derivation delegates to established @solana/web3.js PublicKey.findProgramAddressSync. No SDK installed: no claim that the supplied addresses have been independently reproduced.

Sharing decoder enforces discriminator, owner, non-executable identity, mint, bump, active status, exact V2, 1–10 unique valid shareholders, positive integral BPS and sum 10000. Revoked admin is one program field, not universal immutability, official identity or safety.

Bonding decoder binds curve creator to the sharing config and quote to WSOL, and accepts only a System-owned, empty-data native vault at the derived address. Claimable amount requires supplied account-size rent evidence; rent missing => unknown. Unsupported historical layouts fail closed.

Swap decoder binds canonical pool identity, base mint, quote mint, coin creator and canonical creator. It requires the derived ATA, classic SPL owner, 165-byte layout, initialized WSOL, matching authority, no delegation/close authority, native backing and reserve. Uses token amount; excludes rent and unsynced lamports. Token-2022, non-WSOL and unknown layouts are unsupported, not unsafe-token judgments.

SPL 165-byte offsets were checked against the primary solana-program/token interface state.rs source. This is a layout inspection, not chain proof. Pump docs at this pin contain evolving layouts; historical bytes may need a separately reviewed version adapter.

## Accounting

Gross fees generated: UNKNOWN without complete accrual history and validated fee logic.
Unclaimed: balance snapshots by independently bound vault and slot; do not sum unmatched slots across an internal transfer.
Distributed: unique successful classified outward transfer IDs (signature + instruction/inner index), internal sweeps excluded. Helper totals only the provided, classified window; no automatic transaction classifier or lifetime completeness claim.
Gross processor amount, processor deductions, net settled: separate USD ledger with matched period/currency and source. Gross–net difference is arithmetic, not verified fee attribution.
Confirmed beneficiary receipt: separate bank/beneficiary evidence. Cannot be created from a processor “settled” status.
Beneficiary identity, recipient binding, official endorsement and routing history are independent claims.

## Donate.gg boundaries

Separate donationFeePdaAdapter and donateSettlementAdapter retain supplied references and return UNKNOWN. Bounded public GitHub repository discovery did not establish an authoritative Donate.gg program/IDL, canonical seeds, settlement API or data-use license. No third-party tracker was trusted. No undocumented endpoint was called. A schema/identity contract remains a concrete prerequisite, not an excuse to guess offsets.
