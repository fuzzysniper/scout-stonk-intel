// Synthetic failed/unknown launch admissions; no captured private history.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {tracking,performance} from '../../lib/scout-genesis/report.mjs';
import {HORIZONS} from '../../lib/scout-genesis/protocol.mjs';
import {input,codec,owner,T} from '../scout-genesis/fixtures.mjs';
test('failed first capture and purged launch remain denominators, without fabricated zero-return sensitivity',()=>{
 const at=new Date(T).toISOString(),row=(primary,purged)=>{
  const i=input();return {id:i.id,owner,accepted_at:at,primary_sample:primary,purged,
   payloads:purged?[]:[{kind:'input',sealed:i.sealed}],episodes:[{episode:0,at,baseline_kind:'e0/initial'}],
   jobs:['initial',...Object.keys(HORIZONS)].map(k=>({kind:'e0/'+k,state:k==='initial'?'failed':'missing',due:at,deadline:at,reason:k==='initial'?'invalid_evidence':'window_elapsed'}))};
 };
 const view=tracking({status:'available',at,rows:[row(true,false),row(true,true),row(false,false)],total:3},owner,codec),report=performance(view);
 assert.equal(report.primaryChecks,2);assert.equal(report.repeatedChecksExcluded,1);assert.equal(report.genuinePrimaryCount,0);assert.equal(view.unverifiedOrMissing,3);
 for(const points of Object.values(report.byHorizon))for(const p of points){
  assert.equal(p.denominator,2);assert.equal(p.unavailable,2);assert.equal(p.entryUnavailable,2);assert.equal(p.observedExitFailures,0);
  assert.equal(p.executable,0);assert.equal(p.meanNetReturn,null);assert.equal(p.medianNetReturn,null);assert.equal(p.fullLossMissingScenarioMean,null);
 }
 assert.equal(report.graduation.probability,null);assert.equal(report.sourceGo,false);
});
