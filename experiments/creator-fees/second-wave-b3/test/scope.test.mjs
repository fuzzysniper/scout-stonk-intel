import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fixture, NOW } from '../fixtures.mjs';
import { evaluateDecision } from '../decision.mjs';
import { consumerCard } from '../consumer.mjs';
const BASE = '3e84e9dcf859fec39d146a328c5df4501ec8f8cb', ROOT = 'experiments/creator-fees/second-wave-b3/';
const git = (...args) => execFileSync('git', args, { encoding: 'utf8' });
test('isolated dependent B3 scope; #319/#320 and every existing application/source/collector byte protected', () => {
  git('merge-base', '--is-ancestor', BASE, 'HEAD');
  const paths = [...git('diff', '--name-only', BASE).split('\n'), ...git('ls-files', '--others', '--exclude-standard').split('\n')].filter(Boolean);
  for (const p of paths) assert.ok(p.startsWith(ROOT) || ['.github/workflows/second-wave-b3.yml', 'vercel.json', 'experiments/creator-fees/private-preview/vercel.json'].includes(p), p);
  assert.equal(git('diff', '--name-only', BASE, '--', 'app', 'lib', 'scripts', 'data', 'package.json', 'package-lock.json', 'experiments/revival', 'experiments/creator-fees/second-wave', 'experiments/creator-fees/second-wave-v2', 'experiments/creator-fees/wallet-intelligence-b2', 'experiments/creator-fees/private-preview/lib'), '');
});
test('only the new branch deployment suppression flag changes in both roots', () => {
  for (const p of ['vercel.json', 'experiments/creator-fees/private-preview/vercel.json']) {
    const a = JSON.parse(fs.readFileSync(p)), b = JSON.parse(git('show', BASE + ':' + p));
    assert.equal(a.git.deploymentEnabled['research/second-wave-decisions-b3'], false);
    delete a.git.deploymentEnabled['research/second-wave-decisions-b3']; assert.deepEqual(a, b);
  }
});
test('frozen #319 methodology/contract and original B2 arithmetic are byte-identical', () => {
  for (const p of ['second-wave-v2/PROTOCOL.sha256', 'second-wave-v2/RESEARCH.md', 'second-wave-v2/contract.d.ts', 'wallet-intelligence-b2/reconstruct.mjs', 'wallet-intelligence-b2/quality.mjs', 'wallet-intelligence-b2/contract.d.ts']) {
    const name = 'experiments/creator-fees/' + p; assert.equal(fs.readFileSync(name, 'utf8'), git('show', BASE + ':' + name));
  }
});
test('pure decision layer has no source, database, credential, wallet signing or scheduler path', () => {
  for (const n of ['policy', 'adapter', 'buyers', 'retention', 'history', 'decision', 'consumer']) assert.doesNotMatch(fs.readFileSync(ROOT + n + '.mjs', 'utf8'), /\b(fetch|WebSocket|XMLHttpRequest|setInterval|require)\s*\(|node:|https?:\/\/|process\.env|import\(/);
});
test('CI executes exact-head B3 and all three original parent suites with immutable guards intact', () => {
  const s = fs.readFileSync('.github/workflows/second-wave-b3.yml', 'utf8');
  for (const x of [BASE, '10502e3a5168be5f6408235b49024c31933f634d', '0a86d1c6da53c5e01a3eb61fb72fd350dd1f45b2', 'github.event.pull_request.head.sha', 'second-wave-b3/test/*.test.mjs', 'wallet-intelligence-b2/test/*.test.mjs', 'second-wave-v2/test/*.test.mjs', 'second-wave/test/*.test.mjs', 'root-offline.sh', 'local-only.mjs', 'no-database.mjs']) assert.ok(s.includes(x), x);
  assert.doesNotMatch(s, /workflow_dispatch|schedule:|secrets\.|vercel deploy|pg18\.sh/);
});
test('committed C example exactly reproduces the synthetic engine, never a hand-written success', () => {
  assert.equal(fs.readFileSync(ROOT + 'SYNTHETIC-CARD.json', 'utf8'), JSON.stringify(consumerCard(evaluateDecision(fixture(), { now: NOW })), null, 2) + '\n');
});
