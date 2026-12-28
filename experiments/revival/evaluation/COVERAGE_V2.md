# REVIVAL B — isolated coverage correction

**Source OFF. Genuine eligible N=0. INSUFFICIENT EVIDENCE.** This is an opt-in offline successor to the coverage limitation recorded at `5d396ea9d83eaba187224a6faf55ca54e0823ea0`, not a new discovery protocol or an A compatibility assertion.

The original `core.mjs`, `study.mjs`, economic engine, reports, synthetic demonstration, preregistration and every prior test remain byte-identical. Their historical zero-baseline rejection assertion still runs and still passes. The successor is `coverage-v2.mjs`, output version `revival-discovery-coverage/2`.

## Exact distinctions

| Supplied evidence | Historical coverage | Signal treatment |
|---|---|---|
| Complete, timely, valid original zero-volume baseline bar | Covered evaluation, `COMPLETE_NONQUALIFYING` / `NONPOSITIVE_BASELINE` | Cannot qualify; zero is never replaced, omitted or averaged over different hours |
| Complete last hour with observed zero volume | Covered evaluation, `COMPLETE` | Cannot meet the unchanged last-hour volume threshold |
| Missing/unavailable volume, incomplete/absent bar or missing hourly evaluation | `GAP`, or explicit missing-hour ledger | Cannot establish a first event through that gap |
| Late, malformed, unlicensed or revisioned original receipt | `GAP`; original snapshot retained in the returned receipt ledger | A favorable replacement cannot repair the gap |
| Later hour after the zero rolls out | Covered if all original validation succeeds | May qualify only with six immediately preceding complete positive-volume hours and uninterrupted earlier evaluation coverage |

Positive-baseline evaluation delegates unchanged to the original validator. The zero path handles only its exact `NONPOSITIVE_BASELINE` rejection, after its bar/identity/source/rights validations, and completes its remaining derived-price and regime checks. It computes eligibility from the same frozen thresholds, always sets `qualifies:false`, and retains the actual mean (including a measured zero). It does not fabricate positive volume to make the old validator pass. Eligible non-signals remain available to the unchanged point-in-time control selector.

Duplicate mint/hour receipts fail closed together, including a bad original followed by a plausible repair. Overlapping bars must carry the identical original data and provenance, independent of object-key order. Changed values, clocks or payload hashes conflict rather than becoming favorable backfills. Changes to a mint's genesis clock or source kind cannot restart its coverage history. An unattributable malformed receipt holds first-event admission for the supplied batch: it cannot safely be assigned away from a candidate.

The replay preserves each supplied original snapshot and its index in `receipts`, without aliasing or modifying caller memory. Rejections have a receipt index and code; candidates denied by earlier gaps retain their own complete status, with missing hours in `gaps`. Completeness measures supplied evaluation receipts only, never market/universe coverage. A conflict causes a conservative HOLD, not a license to discard a mint's losses.

## Runnable boundary

From an offline caller, explicitly select the successor:

```js
import { discoverCoverageV2 } from './coverage-v2.mjs';
import { controls } from './core.mjs';
import { trade } from './execution.mjs';

const discovery = discoverCoverageV2(originalSnapshots);
const matched = controls(discovery.events, discovery.evaluated);
// An accepted event can feed the unchanged exact-size economic evaluator.
// Missing quotes/fees/exits continue to be withheld by trade().
```

Run the full original and additive tests with:

```sh
node --test --test-reporter=tap tests/revival-evaluation/*.test.mjs
```

No existing caller is silently switched. `evaluateStudy()` and the original synthetic report remain historical v1 artifacts; they do not claim to use this correction. The additive integration test exercises successor discovery into the actual unchanged economic engine with synthetic quotes, exact detection+five-minute entry, 24-hour exit, $100 allocation and original receipt hashes. A future study integration must explicitly select this version and separately review its original intake ledger. This change alone is not a genuine cohort acceptance or a new report.

## Validation and limitations

The additive tests cover every baseline slot, all-zero baseline, zero last hour, missing/null/negative/NaN data, incomplete/absent bars, late receipts, favorable duplicate repairs, cross-window bar/provenance replacement, first-event gaps, stable key ordering, source/genesis changes, derived/regime validation after the old guard, frozen eligibility parity, first mint across pool changes, control retention and unchanged economic execution. They also byte-compare all accepted B files/tests to `5d396ea9d83eaba187224a6faf55ca54e0823ea0`.

Frozen protocol SHA-256 remains `12dc6f9c346f52f06bd14ecf8fdaa4b4da93900cd7090ac2c69d0a45227b3747`. Thresholds, estimands, timing tolerances and financial assumptions are unchanged. Existing rights, capture feasibility, executable-evidence and universe-coverage blockers remain.

This pure bounded replay cannot detect an original receipt omitted before intake, independently authenticate clocks, establish provider rights or implement durable append-only capture. All original receipts and missing-hour history must be retained independently; comparing a favorable reduced batch is not acceptance. Its returned ledger is an in-memory diagnostic, not activated persistence. A later conflicting receipt may conservatively withhold a historical event; it must not be used to remove that event's outcome from an already locked cohort. No outcome-driven dataset replacement is authorized.

A's versioned discovery contract was not found in the current open REVIVAL PR search. `contractCompatibility` remains `PENDING_A_EXACT_CONTRACT`. No guessed field alias or permissive adaptation is introduced. C's report contract and prototype are untouched.

Rollback: stop selecting this successor or remove these additive files. There is no source acquisition, storage, counter reset, SQL, deployment, trading or external state to undo.
