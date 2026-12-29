import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
const base='32ecc9a775326cea5376e8b3a378cad418ab32e4',branch='research/scout-radar-v4-mobile';
const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim();
test('V3, A/B modules, existing APIs and guards remain byte-identical; deployment suppressed',()=>{
 const changed=git('diff','--name-only',base,'HEAD').split('\n').filter(Boolean);
 const exact=['experiments/creator-fees/private-preview/api/wave.js','vercel.json','experiments/creator-fees/private-preview/vercel.json','.github/workflows/scout-mobile-v4.yml'];
 assert.ok(changed.length);assert.ok(changed.every(p=>p.startsWith('experiments/creator-fees/private-preview/public/scout-v4/')||p.startsWith('experiments/creator-fees/radar-mobile-v4/')||exact.includes(p)),changed.join('\n'));
 for(const path of ['vercel.json','experiments/creator-fees/private-preview/vercel.json']){
  const old=JSON.parse(git('show',base+':'+path)),now=JSON.parse(readFileSync(path,'utf8'));
  assert.equal(now.git.deploymentEnabled[branch],false);delete now.git.deploymentEnabled[branch];if(path.includes('private-preview')){assert.deepEqual(now.functions['api/wave.js'],{maxDuration:30});delete now.functions['api/wave.js'];}assert.deepEqual(now,old);
 }
});
