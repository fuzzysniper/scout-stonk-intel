# Test evidence — explicit execution boundary

## Executed in this session
- 39 deterministic parser/accounting/adversarial checks passed in the available functions JavaScript V8 evaluator.
- 5 async bounded-acquisition checks passed using synthetic transport and the actual acquisition + parser + summary modules.
- 14 presentation checks passed: synthetic separation, escaping, exact integer formatting, missing/zero, stale clocks, mint access and receipt scope.

Total **58 checks**. The evaluator loads the same JavaScript source using an in-memory ES-module shim. This is NOT Node, a browser, GitHub CI, real RPC, SDK-PDA proof or genuine-data acceptance. The synthetic PDA map tests binding and negative cases, not elliptic-curve derivation. The independent real-SDK Freenet address check is separate and unrun.

## Prepared, not executed
- Node test runner and real @solana/web3.js PDA comparisons.
- Node fetch/streaming/SHA-256 transport and filesystem capture.
- Chromium at 320×740, 390×664, 390×844, 1280×900; touch, keyboard disclosure, clipboard denial, axe accessibility, 200% text, zero external requests and screenshots.
- Root application build/typecheck/lint (no application/dependency changes).
- Genuine finalized Solana history, Donate.gg reporting, Freenet reconciliation and live case matrix.

The selected Cloud executor 443d7fe749f88191b8427099082b5699 is failed; repeated minimal shell checks report unavailable. No screenshots were generated. No earlier screenshots or tests are relabeled as current-head evidence.

## Static restrictions
Only the new history-v1 folder plus branch-specific false deployment flags are changed. Existing private-preview APIs/accounting, A/B work, prior prototypes, root dependencies, runtime, secrets and production are untouched.

Branch suppression must be present in both repository-root vercel.json and the existing private-preview project-root vercel.json before the new ref is published. These false flags are additive for the new branch only; existing branches remain unchanged. No hosted configuration is changed.

## Review gaps
Actual transport, SDK compatibility and byte-for-byte real transaction decoding must pass before integration. Legacy log-only events, non-WSOL quote paths and crank direct-account mutation are explicit unsupported gaps, not silently accepted amounts. Lifetime and ultimate beneficiary receipt remain unknown.
