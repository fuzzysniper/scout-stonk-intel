import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { PROTOCOL_HASH } from '../research.mjs';
const base = '0a86d1c6da53c5e01a3eb61fb72fd350dd1f45b2', git = (...a) => execFileSync('git', a, { encoding: 'utf8' });
const allowed = p => p === 'vercel.json' || p === 'experiments/creator-fees/private-preview/vercel.json' || p === '.github/workflows/second-wave-intelligence-b.yml' || /^experiments\/creator-fees\/private-preview\/lib\/wave-intelligence(?:-input|-policy)?\.mjs$/.test(p) || p.startsWith('experiments/creator-fees/second-wave-v2/');
test('isolated scope, frozen prior analytics/source/security/research files unchanged', () => { git('merge-base', '--is-ancestor', base, 'HEAD'); const files = [...git('diff', '--name-only', base).split('\n'), ...git('ls-files', '--others', '--exclude-standard').split('\n')].filter(Boolean); for (const p of files)
    assert.ok(allowed(p), p); assert.equal(git('diff', '--name-only', base, '--', 'experiments/creator-fees/second-wave', 'experiments/creator-fees/radar-worker', 'experiments/revival', 'app', 'lib', 'data', 'scripts'), ''); });
test('branch suppression adds only this branch in both roots', () => { for (const p of ['vercel.json', 'experiments/creator-fees/private-preview/vercel.json']) {
    const old = JSON.parse(git('show', base + ':' + p)), next = JSON.parse(fs.readFileSync(p, 'utf8'));
    assert.equal(next.git.deploymentEnabled['research/second-wave-b-v2'], false);
    delete next.git.deploymentEnabled['research/second-wave-b-v2'];
    assert.deepEqual(next, old);
} });
test('new protocol digest fixed before genuine forward outcomes; old digest unchanged', () => { assert.equal(fs.readFileSync(new URL('../PROTOCOL.sha256', import.meta.url), 'utf8').trim(), PROTOCOL_HASH); assert.equal(fs.readFileSync('experiments/creator-fees/second-wave/PROTOCOL.sha256', 'utf8'), git('show', base + ':experiments/creator-fees/second-wave/PROTOCOL.sha256')); });
test('new analytic modules cannot acquire, schedule, access database or change gates', () => { for (const name of ['wave-intelligence.mjs', 'wave-intelligence-input.mjs', 'wave-intelligence-policy.mjs']) {
    const s = fs.readFileSync('experiments/creator-fees/private-preview/lib/' + name, 'utf8');
    assert.doesNotMatch(s, /\b(fetch|WebSocket|XMLHttpRequest|setInterval|require)\s*\(|node:|https?:\/\/|process\.env|import\(/);
} });
test('CI runs original byte-frozen tests, new tests and root checks at exact head with source/SQL blockers', () => { const s = fs.readFileSync('.github/workflows/second-wave-intelligence-b.yml', 'utf8'); assert.match(s, /github.event.pull_request.head.sha/); assert.match(s, /persist-credentials: false/); assert.match(s, /git worktree add --detach/); assert.match(s, RegExp(base)); assert.match(s, /second-wave\/test\/\*\.test.mjs/); assert.match(s, /second-wave-v2\/test\/\*\.test.mjs/); assert.match(s, /local-only.mjs/); assert.match(s, /no-database.mjs/); assert.doesNotMatch(s, /workflow_dispatch|schedule:|secrets\.|vercel deploy|pg18\.sh/); });
