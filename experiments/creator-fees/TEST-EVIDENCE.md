# December 29 • Offline verification for #304

Refs #149 and #274. Starting from 44f4d93c, all four Chromium layouts failed axe's definition-list check. Notes now live inside the associated definition. Manual input previously displayed a historical banner and a fixed evaluation date. It now shows only the entered address and evidence limits. Only the exact benchmark mint offers the separate, dated snapshot. Switching examples clears stale form state.

- Node 24.24.0 ran 32/32 tests, including 56 nested pure checks. Solana web3.js 1.98.4 reproduced the supplied Pump addresses and exercised synthetic account data. No RPC.
- Standalone rebuild and byte check passed. TypeScript 7.1.2 checked contract.d.ts with ES2022, NodeNext and Node types. The full repository checkout was unavailable, so the root production build and root typecheck remain unrun.
- Playwright 1.64.1, axe-core/playwright 4.14.0 and Sparticuz Chromium 158.0.1 ran in scratch with the repository config and a local executable path override. 11 passed across 320×740, 390×664, 390×844 and 1280×900. Desktop touch alone was skipped by design. Includes keyboard, touch, reflow, session isolation and no network checks. No dependency or workflow changes.
- 44 full page captures generated. First-screen crops for [Freenet](evidence/Freenet-390.png) and [synthetic scenario A](evidence/Scenario-A-390.png). Real iOS and hosted execution untested.
- Scope remains offline. No new financial evidence. Roll back by reverting this follow-up. The original test-evidence.json and notes below describe the parent only.

# Test evidence — honest execution boundary

Environment 443d7fe749f88191b8427099082b5699 is unavailable. The selected executor returned "failed to query executor configuration capabilities"; a fresh shell probe on 2026-12-28 also returned unavailable. No filesystem, Node, Chromium or screenshots could be executed there.

## Executed in the functions.exec V8 JavaScript runtime

- 56 pure checks from tests/checks.mjs: all passed. Real contract/fixtures/decoder/view function bodies were evaluated after stripping ESM import/export declarations. No Node runner, DOM, SDK, browser or network was substituted.
- 12 static artifact checks: all passed. Self-contained resources, restrictive CSP, no source/storage primitives in runtime modules, empty default, ten labeled synthetic options, no unresolved build placeholders, bundled-script syntax compilation.
- Standalone output was assembled using the same deterministic string transformations as build.mjs.
- The raw SharingConfig decoder tests use an explicitly named TestByteKey for byte-to-text inspection only. They establish offsets/bounds/discriminator handling; they do NOT establish public-key/PDA correctness.
- No authentic chain evidence was acquired. Numeric benchmark comparisons are comparisons to founder-supplied literals.

These results are source-level offline checks. They are NOT Node test-runner results, GitHub CI, browser behavior, accessibility certification, mobile layout acceptance, independent account verification or hosted acceptance.

## Prepared, NOT executed

- Node unit and artifact suites.
- build.mjs --check in Node.
- SDK-backed PDA derivation and 30 positive/negative adapter checks. Reviewed @solana/web3.js is not installed. The SDK suite fails rather than silently skipping this prerequisite.
- Chromium at 320×740, 390×664, 390×844 and 1280×900.
- Axe accessibility, keyboard/focus, touch targets, 200% text reflow, all ten adverse scenes, exact mint, receipt navigation, unavailable/stale/zero distinctions, Clear and no external request assertions.
- Benchmark/adverse screenshots. None exist; no mock images were substituted.
- Root application typecheck/production build mandated by AGENTS.md: unavailable. Production source/dependencies are unchanged, which does not mean these commands were run.

## Scope and remaining acceptance

Current draft is reviewable offline code and artifact, not a completed live verification product. Browser and SDK blockers remain explicit. The first execution-capable reviewer should run the committed commands and retain screenshots against the exact head, without provider access. No founder terminal or device test is requested.

GitHub CI state must be read from the exact published SHA and reported separately in the PR. Do not inherit CI results from baseline or REVIVAL.
