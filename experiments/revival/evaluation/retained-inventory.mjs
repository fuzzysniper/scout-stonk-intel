// Metadata-only inspection of fixed, already-retained repository artifacts.
// No financial values, raw response bodies, external URLs or credentials are emitted.
import { readFileSync } from 'node:fs';
import { hash, PROTOCOL_DIGEST, WSOL } from './core.mjs';

const paths = {
  rewards: 'data/reward-snapshots.json',
  capture: 'docs/evidence/pair-reward-audit-2026-10-14.json',
  candidates: 'research/reward-candidates.json',
  consumer: 'experiments/consumer-mvp/evidence/retained.ts',
  dexReview: 'docs/trader-pulse/SOURCES.md',
  jupiterReview: 'docs/v4/ca-intelligence-244.md',
  jupiterReferences: 'docs/v4/ca-intelligence-244-sources.json',
  heliusReview: 'docs/v4/helius-session-266.md',
};
export function retainedInventory() {
  const files = Object.fromEntries(Object.entries(paths).map(([id, path]) => {
    const bytes = readFileSync(new URL(`../../../${path}`, import.meta.url));
    return [id, { path, bytes }];
  }));
  const rewards = JSON.parse(files.rewards.bytes), capture = JSON.parse(files.capture.bytes);
  const candidates = JSON.parse(files.candidates.bytes);
  const consumer = files.consumer.bytes.toString('utf8');
  const records = Object.values(rewards).flat();
  return {
    schema: 'revival-retained-inventory/1',
    inspectedCommit: '76077854c4bcfb0a9b5ca20e78f5928903400582', protocolDigest: PROTOCOL_DIGEST,
    method: 'fixed local files; metadata and SHA-256 only; no independent provider authentication or legal clearance',
    files: Object.fromEntries(Object.entries(files).map(([id, f]) => [id, { path: f.path, sha256: hash(f.bytes), bytes: f.bytes.length }])),
    rewards: { exactMintKeys: Object.keys(rewards).length, records: records.length,
      fieldNames: [...new Set(records.flatMap(r => Object.keys(r)))].sort(),
      containsExecutableQuotes: false, containsCompletedHourlyBars: false },
    capture: { packets: capture.packets.length,
      originalBodyHashesMatching: capture.packets.filter(p => typeof p.body === 'string' && hash(p.body) === p.bodySha256).length,
      capturedFrom: [...capture.packets.map(p => p.capturedAt)].sort()[0],
      capturedThrough: [...capture.packets.map(p => p.capturedAt)].sort().at(-1),
      meaning: 'byte integrity of retained responses; not current truth or rights' },
    candidates: { rows: candidates.candidates.length, canonicalWsolRows: candidates.candidates.filter(c => c.quoteMint === WSOL).length,
      activation: candidates.activation, rights: candidates.rights },
    consumer: { metadataOnly: consumer.includes('"financialQuantities": "withheld"'),
      permissionUnverified: consumer.includes('"permission": "unverified"') },
    eligibleGenuineSamples: 0, sourceGo: false, activate: false,
    reuseDecision: 'No complete rights-cleared REVIVAL observation established. Existing possession is not a license.' };
}
