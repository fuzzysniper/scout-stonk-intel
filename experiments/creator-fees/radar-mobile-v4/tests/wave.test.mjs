import test from 'node:test';
import assert from 'node:assert/strict';
import {projectWave,validateSnapshot,WAVE_STATES,rankWaves,finding,uniqueCandidates} from '../../private-preview/public/scout-v4/wave.mjs';
import {demoWave} from '../../private-preview/public/scout-v4/wave-fixtures.mjs';
import {demoScan,DEMO_TIME} from '../../private-preview/public/scout-v4/fixtures.mjs';
import {waveBrief,waveCard} from '../../private-preview/public/scout-v4/wave-view.mjs';
import {createWatch,watchChange,WATCH_KEY} from '../../private-preview/public/scout-v4/watch.mjs';
import {candidate} from '../../private-preview/public/scout-v4/model.mjs';
const mint=demoScan().matches[0].mint,other=demoScan().matches[1].mint;
const project=(p,now=DEMO_TIME)=>projectWave(p,mint,now,{synthetic:true});
test('SYNTHETIC seven states require linked evidence and valid source clocks',()=>{
 for(const state of WAVE_STATES){const p=demoWave(mint,state),w=project(p);assert.equal(w.state,state);assert.equal(w.evidence.length,1);assert.equal(finding(w,'repeatAccumulators').value,6);}
});
test('missing proof, conflicting IDs, wrong mint and quote never establish a wave',()=>{
 for(const alter of [p=>p.mint=other,p=>p.snapshot.mint=other,p=>p.snapshot.quoteMint='wrong',p=>p.evaluation.stateEvidenceIds=[],p=>p.snapshot.evidence.push(p.snapshot.evidence[0]),p=>p.snapshot.asOf=DEMO_TIME+16000]){
  const p=demoWave(mint);alter(p);assert.equal(project(p).state,'INSUFFICIENT EVIDENCE');
 }
});
test('stale source or supporting receipt clears current state and numerical conclusions',()=>{
 for(const alter of [p=>p.snapshot.evidence[0].observedAt-=180001,p=>{p.snapshot.asOf-=180001;p.evaluation.asOf=p.snapshot.asOf;}]){
  const p=demoWave(mint);alter(p);const w=project(p);assert.equal(w.state,'INSUFFICIENT EVIDENCE');assert.equal(w.status,'STALE');assert.equal(finding(w,'repeatAccumulators'),null);
 }
});
test('synthetic packets never become public results; unbacked public claims remain unknown',()=>{
 const p=demoWave(mint);assert.equal(projectWave(p,mint,DEMO_TIME).state,'INSUFFICIENT EVIDENCE');
 p.mode='public';assert.equal(projectWave(p,mint,DEMO_TIME).state,'INSUFFICIENT EVIDENCE');
});
test('provider-only findings are reported, never upgraded to observed independently',()=>{
 const p=demoWave(mint);p.evaluation.findings[0].status='OBSERVED';
 assert.equal(project(p).findings[0].status,'REPORTED');assert.equal(project(p).status,'REPORTED');
});
test('invalid numeric dimensions and unresolved references are withheld',()=>{
 const p=demoWave(mint);p.evaluation.findings[0].value=-150;p.evaluation.findings[1].value=.5;p.evaluation.findings[2].evidenceIds=['absent'];
 const w=project(p);assert.equal(finding(w,'drawdown'),null);assert.equal(finding(w,'repeatAccumulators'),null);assert.equal(finding(w,'sellPressureChange'),null);
});
test('safe formatting, provenance, limitations and no invented transaction links',()=>{
 const p=demoWave(mint);p.evaluation.summary='<img onerror=alert(1)>';const w=project(p);
 const html=waveBrief(w,DEMO_TIME,true);assert.ok(html.includes('&lt;img'));assert.ok(!html.includes('<img onerror'));assert.match(html,/Creator sales/);assert.match(html,/SYNTHETIC reference/);assert.doesNotMatch(html,/explorer.solana.com\/tx/);
});
test('rank is state ordering only; stale observations lose current-state priority',()=>{
 const rows=demoScan().matches.map(r=>candidate(r,r.version,DEMO_TIME));
 const a=project(demoWave(mint)),b={...a,mint:other,state:'ACCUMULATING'};
 assert.equal(rankWaves(rows,{[mint]:a,[other]:b},DEMO_TIME)[0].mint,mint);
 a.asOf-=180001;assert.equal(rankWaves(rows,{[mint]:a,[other]:b},DEMO_TIME)[0].mint,other);
 const html=waveCard(rows[0],a,DEMO_TIME,false,true);assert.match(html,/STALE/);assert.doesNotMatch(html,/>6<\/dd>/);
});
test('oversized source structures are rejected',()=>{const p=demoWave(mint);p.snapshot.trades=Array(1001).fill({});assert.throws(()=>validateSnapshot(p.snapshot,mint,DEMO_TIME));});
function storage(){const values=new Map([['original-phone-log','keep']]);return {values,getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,v),removeItem:k=>values.delete(k)};}
const obs=(at,state='RESET',cap=10000,pool=other)=>({at,pool,state,marketCap:cap,liquidity:2000,waveAt:at});
test('manual watch persists first and last checkpoints, not wallet or credential records',()=>{
 const s=storage(),w=createWatch(s);w.add({mint,name:'Below discovery minimum',symbol:'MANUAL',addedAt:DEMO_TIME},obs(DEMO_TIME));
 w.observe(mint,{...obs(DEMO_TIME+60000,'ACCUMULATING',12000),credential:'never',wallets:[{private:'never'}]});
 const restored=createWatch(s).state().rows[0];assert.equal(restored.first.marketCap,10000);assert.equal(restored.last.marketCap,12000);
 assert.ok(Math.abs(watchChange(restored).cap-20)<1e-10);assert.equal(restored.transitions[0].to,'ACCUMULATING');
 assert.doesNotMatch(s.getItem(WATCH_KEY),/credential|wallets|never/);assert.equal(s.getItem('original-phone-log'),'keep');
});
test('no comparison for unknown baseline, same timestamp, or changed pool',()=>{
 const w=createWatch();w.add({mint,name:'Manual',symbol:'X',addedAt:DEMO_TIME});
 assert.equal(watchChange(w.state().rows[0]).cap,null);
 w.observe(mint,obs(DEMO_TIME));assert.equal(w.observe(mint,obs(DEMO_TIME,'DISTRIBUTING',0)),false);
 w.observe(mint,obs(DEMO_TIME+1,'RESET',12000,mint));assert.equal(watchChange(w.state().rows[0]).cap,null);
});
test('missing wave observation does not invent an observed state transition',()=>{
 const w=createWatch();w.add({mint,name:'Manual',symbol:'X',addedAt:DEMO_TIME},obs(DEMO_TIME));
 w.observe(mint,{...obs(DEMO_TIME+1,'INSUFFICIENT EVIDENCE'),waveAt:null});
 assert.equal(w.state().rows[0].transitions.length,0);
});
test('storage failure, corruption, bounded lists and safe clearing',()=>{
 const s=storage();s.setItem(WATCH_KEY,'{"version":1,"rows":[{}]}');assert.equal(createWatch(s).state().persistent,false);
 const w=createWatch({...s,setItem(){throw Error('Denied');}});w.add({mint,name:'N',symbol:'S',addedAt:DEMO_TIME});assert.equal(w.state().persistent,false);
 const v=createWatch(s);v.clear();assert.equal(s.getItem(WATCH_KEY),null);assert.equal(s.getItem('original-phone-log'),'keep');
});

test('same mint is shown once across loaded families without pooling source cohorts',()=>{
 const rows=[{mint,observedAt:1,family:'radar-pilot-1'},{mint,observedAt:2,family:'radar-discovery-2'},{mint:other,observedAt:1}];
 assert.equal(uniqueCandidates(rows).length,2);assert.equal(uniqueCandidates(rows)[0].family,'radar-discovery-2');assert.equal(rows.length,3);
});
