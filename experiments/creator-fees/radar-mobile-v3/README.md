# SCOUT Radar mobile V3 — Agent C

Separate successor frontend based on #312 `b67c1326de305d188109bfa4315f4eb99a8b7268`. Existing private-preview entry points, Agent A logic, B's worker/persistence and #307 stay unchanged.

## Review

- `review.html`: self-contained offline artifact. Download raw file and open locally. Default state is empty/unavailable, not a synthetic live feed.
- Proposed isolated private-preview path: **/scout-v3/**. Source lives under `private-preview/public/scout-v3/`; no existing page or route is replaced.
- RADAR / LOOKUP / PERFORMANCE navigation. Explicit manual scans/refreshes; no background collection or scheduled activation.
- Synthetic examples are behind one disclosure and keep a persistent DEMO / SYNTHETIC banner. Their watch/recent lists remain separate in memory.
- Device watchlists/recent CAs are opt-in, bounded and use only `unfarmd.scout.v3.preferences.1`. Original phone logs and B's databases are never read or edited automatically.
- Lookup links prefill an exact CA and do not auto-query. Copying is local; nothing is posted.

## Integration

The frontend uses existing protected same-origin GET endpoints with the unchanged `X-Scout: inspect` header. Four reads per manual detail: market + intel, then lookup + profile, at most two concurrent. No auth bypass. Session client budget: 40 attempted reads, 10 MiB aggregate, 2 MiB per response, 35-second deadline/read, ten-second cooldown per endpoint/mint, no retry. A scan uses one existing radar/discover request; the backend retains its own provider fanout. These are per-page limits, not a distributed provider quota.

Read `INTEGRATION.md` for exact consumed fields, unavailable capabilities and B's adapter seam. Performance can import the existing #312 worker report, phone export or actual B #314 V2 report. The latter is tested against pinned real B analytics with synthetic local inputs; hosted B service access remains unconnected.

## Wallet intelligence

Existing Jupiter reported participation/holder fields and finalized listed-address holdings are displayed with separate source clocks. Two deliberate snapshots can establish a scoped provider holder delta or an exact listed-address token balance delta. Neither establishes a sale.

`wallet-read.mjs` is a separate opt-in public Node reader for up to ten recent finalized transactions involving an address. `relationships.mjs` extracts explicit successful native SOL transfers, including CPI and versioned loaded addresses. It does not classify swaps, source-of-funds legitimacy, common control or real-world identity. This reader is not wired into a hosted endpoint.

The local Cloud executor is unavailable. A separately authorized one-shot GitHub runner check retrieved genuine Jupiter metadata and a finalized Solana slot; the signature-list request timed out and stopped without retry. See evidence/public-freenet-2026-12-29.json and EVIDENCE.md. Synthetic UI tests are not live acceptance.

## Commands for an available executor

```sh
node --test experiments/creator-fees/radar-mobile-v3/tests/*.test.mjs
node experiments/creator-fees/radar-mobile-v3/build.mjs
node experiments/consumer-mvp/web/node_modules/@playwright/test/cli.js test --config experiments/creator-fees/radar-mobile-v3/playwright.config.mjs
```

Use the existing locked browser tooling. No package or dependency change.

Separately authorized public read, no credentials (not run here):

```sh
node experiments/creator-fees/radar-mobile-v3/wallet-read.mjs --read-public ADDRESS /tmp/scout-wallet.local.json
```

Maximum 12 RPC attempts / 60 seconds / 4 MiB; one finalized anchor + ten-signature page + at most ten transaction reads, no retries. Original bodies/hashes retained in a new local file; never overwrite an existing capture. No SQL, paid resource, wallet connection or transaction submission.

## Rollback / boundaries

Do not expose /scout-v3/ until independent review and separate deployment approval. Retire this isolated path to return to unchanged #312 pages; do not delete existing browser logs. This branch adds only its own false deployment flags to root and private-preview vercel.json before publication. New offline CI has read-only repository permission and no deployment steps, secrets or source reads.

Root typecheck/lint/build and browser CI are attempted by the scoped workflow. Read exact run conclusions on the PR; prepared tests are not evidence of passing execution. Physical iPhone Safari acceptance remains distinct from Chromium emulation.

## Authorized one-shot public evidence

The workflow's separate public-evidence-once job runs only on the exact push message SCOUT_C_ONE_SHOT_PUBLIC_EVIDENCE_1 [skip render]. It executes one exact Freenet mint Jupiter lookup (8s / 256 KiB), then the existing 12-call / 60s / 4 MiB public RPC relationship reader for the returned listed address. At most 13 calls, no retry, keys, hosted service writes or scheduler. Missing/provider-denied evidence remains explicit. Raw public receipts are kept in the workflow artifact; the PR links the actual outcome. This is research acquisition, not hosted source activation or a UI live-acceptance claim.


B #314 follow-up: pinned d7d6c8c33410e570918801973587ade90864ced0. See INTEGRATION.md for the actual V2 offline adapter, exact-source compatibility test and server-only READ_TOKEN boundary. No hosted B integration or activation is claimed.
