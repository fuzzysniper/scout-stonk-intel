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
