
import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
const base='b67c1326de305d188109bfa4315f4eb99a8b7268',branch='research/scout-radar-mobile-v3';
const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim();
test('only isolated frontend, tests, explicit workflow and suppression changed',()=>{
 const changed=git('diff','--name-only',base,'HEAD').split('\n').filter(Boolean);
 assert.ok(changed.length);
 assert.ok(changed.every(p=>p.startsWith('experiments/creator-fees/private-preview/public/scout-v3/')||
 p.startsWith('experiments/creator-fees/radar-mobile-v3/')||
 ['vercel.json','experiments/creator-fees/private-preview/vercel.json','.github/workflows/scout-mobile-v3.yml'].includes(p)));
 for(const path of ['vercel.json','experiments/creator-fees/private-preview/vercel.json']){
  const old=JSON.parse(git('show',base+':'+path)),current=JSON.parse(readFileSync(path,'utf8'));
  assert.equal(current.git.deploymentEnabled[branch],false);delete current.git.deploymentEnabled[branch];
  if(!old.git?.deploymentEnabled&&Object.keys(current.git.deploymentEnabled).length===0)delete current.git.deploymentEnabled;
  if(!old.git&&Object.keys(current.git).length===0)delete current.git;
  assert.deepEqual(current,old);
 }
});
