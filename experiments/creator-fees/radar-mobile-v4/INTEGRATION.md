# Wave V1 — C integration seam and remaining requirements

## Exact inputs
- #313: 32ecc9a775326cea5376e8b3a378cad418ab32e4.
- #312: b67c1326de305d188109bfa4315f4eb99a8b7268. Existing radar/discover/market/intel/lookup/profile routes remain unchanged.
- #314 current inspected: 84fe3a1d41ed1b229b9c56b32362b44363e9ad4b. Its hosted/performance.mjs Git blob is 6fd328f0efb999847afee57f3229c8c7a6114c06 and hosted/contract.mjs is d56c4014fc206775b61717b4bde98d59e7610560: byte-identical to V3's tested B sources. Its service READ_TOKEN remains server-only; no hosted report connection is added.
- A/B wave modules: not available when this draft was prepared. No placeholder source/scorer file is created. Synthetic wire handlers in tests are NOT real A/B integration.

## Assigned source and scorer ABI
A owns private-preview/lib/wave-source.mjs: collectWave({mint,now}).
B owns private-preview/lib/wave-score.mjs: evaluateWave(snapshot,history).
C's handler passes a validated shared snapshot and an empty history array. There is no client-controlled history, server-persisted wave history or inference of lifetime coverage. If B needs prior snapshots beyond A's stated window, a separately reviewed history interface is required; do not reuse browser checkpoints as authoritative acquisition.

Shared snapshot: version wave-v1; exact mint; pool and quoteMint (valid address or null); integer millisecond asOf; coverage object; bounded trades (<=1000), wallets (<=250), evidence (<=128). These limits are transport safety limits, not evidence sufficiency thresholds.

## Provisional nested display contract — requires A/B reconciliation
User handoff fixes the top-level snapshot keys and states, not nested receipt/scorer fields. C's strict optional projection is deliberately fail-closed:
- Evaluation: version wave-v1, exact mint/asOf, one of the seven assigned states, summary, stateEvidenceIds, findings, risks, unknowns, invalidation.
- Findings: id in drawdown / repeatAccumulators / sellPressureChange / creatorSales / earlyWhaleExits / retainedAccumulators / walletConvergence / rewards; value; unit; status OBSERVED / REPORTED / UNKNOWN; summary; scope; evidenceIds.
- Receipt: unique id; kind transaction / account / provider; source; observedAt in milliseconds; scope; optional finalized slot, exact transaction signature, address or sha256 response digest. Public results need at least one original locator/digest. URLs are constructed from validated signature/address only.
- Provider-backed findings are REPORTED. Missing links, duplicate receipt IDs, future clocks, malformed dimensions, wrong identity or incompatible contracts withhold conclusions. Expired snapshot or supporting receipt removes the current state and current numeric conclusions.
- drawdown is supplied by B against a specifically observed high, never labeled ATH. Sell-pressure display means B's comparable sell-volume-window change; no inference from price alone. Exact window and scope belong in receipts.

C does not reimplement analytics. If A/B produce different reviewed nested fields, add a small adapter and run the real A → B → endpoint → browser path before declaring compatibility. Do not change A/B to satisfy an illustrative fixture.

## HTTP and frontend
GET /api/wave?mint=EXACT_CA; no additional parameters or request body. Existing platform Preview Protection remains owner authentication. The handler additionally requires VERCEL_ENV=preview, X-Scout: inspect, exact Host=VERCEL_URL ending vercel.app, matching Origin if supplied, and same-origin/none Sec-Fetch-Site if supplied. Arbitrary aliases/custom domains are not admitted. These checks do not authenticate the owner by themselves.

Success envelope: {version:'scout-wave-response/1',mode:'public',mint,snapshot,evaluation,historyScope}. Missing modules, provider failures or incompatible output return 503 with no illustrative fallback. Production and mismatched origins fail before loading modules. Real owner protection still requires operational verification after separate deployment approval.

One explicit scan: one existing discovery read plus at most five wave enrichments, max two concurrent. One explicit investigation: market/wave/intel/lookup/profile, max two concurrent, fast independent partial rendering. Page-session client cap remains 40 attempted calls / 10MiB, 2MiB response cap, per-route/mint cooldown, no automatic polling/retry. Backend provider fanout is A's responsibility and remains unverified until its actual module is integrated.

## Local watch data
Key unfarmd.scout.v4.watch.1: up to40 entries of identity, addedAt, first/latest market sample (exact pool, market cap, liquidity, sample clock), source wave clock/state and <=8 transitions. Persist only after user Watch; no transactions, wallet histories or credentials. Synthetic list is memory-only. Changes require increasing sample time and the same exact known pool; no percentage from zero/unknown baseline. Old V3 storage is untouched. Imported local data is not authenticated source evidence.

## Named live test matrix
ST D69K7CpWYCd3WxPsygBPBP9HoNdssAiEb2SRTWARfpcV
CIV C1VDzq69QYzNvzbDipsA4ofCeFbenXarbnT6thgW7siP
Nemotron Dq6yzGfuSub6K3adMhRB375AzFgyRZo31U95b3uiPtJ3
Freenet 4fLuSiBTiMsJRmYqnY5sGuVsaDR7UwRt3cZTur4npump

Each is an inert exact-mint input, not a result. Browser tests use explicitly synthetic unavailable transport for these CAs, never fabricated live analyses. Genuine wave acceptance is blocked until A/B exist, nested contracts match and bounded source review is complete.

## Minimum integration steps
1. Pin actual A/B wave commits and reconcile optional nested projection.
2. Run actual A collector parsing genuine-shaped original bytes → actual B evaluator → real C handler → mobile UI, with source-OFF fixtures and all negative controls.
3. Verify A's provider/call limits and any history requirement. Preserve all underlying gates.
4. Separately authorize protected Preview deployment; verify effective owner protection and immutable host binding. Then run bounded genuine observations for all four named mints, retaining raw receipts and gaps. No approval is inferred from this code-only draft.
