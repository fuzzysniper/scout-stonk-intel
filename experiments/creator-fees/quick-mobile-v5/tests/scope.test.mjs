
import test from 'node:test';import assert from 'node:assert/strict';import {execFileSync} from 'node:child_process';import {readFileSync} from 'node:fs';
const base='b7bb5b0f41024c80e2fe3a7a67577e945fdd0fba',branch='research/scout-v5-quick-mobile';
test('private UI only: unchanged runtime, A/B producers, collector and protection',()=>{
 const paths=execFileSync('git',['diff','--name-only',base,'HEAD'],{encoding:'utf8'}).trim().split('\n').filter(Boolean);
 for(const p of paths)assert.ok(p.startsWith('experiments/creator-fees/private-preview/public/scout-mobile-c3/')||p.startsWith('experiments/creator-fees/quick-mobile-v5/')||['experiments/creator-fees/radar-mobile-c3/build.mjs','experiments/creator-fees/radar-mobile-c3/review.html','.github/workflows/scout-quick-v5.yml','vercel.json','experiments/creator-fees/private-preview/vercel.json'].includes(p),p);
 for(const p of ['vercel.json','experiments/creator-fees/private-preview/vercel.json']){const before=JSON.parse(execFileSync('git',['show',base+':'+p],{encoding:'utf8'})),after=JSON.parse(readFileSync(p,'utf8'));assert.equal(after.git.deploymentEnabled[branch],false);delete after.git.deploymentEnabled[branch];assert.deepEqual(after,before);}
});
test('offline review forbids source requests, original bounded client unchanged',()=>{
 const html=readFileSync('experiments/creator-fees/radar-mobile-c3/review.html','utf8');
 assert.match(html,/connect-src 'none'/);assert.match(html,/globalThis.SCOUT_OFFLINE=true/);
 assert.equal(execFileSync('git',['diff',base,'HEAD','--','experiments/creator-fees/private-preview/api','experiments/creator-fees/private-preview/lib','experiments/creator-fees/private-preview/public/scout-forensics','radar-ops'],{encoding:'utf8'}),'');
});
