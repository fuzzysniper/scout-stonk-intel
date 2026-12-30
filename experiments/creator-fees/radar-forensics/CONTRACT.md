# Additive presentation contract — proposed, not A/B integration acceptance
Version: scout-supply-display/1. Display-only, no new endpoint or acquisition.
Input: {version,mode:"public"|"synthetic",mint,asOf,state,summary,stateEvidenceIds,evidence,claims,limitations}.
- Exact valid 32-byte base58 mint. asOf UTC epoch milliseconds, maximum 15-second future skew; current TTL 180 seconds.
- state is upstream-supplied ACTIVE DISTRIBUTION / ACCUMULATION OBSERVED / MIXED EVIDENCE / SUPPLY UNKNOWN. Browser does not calculate analytics.
- Every current state references 1–16 current receipt IDs. Missing or stale references withhold the current conclusion.
- Up to 64 evidence entries: unique id, kind transaction/account/provider, source, scope, observedAt <= asOf, optional slot, original signature or address. Public mode rejects synthetic receipts. Original explorer links are constructed from validated identifiers; arbitrary source URLs never rendered.
- Up to 16 claims: unique known topic ID, label, text value, status VERIFIED / REPORTED / CONTRADICTED / UNKNOWN, scope, evidenceIds. Topics launchAcquisition / lpInventory / fundingLinked / retention / selling / accumulation / distributionTrend / invalidation.
- VERIFIED is an upstream assertion, not browser authentication. Provider-only evidence downgrades to REPORTED. Missing proof makes value unknown; stale evidence retains its past value only in the expanded disclosure. Missing evidence is not a contradiction.
- Inventory partition deliberately unavailable. Do not sum overlapping wallet categories. A future inventory view needs an explicit cohort, common denominator, base units, conservation reconciliation, known internal transfers and separated unexplained movements.
- Funding links do not identify common control or independent people. Transfers do not establish sales.
The genuine frontend currently calls projectSupply(null,...) and shows unknown; no #316 schema is mislabeled as this contract. The explicit WOFL review action constructs a separate supplied-historical view, never passed through the public projector, never indexed in discovery or tracked as an observation.

# Existing transport seam
No client/API changes. Existing manual requests: radar or discover, then at most five wave checks; per-CA market/wave/intel/lookup/profile, maximum two concurrent, preserved limits/cooldowns/cancellation. New epoch prevents old responses replacing new lookup. No load/navigation/background requests.
A/B integration needs actual published contracts. B #316 wave-score/1 requires wave-history-b/1; legacy #315 does not supply it. Source failure stays unavailable.

# Imported report presentation
Preserved performance.mjs validates V1/V2/browser inputs. V1 total=observed+missed+pending. V2 total=matured+pending and matured=observed+missing+awaitingWithinGrace. Imported health is shown separately; never establishes an active collector. No service tokens in the browser.
