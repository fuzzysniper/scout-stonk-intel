import {tmpdir} from 'node:os';
import {mkdtempSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import test from 'node:test';
import assert from 'node:assert/strict';
import {open,ingest,importPilot,observe,follow,report} from './journal.mjs';

const t=1798560000000,m=60000,day=1440*m;
const signal={mint:'4fLuSiBTiMsJRmYqnY5sGuVsaDR7UwRt3cZTur4npump',pair:'5Fw2fqJth1togMq25GtNSGXoaQtDEB7ARVduFomaw2H4',
 observedAt:t,version:'radar-pilot-1',priceUsd:10,marketCap:250000,liquidity:10000,pace:2,traders:10,misses:[]};
const control={...signal,mint:'CN7oLbk8j6ANdbZ2yoTC9w2BPU74r11jhkZimka6DtUQ',pair:'EDsEW9et3poJMx3dUPBquLdbvM5SniB1JPst7CaYXJUB',
 misses:['No net buying'],marketCap:300000};
const scan=(time=t)=>{const rows=[signal,control].map(r=>({...r,observedAt:time}));return {version:signal.version,asOf:time,rows,passed:1,checked:2,matches:[rows[0]]}};
const q=(e,dt,p)=>({mint:e.mint,pair:e.pair,observedAt:t+dt,priceUsd:p});
test('disk reopen, conflicting replay, immutable captures and 24h dedup',()=>{
 const dir=mkdtempSync(join(tmpdir(),'radar-'));const path=join(dir,'pilot.sqlite');
 let db=open(path);
 try{
  assert.equal(ingest(db,scan(),t).signals,1);
  db.close();db=open(path);
  assert.equal(ingest(db,scan(),t).duplicate,true);
  assert.throws(()=>ingest(db,{...scan(),extra:true},t));
  assert.throws(()=>db.exec('DELETE FROM entries'));
  assert.equal(ingest(db,scan(t+day-1),t+day).suppressed,1);
  assert.equal(ingest(db,scan(t+day),t+day).signals,1);
  assert.equal(report(db,t+day).signals,2);
 }finally{db.close();rmSync(dir,{recursive:true})}
});
test('first exact quote, 3m inclusive window, no future leakage and missed forever',()=>{
 const db=open(':memory:');
 ingest(db,scan(),t);
 observe(db,[q({...signal,pair:control.pair},5*m,10),q(signal,5*m-1,99),q(signal,5*m+1,15)],t+5*m);
 assert.equal(report(db,t+5*m).score['5m'].signals.observed,0);
 observe(db,[q(signal,6*m,20),q(signal,5*m+1,12),q(control,8*m,9)],t+8*m);
 observe(db,[q(signal,5*m,5)],t+19*m);
 observe(db,[q(signal,15*m,1),q(signal,30*m,6)],t+30*m);
 const r=report(db,t+30*m,true);
 assert.equal(r.score['5m'].medianSpreadPoints,30);
 assert.equal(r.score['15m'].signals.missed,1);
 assert.equal(r.score['30m'].paired,0);
 assert.equal(r.records[0].sampled.peakToTroughPct,-50);
 assert.equal(r.records[0].sampled.firstPlus20,'5m');
 assert.equal(r.records[0].sampled.firstMinus20,'30m');
 assert.equal(r.score['48h'].signals.pending,1);
 db.close();
});
test('provider failure and disappeared controls never become 0% returns',async()=>{
 const db=open(':memory:');ingest(db,scan(),t);
 const fail=await follow(db,async()=>{throw Error()},()=>t+5*m);
 assert.equal(fail.failedBatches,1);
 const done=await follow(db,async keys=>{
  assert.deepEqual(keys,[signal.pair,control.pair]);
  return {asOf:t+6*m,quotes:[q(signal,6*m,11)]};
 },()=>t+6*m);
 assert.equal(done.observed,1);
 observe(db,[],t+day*3);
 const r=report(db,t+day*3);
 assert.equal(r.score['5m'].controls.missed,1);
 assert.equal(r.score['5m'].controls.medianPct,null);
 assert.equal(r.score['5m'].medianSpreadPoints,null);
 db.close();
});
test('phone archive never changes scored cohort, and empty control pool has no invented match',()=>{
 const db=open(':memory:');
 const file={version:signal.version,exportedAt:t,log:[signal]};
 assert.equal(importPilot(db,file,t).archived,1);assert.equal(importPilot(db,file,t).archived,0);
 const s=scan();s.rows.pop();s.checked=1;
 ingest(db,s,t);
 const r=report(db,t);assert.equal(r.unmatched,1);assert.equal(r.signals,1);
 assert.equal(r.pilotFilesExcluded,1);
 db.close();
});
