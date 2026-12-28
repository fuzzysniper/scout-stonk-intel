import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';

const base = '1d32ba95343698af739b9893310e481f1888cbf0';
test('isolated research scope; production baseline and previous controls unchanged', () => {
  const paths = execFileSync('git', ['diff', '--name-only', base], { encoding: 'utf8' }).trim().split('\n').filter(Boolean);
  assert.ok(paths.every(p => p.startsWith('experiments/revival/evaluation/') || p.startsWith('tests/revival-evaluation/') ||
    ['vercel.json', '.github/workflows/revival-evaluation.yml'].includes(p)), paths.join('\n'));
  const before = JSON.parse(execFileSync('git', ['show', `${base}:vercel.json`], { encoding: 'utf8' }));
  const after = JSON.parse(readFileSync('vercel.json', 'utf8'));
  assert.equal(after.git.deploymentEnabled['research/revival-b-v0-offline'], false);
  delete after.git.deploymentEnabled['research/revival-b-v0-offline']; assert.deepEqual(after, before);
});
test('engine imports no acquisition, credential, SQL, deployment or app path', () => {
  for (const p of readdirSync('experiments/revival/evaluation').filter(f => f.endsWith('.mjs'))) {
    const source = readFileSync(`experiments/revival/evaluation/${p}`, 'utf8');
    assert.doesNotMatch(source, /\bfetch\s*\(|process\.env|https?:\/\/|node:(?:http|https|net|tls|child_process)|\bimport\s.*(?:\bpg\b|app\/|lib\/)/);
    assert.doesNotMatch(source, /writeFile|appendFile|unlink|\beval\s*\(|new Function/);
  }
});
