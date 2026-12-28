import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { hash, PROTOCOL_DIGEST } from '../../experiments/revival/evaluation/core.mjs';
import { retainedInventory } from '../../experiments/revival/evaluation/retained-inventory.mjs';
import { captureBudget, HISTORICAL_LIMITS } from '../../experiments/revival/evaluation/capture-budget.mjs';

test('accepted B implementation, protocol and all prior tests remain byte-identical', () => {
  const base = '76077854c4bcfb0a9b5ca20e78f5928903400582';
  const paths = execFileSync('git', ['ls-tree', '-r', '--name-only', base, 'experiments/revival/evaluation', 'tests/revival-evaluation'], { encoding: 'utf8' }).trim().split('\n');
  for (const path of paths) assert.equal(hash(readFileSync(path)), hash(execFileSync('git', ['show', `${base}:${path}`])), path);
});
test('retained inventory reproducible without financial quantities or raw source output', () => {
  const inventory = retainedInventory();
  assert.deepEqual(inventory, JSON.parse(readFileSync('experiments/revival/evaluation/RETAINED_INVENTORY.json', 'utf8')));
  assert.equal(inventory.rewards.records, 603); assert.equal(inventory.rewards.exactMintKeys, 7);
  assert.equal(inventory.capture.originalBodyHashesMatching, 28); assert.equal(inventory.capture.packets, 28);
  assert.equal(inventory.candidates.rows, 16); assert.equal(inventory.candidates.canonicalWsolRows, 0);
  assert.equal(inventory.eligibleGenuineSamples, 0); assert.equal(inventory.activate, false);
  assert.doesNotMatch(JSON.stringify(inventory), /"body"\s*:|"(?:distributedTokens|holderCount|liquidity|priceUsd|marketCap)"\s*:/);
});
test('existing retained rights remain unresolved, not cleared by integrity hashes', () => {
  const i = retainedInventory();
  assert.equal(i.candidates.rights.retention, 'unverified'); assert.equal(i.consumer.permissionUnverified, true);
  assert.equal(i.consumer.metadataOnly, true); assert.equal(i.sourceGo, false);
});
test('finite request arithmetic separates metadata, assumed bars and economic bundles', () => {
  const primary = captureBudget({ controlRolesPerSignal: 1, fullSecondary: false });
  assert.equal(primary.metadataRequests, 278400); assert.equal(primary.barRequestsAssumption, 278400);
  assert.equal(primary.roleInstances, 3136); assert.equal(primary.bundles, 6272);
  assert.equal(primary.economicRequestsAssumption, 25088); assert.equal(primary.knownComponentsSubtotal, 581888);
  const all = captureBudget(); assert.equal(all.bundles, 213248); assert.equal(all.economicRequestsAssumption, 852992);
  assert.equal(all.knownComponentsSubtotal, 1409792); assert.equal(all.rawBytesAtAssumedCapExcludingUnknowns, 369568514048);
});
test('unknown universe requests, actual dollar costs and remaining quota never become zero', () => {
  const p = captureBudget(); assert.equal(p.totalRequests, null); assert.equal(p.universeRequests, null);
  assert.equal(p.incrementalCostUsd, null); assert.equal(p.currentRemainingQuota, null); assert.equal(p.currentPriceUsd, null);
  assert.equal(p.completeBudget, false); assert.equal(p.authorizedRequests, 0);
  const bounded = captureBudget({ universeRequests: 10 });
  assert.equal(bounded.componentTotalIncludingUniverse, bounded.knownComponentsSubtotal + 10);
  assert.equal(bounded.totalRequests, null); assert.equal(bounded.completeBudget, false);
});
test('documented metadata rate limits never imply candle/quote capacity or a GO', () => {
  assert.equal(HISTORICAL_LIMITS.dexTokenPairsRequestsPerMinute, 300);
  assert.equal(HISTORICAL_LIMITS.jupiterTokenMetadataKeylessRequestsPerMinute, 30);
  const p = captureBudget(); assert.equal(p.boundaryCapacity.dexMetadataFitsIllustration, true);
  assert.equal(p.boundaryCapacity.jupiterKeylessMetadataFitsIllustration, false);
  assert.equal(p.boundaryCapacity.completedHourOrQuoteCapacityVerified, false);
  assert.equal(captureBudget({ trackedMints: 1000 }).boundaryCapacity.dexMetadataFitsIllustration, false);
  assert.equal(p.sourceGo, false); assert.equal(p.activate, false);
});
test('a small budget illustration does not claim statistical sample sufficiency', () => {
  const s = captureBudget().sampleCapacityIllustration;
  assert.equal(s.upperUniqueMintsWithInitialCohort, 700); assert.equal(s.minimumUniquePrimaryMints, 3136);
  assert.equal(s.canReachPrimaryEvenAtPerfectQualification, false);
  assert.equal(captureBudget({ trackedMints: 1000 }).genuineSampleCount, 0);
});
for (const params of [{ trackedMints: 0 }, { days: -1 }, { signals: 1.5 }, { requestsPerBundle: Infinity },
  { fullSecondary: 'yes' }, { universeRequests: -1 }, { responseByteCap: 0 },
  { trackedMints: 100000, days: 366, hourlyBarRequestsPerMint: 20, responseByteCap: 1048576 }]) {
  test(`capacity rejects invalid/overflow input ${JSON.stringify(params)}`, () => assert.throws(() => captureBudget(params)));
}
test('all committed capacity scenarios reproduce; no artifact is an acquisition approval', () => {
  const expected = JSON.parse(readFileSync('experiments/revival/evaluation/CAPACITY_SCENARIOS.json', 'utf8'));
  assert.deepEqual(expected, { primaryPlanning100: captureBudget({ controlRolesPerSignal: 1, fullSecondary: false }),
    allScenariosPlanning100: captureBudget(), allScenariosPlanning1000: captureBudget({ trackedMints: 1000 }) });
  for (const p of Object.values(expected)) { assert.equal(p.activate, false); assert.equal(p.authorizedRequests, 0); }
});
test('matrix names every declared discovery/bar input and common source field without changing the contract', () => {
  const text = readFileSync('experiments/revival/evaluation/EVIDENCE_MATRIX.md', 'utf8');
  const groups = [
    ['schema','chain','mint','pool','quoteMint','origin','graduated','canonicalPoolVerified','capBasis','capUsd','priorPeakUsd','liquidityUsd','mintedAt','peakAt','peakKnownAt','hourEnd','evaluatedAt','historyFromGenesis','bars','evidence','solSevenDayReturn','solRegimeEvidence'],
    ['mint','pool','quoteMint','start','end','complete','revision','volumeUsd','openUsd','closeUsd','evidence'],
    ['kind','id','payloadHash','observedAt','receivedAt','availableAt','rights.analysis','rights.retention','rights.derivatives','rights.reference'],
    ['side','at','kind','poolType','restrictionsChecked','transferFeeBps','reserveToken','reserveQuote','feeBps','solUsdMicros','conversionCostBps','txFeeLamports','exitFeeReserveLamports','failure','failureConfirmed'],
    ['costComponents.base','costComponents.priority','costComponents.accountCreation','costComponents.other','conversionEvidence.executable','conversionEvidence.direction','conversionEvidence.source','quote.simulationPassed','quote.inputAtoms','quote.outputAtoms','quote.minOutputAtoms','quote.validUntil'],
    ['failureRefundConversion.executable','failureRefundConversion.direction','failureRefundConversion.source','failureRefundConversion.solUsdMicros','failureRefundConversion.feeBps','failureRefundConversion.transactionFeeLamports'],
    ['datasetId','asOf','enrollmentAnchor','snapshots','observations','scenarioObservations','review.protocolDigest','review.registrationWitnessedAt','review.datasetDigest','review.externalReviewDigest','review.rightsAndAuthenticityReviewed','coverage.expectedEvaluations','coverage.pointInTimeUniverseDigest','coverage.includesDeadAndUnindexed'],
  ];
  for (const field of groups.flat()) assert.ok(text.includes(`\x60${field}\x60`), field);
  assert.ok(text.includes(PROTOCOL_DIGEST)); assert.ok(text.includes('FIRST_EVENT_HISTORY_GAP'));
});
test('new research helpers contain no transport, environment, secret or write capability', () => {
  for (const name of ['capture-budget.mjs', 'retained-inventory.mjs']) {
    const s = readFileSync(`experiments/revival/evaluation/${name}`, 'utf8');
    assert.doesNotMatch(s, /\bfetch\s*\(|process\.env|node:(?:http|https|net|tls|child_process)|writeFile|appendFile|\bexec\s*\(/);
  }
  assert.ok(readdirSync('experiments/revival/evaluation').includes('PROSPECTIVE_PACKET.md'));
});
