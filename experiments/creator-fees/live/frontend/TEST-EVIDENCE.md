# Flagship frontend V1 — evidence boundary

Base: ba60261a694d3b36499399ff1dc95683b09e5adf. The current source files and ORACLE's committed mobile preview.png were inspected before editing.

## Executed

51 pure source checks passed in the functions.exec V8 runtime, evaluating actual model/fixtures/receipt/view functions after removing ESM declarations. Checks cover existing service-response shape, wrong mint, recipient sum/duplicates, beneficiary binding, unavailable vs zero, precision, stale/missing/future clocks, source-mode separation, contradictory synthetic claim, escaping, receipt attribution and last-request ownership.

The request-epoch check uses an explicit in-memory abort-state test double, because this tool runtime has no AbortController. It verifies generation/cancellation state only. Actual browser abort behavior remains an unrun browser test.

18 static bundle checks passed: all three inline scripts compile, mode/CSP separation, self-contained assets, one existing /lookup transport call, no storage/tracking/direct provider clients, no remote resource in receipt SVG, no build placeholders and preserved offline scope. Regenerated bundled artifacts match their source transformation.

## NOT executed

The environment 443d7fe749f88191b8427099082b5699 failed to start: exec-server connection attempt failed / managed environment provisioning failed. No shell/Node/browser execution was available.

- Node test runner and build.mjs --check (the transformation was checked in V8, not Node).
- Type/declaration check, original full tests, root production build.
- 30 planned Chromium tests across five viewports.
- Axe, keyboard, touch, 200% text, actual PNG/download behavior and screenshot capture.
- Real iPhone Safari or downloadable HTML execution on iOS.
- New live-service/provider acceptance.

No new screenshots exist. The SVG receipt example is generated vector evidence, explicitly SYNTHETIC, and is not browser proof.

## Attribution

ORACLE reported earlier 44/44 Node tests and a finalized Freenet observation at slot 487380701, 2026-12-29 11:36:31 UTC, plus browser checks at 320/390/1280 for the base. That is historical upstream evidence only. No new live records are reconstructed from its screenshot or presented as current.

The committed test harness uses unmistakably synthetic service-shaped responses and intercepts every HTTP request. It tests the frontend contract boundary, not real acquisition or analytics. No provider was contacted in this assignment.

## Acceptance HOLDs

Fresh exact-head browser/Node/declaration checks and screenshots require a functioning executor. Until then, layout fit, screen-reader behavior, clipboard and download support are unverified. Restore execution and run the committed suite before promoting this design. No founder device/terminal step is requested now.

Upstream integration gaps: no verified token metadata, no typed no-sharing/mismatch state, no complete lifetime ledger, no bank receipt, no verified official endorsement, no full routing history. Maintain honest unknowns until A/B return reviewed typed evidence. No backend change is part of this work.
