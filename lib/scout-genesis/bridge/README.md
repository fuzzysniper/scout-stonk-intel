# GENESIS private tracking bridge /1 — source OFF

Dependent on #330 `d1f7d22338c238ed0dfd43c88aef1ceb2e3435c0`.
A's **actual** `research/genesis-live-a1` contract is pinned at
`f40ccb5cd4673841b481555b9e43eaed6982abdf`; see `pins.json` for six byte hashes.
No pilot, UI, schema, authentication, runtime installation or collector changes.

## Implemented boundary

`loadPinnedAdapter(directory)` verifies the exact local A source files and locked
package manifests before importing its pure `readSnapshot`, `pumpKeys` and `mark`
functions. The separately installed dependency graph must come from that lockfile.
No mutable remote import, global-fetch fallback or runtime secret lookup is added.
A's **unchanged** `observe(mint,{details:false})` is executed with a synthetic
intercepted fetch in compatibility tests; its output is independently normalized.

The B transport reuses A's pure decoder rather than calling its opaque live fetch:
this lets each request remain behind B's existing atomic reservation/ticket, STOP,
fence, serial read rules, timeout and streamed 262,144-byte bound. The only request
plan is `getMultipleAccounts([canonical addresses], {encoding:'base64',
commitment:'finalized'})`, JSON-RPC id 1. `publicRpcRequest({enabled:false})` supplies a default-OFF server port to the
same fixed public host used by A. It sends only that plan, omits credentials,
refuses redirects, uses no cache and combines the worker abort with a4500ms
timeout. It cannot accept another URL, headers, method or authentication. It is
not installed in any runtime; endpoint suitability/rights still require approval. No DEX/Jupiter index reads, retries,
transaction methods, alternate RPC or paid-provider fallback are available here.

Exact mint, canonical curve/PumpSwap pool, WSOL quote, stage, finalized slot,
account-set/owner/layout hashes, response hash and original receipt clocks are
checked. The response hash is computed over the actual RPC response bytes. Account
hashes are A's decoded-account hashes, not transaction signatures. Malformed,
missing, denied, rate-limited, late or unverified evidence fails the observation;
the immutable admission and failed/missing job remain. These failures do not prove
a mint disappeared or an exit failed. No sensitive exception or raw response is
returned to the browser or status log.

Per-check finalized slots cannot move backward. Equal slots must preserve exact
account hashes and venue identity, and a verified phase cannot regress. Conflicts
fail the new observation; they never replace the frozen entry. An unchanged slot
is permitted only as unchanged facts, still with unknown source time and no return.

**Source time remains null.** A finalized slot and server receipt do not establish
block time or source freshness. `priceSol` is retained only as a labeled marginal
reserve ratio. USD price, executable quotes, fees, paper fills and all price/net
returns remain unavailable. These cannot be enabled by a consumer flag.

## Fast admission and actual clocks

The existing authenticated `POST /api/scout-genesis` receives only
`{version:'genesis-check/1', requestId:<UUIDv4>, mint:<exact mint>}` and
`X-Scout-Intent: GENESIS_CHECK_AND_TRACK`. It commits an encrypted intent and
returns 202 **without RPC**. It is an acknowledgement, not a successful quote.
Same owner/request UUID returns the original ID/acceptedAt; another UUID is a
legitimate repeated check and excluded from primary statistics. Owner boundaries
and request-body limits are unchanged. No CA query string or public log is added.

The original database clocks, 5–10s initial window, nine horizons and tolerances
are unchanged: 15s,30s,60s,3m,5m,15m,1h,6h,24h. The worker receives its actual SQL
due/deadline. Only the explicit bridge assembly chooses `readTimeoutMs:4500`;
ordinary workers retain 750ms. Remaining lease/ticket/window time always wins.
A's recorded cold probes take several seconds; this increase is not evidence that
public RPC can reliably meet a five-second tolerance. Late results are not saved
as on-time and cannot repair a failed first capture. No evidence lifetime extends.

