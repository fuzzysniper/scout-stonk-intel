import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
const BASE = '10502e3a5168be5f6408235b49024c31933f634d';
const root = 'experiments/creator-fees/wallet-intelligence-b2/';
const git = (...args) => execFileSync('git', args, { encoding: 'utf8' });
test('dependent B2 scope only; protected #319 and every existing source/security/collector file unchanged', () => {
    git('merge-base', '--is-ancestor', BASE, 'HEAD');
    const files = [...git('diff', '--name-only', BASE).split('\n'), ...git('ls-files', '--others', '--exclude-standard').split('\n')].filter(Boolean);
    for (const p of files)
        assert.ok(p.startsWith(root) || ['vercel.json', 'experiments/creator-fees/private-preview/vercel.json', '.github/workflows/wallet-intelligence-b2.yml'].includes(p), p);
    assert.equal(git('diff', '--name-only', BASE, '--', 'app', 'lib', 'scripts', 'data', 'experiments/revival', 'experiments/creator-fees/radar-worker', 'experiments/creator-fees/second-wave', 'experiments/creator-fees/second-wave-v2', 'experiments/creator-fees/private-preview/lib', 'experiments/creator-fees/private-preview/api', 'package.json', 'package-lock.json'), '');
});
test('both deployment roots add only this new branch false flag', () => {
    for (const p of ['vercel.json', 'experiments/creator-fees/private-preview/vercel.json']) {
        const before = JSON.parse(git('show', BASE + ':' + p)), after = JSON.parse(fs.readFileSync(p, 'utf8'));
        assert.equal(after.git.deploymentEnabled['research/wallet-intelligence-b2'], false);
        delete after.git.deploymentEnabled['research/wallet-intelligence-b2'];
        assert.deepEqual(after, before);
    }
});
test('frozen parent methodology and protocol remain byte-identical', () => {
    for (const path of ['second-wave/PROTOCOL.sha256', 'second-wave-v2/PROTOCOL.sha256', 'second-wave-v2/RESEARCH.md', 'second-wave-v2/contract.d.ts']) {
        const full = 'experiments/creator-fees/' + path;
        assert.equal(fs.readFileSync(full, 'utf8'), git('show', BASE + ':' + full));
    }
});
test('pure analytics have no source, SQL, credentials, scheduling, signing or activation path', () => {
    for (const n of ['policy', 'math', 'input', 'reconstruct', 'quality', 'convergence', 'market-layers', 'context']) {
        assert.doesNotMatch(fs.readFileSync(root + n + '.mjs', 'utf8'), /\b(fetch|WebSocket|XMLHttpRequest|setInterval|require)\s*\(|node:|https?:\/\/|process\.env|import\(/);
    }
});
test('exact-head CI actually runs both immutable parent suites and B2 with source/SQL blockers', () => {
    const s = fs.readFileSync('.github/workflows/wallet-intelligence-b2.yml', 'utf8');
    for (const text of [BASE, '0a86d1c6da53c5e01a3eb61fb72fd350dd1f45b2', 'github.event.pull_request.head.sha', 'persist-credentials: false', 'second-wave-v2/test/*.test.mjs', 'second-wave/test/*.test.mjs', 'wallet-intelligence-b2/test/*.test.mjs', 'root-offline.sh', 'local-only.mjs', 'no-database.mjs'])
        assert.ok(s.includes(text), text);
    assert.doesNotMatch(s, /workflow_dispatch|schedule:|secrets\.|vercel deploy|pg18\.sh/);
});
