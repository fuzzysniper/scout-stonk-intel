import test from 'node:test';import assert from 'node:assert/strict';
import {recordCheck,trackingHealth,importedHealth,trackingView} from '../../private-preview/public/scout-forensics/tracking.mjs';
import {createWatch} from '../../private-preview/public/scout-forensics/watch.mjs';
import {demoScan,DEMO_TIME,demoPerformance} from '../../private-preview/public/scout-forensics/fixtures.mjs';
import {adaptWorkerReport} from '../../private-preview/public/scout-forensics/performance.mjs';
const mint=demoScan().matches[0].mint,now=DEMO_TIME;
test('manual success counts genuine known snapshots, not failed, duplicated or stale attempts',()=>{
 const m={mint,fetched:now,marketCap:2000,liquidity:null};let l=recordCheck([],mint,m,now);assert.equal(l.length,1);
 assert.equal(recordCheck(l,mint,m,now).length,1);
 for(const x of [null,{...m,mint:'bad'},{...m,fetched:now-180001},{...m,marketCap:null},{...m,fetched:now+15001}])assert.equal(recordCheck(l,mint,x,now).length,1);
 const h=trackingHealth([],l);assert.equal(h.last,now);assert.equal(h.next,null);assert.equal(h.missed,null);
});
test('V1 report time never becomes scan time or monitoring health',()=>{
 const raw=demoPerformance(),p=adaptWorkerReport(raw),h=importedHealth(raw,p);
 assert.equal(h.asOf,now);assert.equal(h.last,null);assert.equal(h.next,null);assert.equal(h.completed,null);
});
test('V2 imported next schedule rejects invalid or past time',()=>{
 const raw={schema:'scout-radar-observation/2',health:{asOf:now,nextScheduledScan:now-1}};
 assert.throws(()=>importedHealth(raw,{monitoring:{reportedState:'inactive'}}),/Invalid/);
 raw.health.nextScheduledScan=now+60000;assert.equal(importedHealth(raw,{monitoring:{reportedState:'inactive'}}).next,now+60000);
});
test('disappearance retains first/last checkpoints; current state expires independently',()=>{
 const store=createWatch(),r=demoScan().matches[0];
 store.add({...r,addedAt:now},{at:now,pool:r.pair,marketCap:100,liquidity:50,state:'ACCUMULATING',waveAt:now-180001});
 const html=trackingView(store,[],now,true,new Set(),null,null);assert.match(html,/Direction unknown/);assert.match(html,/disappearance is not a sale or failure/);assert.match(html,/Last saved MC/);assert.match(html,/no background collection/);
});
