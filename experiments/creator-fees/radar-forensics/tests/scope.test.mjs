import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {execFileSync} from 'node:child_process';
const base='c9306170f21fdfcce930ed511bb63aea143962b6',branch='research/scout-radar-forensics-c',prefix='experiments/creator-fees/private-preview/public/';
const git=(...a)=>execFileSync('git',a,{encoding:'utf8'}).trim();
test('additive frontend only; all old code, A/B, source, auth and deployment guards unchanged',()=>{
 const paths=git('diff','--name-only',base,'HEAD').split('\n').filter(Boolean);
 assert.ok(paths.every(p=>p.startsWith(prefix+'scout-forensics/')||p.startsWith('experiments/creator-fees/radar-forensics/')||['.github/workflows/scout-forensics.yml','vercel.json','experiments/creator-fees/private-preview/vercel.json'].includes(p)),paths.join('\n'));
 for(const p of ['vercel.json','experiments/creator-fees/private-preview/vercel.json']){
  const old=JSON.parse(git('show',base+':'+p)),current=JSON.parse(readFileSync(p,'utf8'));
  assert.equal(current.git.deploymentEnabled[branch],false);delete current.git.deploymentEnabled[branch];assert.deepEqual(current,old);
 }
});
test('existing consumer contract, privacy, fee/wallet adapters and bounded transport copied exactly',()=>{
 for(const p of ['model.mjs','wallet.mjs','fees.mjs','performance.mjs','client.mjs','local.mjs','watch.mjs','wave.mjs','wave-view.mjs','view.mjs','fixtures.mjs','wave-fixtures.mjs','relationships.mjs'])
 assert.equal(readFileSync(prefix+'scout-forensics/'+p,'utf8'),readFileSync(prefix+'scout-v4/'+p,'utf8'),p);
});
