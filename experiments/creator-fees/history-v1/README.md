# SCOUT creator-fee distribution history V1 — Agent C draft

Isolated dependent implementation on #305 `a42df41ed3ac937b1ad35d2ee5f7d69a02ba7436`. Agent A's balances, current claimability and the existing private Preview are unchanged. This folder has no hosted route, activation hook or automatic acquisition.

**Status: implementation for review; genuine history acceptance HOLD.** The selected executor failed before shell/browser access. Public GitHub documentation was read; no Solana or Donate.gg request was made by C. No new genuine transaction signature is claimed.

## Review without a terminal

Download `preview.html` using GitHub's Download raw file action and open it locally. It is one self-contained HTML file with no imports, network, storage or telemetry. Default evidence is unavailable. Expand Offline review examples for persistent DEMO / SYNTHETIC scenarios. This is a review artifact, not a live lookup or hosted preview.

## Implementation

- `acquire.mjs`: bounded finalized history discovery, deduplication and retained transaction parsing.
- `parser.mjs`: exact pinned instruction/event layouts, CPI ancestry, versioned loaded addresses, explicit SOL and historical WSOL transfers; unrelated transfers never establish creator payouts.
- `summary.mjs`: mint-specific recipient payouts, separate creator-wide collections, internal sweeps and relay stages; no sum across those stages.
- `processor.mjs`: separate provider-reported gross/net/config snapshots. Neither settlements nor nonprofit registry labels prove bank receipt or endorsement.
- `component.mjs` + scoped `.scout-distributions` view: subtotal, last observed payout, actual recipient amounts, event allocations, routing history and source receipts.
- `contract.d.ts`: additive `distributionHistory?: DistributionHistoryV1` for #305. No parent contract edit.
- `source-pin.json` / `SOURCE-REVIEW.md`: exact official current and legacy revisions, supported and unsupported layouts.

Exact amounts remain decimal base-unit strings. SOL and WSOL subtotals remain separate. A collection from a creator-wide vault has `mint:null` and cannot enter a requested mint's payout total. Current configuration only discovers addresses; it cannot establish historical allocation.

## Credential-free execution when an executor is restored

Existing #305 local dependencies must be installed by its established workflow. No new packages or lock changes are introduced.

```sh
node --test experiments/creator-fees/history-v1/tests/unit.test.mjs
node --test experiments/creator-fees/history-v1/tests/pda.test.mjs
node experiments/creator-fees/history-v1/build-preview.mjs
node experiments/consumer-mvp/web/node_modules/@playwright/test/cli.js test --config experiments/creator-fees/history-v1/playwright.config.mjs
```

Separately authorized bounded public read command (NOT run for this draft):

```sh
node experiments/creator-fees/history-v1/run.mjs --read-public 4fLuSiBTiMsJRmYqnY5sGuVsaDR7UwRt3cZTur4npump --output /tmp/freenet-history.local.json
```

This writes a new local file using exclusive creation, including original provider bodies, response hashes, timestamps and the ledger. No archive, credentials or hosted database is accessed. Preserve the raw capture for independent review; sanitize before publishing.

The CLI discovers sharing/curve/pool/vault/processor relay addresses. Direct creator-wide discovery needs an existing mint-matched #305 snapshot passed to `acquireHistory({snapshot,...})`; it does not acquire Agent A's account state itself.

## Integration seam (not activated)

A coordinator can call `acquireHistory({mint, PublicKey, snapshot, rpc})`, then `attachDistribution(existingResponse, history)`. This returns a new object and requires exact mint/version matching. Keep history loading/failure separate from current-balance loading. Use `mountDistribution(element, history, {name, nowUTC})`; provide the view clock, re-render on refresh, and call its cleanup when unmounting. Missing/invalid clock or age over 15 minutes gets a stale banner; historical evidence is retained, current routing is unknown. Use component.css (scoped to .scout-distributions); do not install the standalone preview.css global styles into production.

Both `synthetic` and `public-rpc` are provenance modes, not a trust boundary for arbitrary client JSON. Only the controlled acquisition/parser may construct the public-rpc contract. Browser state must not upgrade user-supplied fixtures into public evidence.

## Remaining acceptance work

See `TEST-EVIDENCE.md`, `FREENET-RECONCILIATION.md`, and `LIVE-VERIFICATION.md`. Node/real SDK/HTTP/browser execution and original transaction capture remain necessary. No lifetime claim, complete SDK implementation review, genuine case matrix, screenshots or live reconciliation is asserted.
