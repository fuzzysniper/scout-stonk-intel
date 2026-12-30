import test from 'node:test';
import assert from 'node:assert/strict';
import {projectSupply,woflReference,WOFL_MINT,SUPPLY_VERSION} from '../../private-preview/public/scout-forensics/supply.mjs';
import {supplySection,historicalInspect,compactCard,filterRadar,forensicInspect} from '../../private-preview/public/scout-forensics/presentation.mjs';
import {unknownWave} from '../../private-preview/public/scout-forensics/wave.mjs';
import {demoScan,DEMO_TIME} from '../../private-preview/public/scout-forensics/fixtures.mjs';
import {normalizeScan} from '../../private-preview/public/scout-forensics/model.mjs';
const mint=WOFL_MINT,now=DEMO_TIME;
function packet(){return {version:SUPPLY_VERSION,mode:'public',mint,asOf:now,state:'ACTIVE DISTRIBUTION',summary:'SYNTHETIC TEST WIRE — reported inventory selling',
 stateEvidenceIds:['receipt'],evidence:[{id:'receipt',kind:'transaction',source:'SYNTHETIC TEST WIRE',scope:'Synthetic validator exercise only',observedAt:now,signature:'1'.repeat(64)}],
 claims:[{id:'selling',label:'Observed sales',value:'SYNTHETIC',status:'VERIFIED',scope:'Synthetic validator exercise only',evidenceIds:['receipt']}]};}
test('WOFL supplied values stay historical, separate and without invented receipts/clocks',()=>{
 const s=woflReference();assert.equal(s.asOf,null);assert.equal(s.inventory,null);assert.deepEqual(s.evidence,[]);
 assert.deepEqual(s.claims.slice(0,3).map(x=>x.value),['79.31%','20.78%','4.54%']);
 assert.ok(s.claims.every(x=>x.status==='SUPPLIED HISTORICAL'&&!x.evidenceIds.length));
 const html=historicalInspect(s);assert.match(html,/Historical illustration/);assert.match(html,/not independently reproduced/);assert.match(html,/percentages have unestablished overlap/);assert.doesNotMatch(html,/<meter|<progress|\/tx\//);
});
test('unknown never means zero, sale or malicious control',()=>{
 const s=projectSupply(null,mint,now);assert.equal(s.status,'UNKNOWN');const html=supplySection(s);
 assert.match(html,/Supply partition unavailable/);assert.match(html,/ordinary transfer is not a sale/);assert.doesNotMatch(html,/0%|fraud|smart money/i);
});
test('positive receipt-linked display control and provider-only downgrade',()=>{
 const p=packet();let s=projectSupply(p,mint,now);assert.equal(s.state,'ACTIVE DISTRIBUTION');assert.equal(s.claims[0].status,'VERIFIED');
 p.evidence[0].kind='provider';s=projectSupply(p,mint,now);assert.equal(s.claims[0].status,'REPORTED');
});
test('expired evidence clears current state while retaining historical claim scope',()=>{
 const s=projectSupply(packet(),mint,now+180001);assert.equal(s.state,'SUPPLY UNKNOWN');assert.equal(s.status,'STALE');assert.equal(s.claims[0].status,'STALE');
 assert.match(supplySection(s),/Unknown now/);assert.doesNotMatch(supplySection(s),/class="supply-state adverse"/);
});
test('mismatch, synthetic mixing, conflicting IDs, future time and unsupported versions fail closed',()=>{
 for(const mutate of [p=>p.mint='bad',p=>p.mode='synthetic',p=>p.evidence.push({...p.evidence[0]}),p=>p.asOf=now+20000,p=>p.version='wave-score/1',p=>p.evidence[0].synthetic=true,p=>p.evidence[0].observedAt=now+1]){
  const p=packet();mutate(p);assert.equal(projectSupply(p,mint,now).state,'SUPPLY UNKNOWN');
 }
});
test('missing receipts cannot support current state or claim',()=>{
 const p=packet();p.evidence=[];const s=projectSupply(p,mint,now);assert.equal(s.state,'SUPPLY UNKNOWN');assert.equal(s.claims[0].value,null);
});
test('arbitrary URLs and HTML are not rendered as evidence',()=>{
 const p=packet();p.claims[0].label='<img src=x onerror=alert(1)>';p.evidence[0].url='https://evil.invalid';const html=supplySection(projectSupply(p,mint,now));assert.match(html,/&lt;img/);assert.doesNotMatch(html,/href="https:\/\/evil|<img/);
});
test('Radar filters use supported state only, unknown remains in All',()=>{
 const r=normalizeScan(demoScan()).rows,w=Object.fromEntries(r.map(x=>[x.mint,unknownWave(x.mint)]));
 assert.equal(filterRadar(r,w,'All').length,2);for(const name of ['Second Wave','Accumulating','Distribution'])assert.equal(filterRadar(r,w,name).length,0);
 w[r[0].mint].state='ACCUMULATING';assert.deepEqual(filterRadar(r,w,'Accumulating'),[r[0]]);
});
test('compact card retains evidence and does not invent wave cause from discovery',()=>{
 const r=normalizeScan(demoScan()).rows[0],html=compactCard(r,unknownWave(r.mint),now,false,true);
 assert.match(html,/DIRECTION UNKNOWN/);assert.match(html,/rolling 5m volume/);assert.match(html,/Evidence &amp; exact CA/);assert.match(html,/5m volume/);
});

test('receipt identifiers are canonical, exact and cannot collide after display cleaning',()=>{
 for(const id of ['a'.repeat(80)+'1','a\u200b','<receipt>','']){
  const p=packet();p.evidence[0].id=id;p.stateEvidenceIds=[id];p.claims[0].evidenceIds=[id];assert.equal(projectSupply(p,mint,now).state,'SUPPLY UNKNOWN');
 }
 const p=packet();p.evidence=[{...p.evidence[0],id:'a'.repeat(80)+'1'},{...p.evidence[0],id:'a'.repeat(80)+'2'}];
 p.stateEvidenceIds=['a'.repeat(80)];p.claims[0].evidenceIds=['a'.repeat(80)];assert.equal(projectSupply(p,mint,now).state,'SUPPLY UNKNOWN');
});
test('explicit synthetic source type cannot cross into public supply',()=>{
 const p=packet();p.evidence[0].sourceType='synthetic';assert.equal(projectSupply(p,mint,now).state,'SUPPLY UNKNOWN');
});

test('Inspect headline keeps stale market warning outside collapsed details',()=>{
 const r=normalizeScan(demoScan()).rows[0];
 const html=forensicInspect(r,{now:now+180001,synthetic:true,market:null},unknownWave(r.mint),null);
 assert.match(html,/class="market-clock muted">Stale · last market observation/);
 assert.ok(html.indexOf('Stale · last market observation')<html.indexOf('Supply remaining'));
});
