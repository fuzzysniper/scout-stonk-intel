# Second-wave intelligence B / 2 — SOURCE OFF

Dependent on #316 `0a86d1c6da53c5e01a3eb61fb72fd350dd1f45b2`, preserving #312, #314, the original `evaluateWave`, V1 research journal and REVIVAL. Related research: #149 / #274. This addition distinguishes observed distribution, absorption, deceleration, possible exhaustion, accumulation, expansion and failed recovery. It is not a probability model, trading recommendation, deployed feature or demonstrated edge.

**Genuine validated prospective sample: N=0.** WOFL is an exploratory case with one genuine public market-context receipt, not verified distribution evidence. Its result is **INSUFFICIENT EVIDENCE**. All runnable signal and forward examples are explicitly synthetic. No existing collector data are enrolled or relabeled.

## Integration

```js
import { evaluateIntelligence } from '../private-preview/lib/wave-intelligence.mjs';
const output = evaluateIntelligence(snapshot, { previous: frozenFirstDetection });
```

The pure, bounded engine performs no network, database, environment, filesystem or scheduling operations. `previous` defaults to null; the research journal supplies the original first qualifying decision rather than accepting a replacement baseline. Output version is `wave-intelligence/2`; [contract.d.ts](contract.d.ts) defines C's requested fields. Coverage, evidence confidence and descriptive conditions are separate. A numeric confidence or predictive probability is never produced.

[INPUT.md](INPUT.md) defines **provisional B profile `wave-evidence-b/2`**, not an invented Agent A contract. At publication, searches of current PRs and wave/WOFL coordination found no published, versioned A transaction/inventory contract. The adapter deliberately rejects a fabricated A commit and never promotes genuine input through this unpinned interface. `synthetic:false` therefore cannot acquire a supported primary classification. C can develop against fixtures and present the genuine WOFL unknown state, but must not present synthetic outputs as live.

When A publishes: pin the exact schema and commit, test its receipts/units/finality/coverage against this adapter, reconcile account ownership and pool withdrawal rights, and independently review any promotion of genuine results. Do not silently rename A fields, assume WSOL, or change thresholds. No A/C source or UI files are changed here.

## Reproduce offline

Node 24.22.3, repository lockfile. From the repository root:

```sh
node --test --test-isolation=none experiments/creator-fees/second-wave-v2/test/*.test.mjs
node experiments/creator-fees/second-wave-v2/demo.mjs
node experiments/creator-fees/second-wave-v2/case-wofl.mjs
```

The demo shows simultaneous distribution/absorption, a temporary rally reversing into a loss, a missing control, and separately labeled genuine WOFL context. Tests also cover all eight classifications, high remaining inventory, withdrawals without sales, unknown prices, funding dependence, missing windows and disappearing tokens. It does not make a provider request.

## Local prospective journal

`appendResearch` / `replayResearch` / `researchSummary` work on explicit events. `cli.mjs` adds a separate local JSONL file, exclusive writer lock, file/directory fsync, size cap, chain and caller-supplied expected head:

```sh
node experiments/creator-fees/second-wave-v2/cli.mjs append LOCAL_JOURNAL LOCAL_EVENT EXPECTED_PREVIOUS_HEAD
node experiments/creator-fees/second-wave-v2/cli.mjs report LOCAL_JOURNAL EXPECTED_CURRENT_HEAD
```

These are developer reproduction commands, not a request for founder terminal work. The empty journal head is 64 zeros. Retain the current head independently of the journal to detect truncation; a hash chain alone cannot prove freshness or source authenticity. An uncertain partial append, stale expected head or abandoned lock stops processing. No automatic repair, history deletion or replacement is implemented. Trusted local filesystem ownership is assumed; this is not remote/serverless durability. The original SQLite and hosted storage implementations remain untouched and are not automatically scheduled or connected.

See [RESEARCH.md](RESEARCH.md) for first-event enrollment, controls, six follow-ups, missing-data denominators and exact-size quote estimates. See [VALIDATION.md](VALIDATION.md) for measured checks and limitations.

## Review and rollback

Both Vercel configuration roots suppress only `research/second-wave-b-v2`; no deployment is authorized. CI is credential-free and blocks external source and SQL access. No dependencies, APIs, SQL, source gates, auth/STOP, collector history or release refs change. To abandon the draft, retain any local journal and independent head, then stop using the new modules. No database rollback or counter reset is needed or authorized.
