import { fixture, key, NOW } from './fixtures.mjs';
import { appendResearch, researchSummary, PROTOCOL_HASH, STUDY } from './research.mjs';
import { evaluateIntelligence } from '../private-preview/lib/wave-intelligence.mjs';
import { woflReview } from './case-wofl.mjs';
const signal = fixture(), control = fixture({ mint: key(901) });
for (const a of control.actors.slice(1))
    a.classification = 'ambiguous';
let records = appendResearch([], { kind: 'scan', at: NOW, synthetic: true, activate: false, universe: { scope: 'SYNTHETIC two-candidate demonstration', complete: true, expected: 2 }, candidates: [{ snapshot: signal }, { snapshot: control }] });
for (const [h, duration] of Object.entries(STUDY.horizons)) {
    for (const s of [signal, control]) {
        const missing = h === '72h' && s === control;
        records = appendResearch(records, { kind: 'observation', at: NOW + duration, synthetic: true, activate: false, mint: s.mint, pool: s.pool, quoteMint: s.quoteMint, status: missing ? 'not_listed' : 'observed', source: 'SYNTHETIC ONLY', responseSha256: 'e'.repeat(64), sourceAt: missing ? null : NOW + duration, priceUsd: s === control ? 3.2 : h === '5m' ? 6.15 : h === '72h' ? .3075 : 3.075, liquidityUsd: h === '72h' ? 0 : 50000 });
    }
}
console.log(JSON.stringify({ label: 'SYNTHETIC RESEARCH, SEPARATE GENUINE WOFL CONTEXT', protocolHash: PROTOCOL_HASH, syntheticClassification: evaluateIntelligence(signal), syntheticForward: researchSummary(records), genuineWoflContext: woflReview() }, null, 2));
