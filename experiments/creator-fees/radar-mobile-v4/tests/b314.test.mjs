import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {adaptHostedReport,performanceImport} from '../../private-preview/public/scout-v4/performance.mjs';
import {performance as render} from '../../private-preview/public/scout-v4/view.mjs';
import {syntheticReport} from '../../radar-mobile-v3/tests/b314-fixture.mjs';

test('actual pinned B analytics -> C display, SYNTHETIC cohort and grace semantics',()=>{
 const report=syntheticReport(),p=adaptHostedReport(report,{family:'radar-pilot-1',synthetic:true}),s=p.rows[0].signals;
 assert.deepEqual([s.total,s.matured,s.observed,s.missed,s.pending,s.awaitingWithinGrace,s.medianPct],[3,3,1,1,0,1,25]);
 assert.equal(p.rows[0].paired,1);assert.ok(Math.abs(p.rows[0].spread-15)<1e-10);
 assert.equal(p.monitoring.lastScan,report.health.lastSuccessfulScan);
 assert.match(render(p),/DEMO \/ SYNTHETIC/);assert.match(render(p),/1 awaiting within grace/);
 assert.doesNotMatch(render(p),/Last scan: unknown/);assert.match(render(p),/Detailed records unavailable/);
 const other=performanceImport(report,{family:'radar-discovery-2'});
 assert.equal(other.signals,1);assert.equal(other.rows[0].signals.medianPct,null);assert.equal(other.rows[0].signals.pending,1);
 assert.equal(p.mode,'synthetic');assert.equal(other.mode,'imported-hosted-v2-report');
});
test('B import denies contradictory counts, unsupported families, activation and fabricated execution',()=>{
 for(const mutate of [
  r=>r.activate=true,r=>r.performance.versions['future-3']={},
  r=>r.performance.versions['radar-pilot-1'].horizons['5m'].signal.matured--,
  r=>r.performance.versions['radar-pilot-1'].horizons['5m'].matched.matched++,
  r=>r.performance.versions['radar-pilot-1'].horizons['5m'].signal.executionReturns=10,
  r=>r.health.lastSuccessfulScan=r.health.asOf+1]){
  const r=syntheticReport();mutate(r);assert.throws(()=>adaptHostedReport(r,{family:'radar-pilot-1'}));
 }
});
test('B denied and empty reports preserve unknown, not zero or fabricated monitoring',()=>{
 for(const state of ['inactive','unavailable','unauthorized','invalid_request','method_denied','not_found']){
  const p=performanceImport({schema:'scout-radar-observation/2',activate:false,state});assert.equal(p.empty,true);assert.equal(p.signals,undefined);assert.match(render(p),/No results or zero counts inferred/);
 }
 const r=syntheticReport();r.performance.versions={};assert.equal(adaptHostedReport(r).reportState,'no_cohorts');
});