The database, independent worker and retention configuration are still OFF and
uninstalled. There is no browser-owned timer, ephemeral filesystem persistence,
new scheduler or hosted SQL in this change.

## C consumption contract

The existing authenticated tracking/detail API remains `genesis-tracking/1`.
Rows from this bridge add:

- `evidence.adapterEvidence.version = 'genesis-live-bridge/1'`: exact A commit,
  mint/stage/pool/quote/curve, finalized slot, request and receipt clocks, original
  RPC hash and bounded account hashes, `sourceAt:null`, `economics:'unavailable'`.
- `row.venueRecords.version = 'genesis-venue-records/1'`: ordered PRE_BOND,
  MIGRATING and POST_BOND groups, each with first **observed** time and original
  checkpoint IDs/receipts. `verifiedTransitionAt` and `pricedBaseline` stay null.
  `unobserved` preserves pending/failed/missing/uncertain separately; missingCount
  does not include future pending jobs.

A new pool is a separate observation group, not an independent mint, a verified
migration timestamp, a cost-basis reset or a priced graduation episode. Existing
reviewed priced-graduation rules are preserved and are not satisfied by A's reserve
marks. No synthetic results establish genuine or executable N. Current N=0/0.

## Assembly after separate approvals (not executed)

1. Keep #330 storage/source gates OFF. Review and provision its restricted roles,
   native TLS/SCRAM-PLUS, verified durability, private encryption/custody, retention
   and current independent recovery anchor separately. The original unapplied
   migration is byte-identical; this change needs no new migration.
2. Archive the exact A commit and run its locked `npm ci --ignore-scripts`. Verify
   `pins.json`; do not copy the founder's mutable pilot or import its UI/server.
3. Review the supplied fixed `https://api.mainnet-beta.solana.com` public port's
   quota/rights, private request logging and latency/cancellation. Its existence
   is not an endpoint or rights approval. No paid-provider/alternate-host support
   or credential is added. Never put credentials in C's adapter.
4. Construct `createBridgeBinding({published, enabled:<separate source GO>,
   request:publicRpcRequest({enabled:<separate source GO>}), rights:'private-research-approved'})` and pass
   its `source`, `transport`, `readTimeoutMs` to the existing independently hosted
   `runWorker`. Never call it in the HTTP admission handler. Existing SQL source
   authorization and runtime installation remain independently mandatory.
5. Demonstrate one separately approved private mint receipt, phone closure,
   unchanged original entry and one real deadline-bound checkpoint. Measure actual
   latency before claiming reliable sub-minute coverage. STOP preserves counters,
   attempts and uncertain leases; rollback stops worker/source, not data history.

Current state-only bridge: one actual request per acquired checkpoint, up to ten
per check (initial+nine); the existing conservative eight-credit reservation per
observation is unchanged: up to80 reserved/check. 500 such checks imply up to5,000
actual requests /40,000 reservations before repeats or any other source lane.
The original16000/day and80000/lifetime limits and100 checks/owner/day remain.
Daily spacing, worker concurrency and slow RPC can reduce coverage; no 500/day or
uninterrupted SLA is claimed. Dollar cost/provider rights and hosted retention
are not verified. No source acquisition occurred during this work.

## Offline reproduction and rollback

Set `SCOUT_GENESIS_A` to the exact archived A `genesis-live` directory with its
locked dependencies, then run `node tests/scout-genesis-bridge/adapter.test.mjs`
, `node tests/scout-genesis-bridge/worker.test.mjs` and
`node tests/scout-genesis-bridge/request.test.mjs`. The new workflow additionally
runs all unchanged parent/security tests, disposable PG18/TLS, actual Chromium
browser-close/restart tests, types/lint/build/archive and original mobile/benchmark.
Only synthetic identities/responses are used. No artifacts containing CA histories,
raw responses, traces, screenshots or credentials are uploaded.

Rollback: leave this draft unmerged/uninstalled, or return a future assembly to the
parent source-disabled code. Do not delete admissions, reset budgets, retry an
uncertain lease, alter the original pilot or weaken STOP. No release/deployment
was authorized or performed.
