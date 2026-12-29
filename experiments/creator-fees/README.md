# SCOUT Creator Fee Intelligence V0 — isolated offline experiment

Question: **Where is the money actually going?** One address, allocation/control first, material caveat next, receipts one tap away. Independent UNFARMD / Outlier identity; no Pump or beneficiary affiliation.

Base: private-beta commit **1d32ba95343698af739b9893310e481f1888cbf0**.
REVIVAL #303 is preserved at **e542694c0f0dd45aeab6d2c514de13f13ac439f3**.
Related research principles: #149 and #274. This experiment does not extend their operational permissions.

## Review artifact

Download [standalone.html](./standalone.html) using GitHub's Download raw file control, then open as a local HTML document where the device supports interactive local HTML. No server, install or network is required by the document. iOS Files/Quick Look may not execute JavaScript: direct iPhone artifact execution is **not verified**. No hosted preview was created.

The initial screen contains no token analysis. Pasting a mint checks its format only. An exact Freenet match offers a separate button to open the December 28 snapshot. Switching reports clears stale input and example selections. Under **Review reference & synthetic examples**, load the supplied FREENET reference or a fictional A–J scenario. Reference mode never marks supplied claims VERIFIED. A synthetic VERIFIED badge is explicitly scoped to fictional evidence. Clear removes the displayed session; no storage, tracking or wallet APIs.

The file includes all styles, data and code. It uses a restrictive CSP, no external scripts/fonts, and no automatic network requests. Account explorer links are external, user-initiated navigations, never acquisition or verification.

## Implementation

- contract.mjs / contract.d.ts: versioned offline evidence, amount arithmetic, receipt validation, claim states and stale projection.
- adapters.mjs: separate sharing, bonding-curve vault, PumpSwap WSOL, donation-PDA and processor adapters. Pump raw account decoders are pinned to protocol-layouts.json. Established Solana PublicKey is injected by trusted caller code; there is no custom elliptic-curve/PDA algorithm.
- No Solana SDK exists in the root or inspected experiment dependency graphs. No dependency was added. Offline SDK address derivation and synthetic owner checks passed using a scratch installation. See [test evidence](TEST-EVIDENCE.md).
- Donation adapters deliberately return UNKNOWN: program ID, canonical seeds, owner/layout and authenticated settlement schema have not been established. Supplied addresses alone are not a decoder.
- Raw account adapters do not acquire evidence or assert finality. The UI uses only supplied references and labeled fixtures, not the output of live decoding.
- fixtures.mjs: supplied historical FREENET reference, all ten fictional adverse scenarios, manual no-evidence state.
- shell.html/style.css/view.mjs/app.mjs: isolated mobile interface; standalone.html is the deterministic bundled artifact.
- No production, A/B, collector, runtime, dependency or workflow file changes. Sole root edit: this experiment branch's false Vercel deployment flag, present before branch publication.

## Verification commands for an execution-capable reviewer

These are maintainer instructions, not a founder terminal requirement.

1. node experiments/creator-fees/build.mjs --check
2. node --test experiments/creator-fees/tests/unit.test.mjs experiments/creator-fees/tests/artifact.test.mjs
3. With separately reviewed @solana/web3.js available locally: node --test experiments/creator-fees/tests/sdk.test.mjs
4. Existing Playwright/axe installation: node experiments/consumer-mvp/web/node_modules/@playwright/test/cli.js test --config experiments/creator-fees/playwright.config.mjs

No automatic npm install or external source call. The SDK suite intentionally fails when the SDK is missing; it does not skip the gate. The browser suite uses local file navigation and rejects HTTP(S) requests. Four projects: 320×740, 390×664, 390×844, 1280×900. Covers keyboard/focus, touch, exact mint, source receipts, all scenarios, axe, 200% text reflow, overflow, invalid input and Clear. Screenshot output names explicitly label reference or synthetic data.

See [TEST-EVIDENCE.md](./TEST-EVIDENCE.md), [BENCHMARK.md](./BENCHMARK.md), [CONTRACT.md](./CONTRACT.md) and [LIVE-PLAN.md](./LIVE-PLAN.md).

## Product critique

Kept: one address action, allocation/control statement, bank-receipt caveat, money categories and evidence access.
Removed from the main view: indicator tables, legitimacy scores, chat, donation buttons and promotional claims.
Still potentially too much: the full money trail and claim glossary. They remain disclosures. “Lifetime distributed” is qualified as a reported historical total, never proven lifetime coverage.
The ten-second comprehension target and 390px fit are **design targets, not observed user-study results**.

## Holds / rollback

No live RPC, signing, wallet, claiming, credentials, SQL, provisioning, deployment or merge. Preserve the working protected Preview. Close this draft and delete only its experiment branch to abandon it; do not change the baseline or #303. No data migration or hosted rollback is required.
