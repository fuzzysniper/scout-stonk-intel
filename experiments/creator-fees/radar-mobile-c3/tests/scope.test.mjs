
import test from 'node:test';import assert from 'node:assert/strict';import {execFileSync} from 'node:child_process';import {readFileSync} from 'node:fs';
const base='f689c4d4ebe59e4c1544f0675fc11118474fc582',branch='research/scout-mobile-c3';
test('only new C3 components, local tests/artifacts, focused CI and two false deployment flags',()=>{
 const files=execFileSync('git',['diff','--name-only',base,'HEAD'],{encoding:'utf8'}).trim().split('\n').filter(Boolean);
 for(const p of files)assert.ok(p.startsWith('experiments/creator-fees/private-preview/public/scout-mobile-c3/')||p.startsWith('experiments/creator-fees/radar-mobile-c3/')||['.github/workflows/scout-mobile-c3.yml','vercel.json','experiments/creator-fees/private-preview/vercel.json'].includes(p),p);
 for(const p of ['vercel.json','experiments/creator-fees/private-preview/vercel.json']){
  const before=JSON.parse(execFileSync('git',['show',base+':'+p],{encoding:'utf8'})),after=JSON.parse(readFileSync(p,'utf8'));
  assert.equal(after.git.deploymentEnabled[branch],false);delete after.git.deploymentEnabled[branch];assert.deepEqual(after,before);
 }
});
test('standalone explicitly disables acquisition; shared parent clients remain unchanged',()=>{
 const html=readFileSync('experiments/creator-fees/radar-mobile-c3/review.html','utf8');
 assert.match(html,/connect-src 'none'/);assert.match(html,/globalThis.SCOUT_OFFLINE=true/);
 assert.equal(execFileSync('git',['diff',base,'HEAD','--','experiments/creator-fees/private-preview/public/scout-forensics','experiments/creator-fees/private-preview/api','experiments/creator-fees/private-preview/lib'],{encoding:'utf8'}),'');
});
