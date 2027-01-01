import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {createHash} from 'node:crypto';
import {createTrackingPorts,receipt329} from '../../private-preview/public/scout-mobile-c3/tracking-transport.mjs';
import {readPrivateReport,readPrivatePerformance,readHealth,workerActive,healthText} from '../../private-preview/public/scout-mobile-c3/tracking-report.mjs';
import {createPrivateChecks,trackingLabel} from '../../private-preview/public/scout-mobile-c3/private-checks.mjs';
import {createPrivateSession} from '../../private-preview/public/scout-mobile-c3/private-session.mjs';
import {genesisDecision,privateItem} from '../../private-preview/public/scout-mobile-c3/genesis-adapter.mjs';
import {demoCheck,QUICK_DEMO_TIME as T,DEMO_MINT as M} from '../../private-preview/public/scout-mobile-c3/quick-fixtures.mjs';
import {performance} from '../../private-preview/public/scout-mobile-c3/tracking-metrics.mjs';
import {privateCards} from '../../private-preview/public/scout-mobile-c3/private-view.mjs';
const U='00000000-0000-4000-8000-000000000001',V='00000000-0000-4000-8000-000000000002';
const ack=(extra={})=>({version:'scout-private-check/1',status:'accepted',requestId:U,mint:M,observationId:V,acceptedAt:T,primary:true,duplicate:false,background:'queued',sourceGo:false,...extra});
test('exact B transport bytes and original performance slice are pinned',()=>{
 const root=new URL('../../private-preview/public/scout-mobile-c3/',import.meta.url);
 const hash=name=>{const b=readFileSync(new URL(name,root));return createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');};
 assert.equal(hash('tracking-client.mjs'),'c7c8aa85b388a5a37434b14c098eeb9de83bf5f3');
 if(process.env.SCOUT_B_CONTRACT){const src=readFileSync(process.env.SCOUT_B_CONTRACT+'/lib/scout-tracking/performance.mjs','utf8');assert.equal(readFileSync(new URL('tracking-metrics.mjs',root),'utf8'),"import {HORIZONS} from './new-pairs-contract.mjs';\n"+(src.slice(src.indexOf('const finite'),src.indexOf('export function decodeView'))+src.slice(src.indexOf('export function performance'),src.indexOf('export function health'))).replace("const positive=x=>finite(x)&&x>0;\n",''));}
});
test('actual #329 transport sends only exact request/intent and preserves server clock, repeats and blocked receipts',async()=>{
 const calls=[];const ports=createTrackingPorts({enabled:true,fetcher:async(path,o)=>{calls.push({path,o});return Response.json(ack(),{status:202});}});
 const c=createPrivateChecks({port:ports.privatePort,clock:()=>T+300000,id:()=>U});const id=c.begin(M);await c.settled(id);
 assert.equal(c.get(id).status,'confirmed');assert.equal(c.get(id).ack.savedAt,T);assert.equal(trackingLabel(c.get(id)),'Saved ✓ · collection unconfirmed');
 assert.deepEqual(JSON.parse(calls[0].o.body),{version:'scout-private-check/1',requestId:U,mint:M});assert.equal(calls[0].o.credentials,'same-origin');assert.equal(calls[0].o.headers['X-Scout-Intent'],'CHECK_AND_TRACK');
 const blocked=createTrackingPorts({enabled:true,fetcher:async()=>Response.json(ack({background:'blocked',duplicate:true,primary:false}),{status:202})});
 const r=await blocked.privatePort.save({checkId:U,mint:M});assert.equal(r.background,'blocked');assert.equal(r.savedAt,T);assert.equal(r.duplicate,true);
});
test('wrong mint, UUID, status, non-durable status and redirected/HTML bodies fail closed; inactive is exact',async()=>{
 for(const extra of [{mint:'11111111111111111111111111111112'},{requestId:V},{observationId:'forged'},{primary:null},{sourceGo:true},{background:'active'},{acceptedAt:0}]){
  assert.throws(()=>receipt329(ack(extra),{mint:M,checkId:U}));
 }
 for(const response of [()=>Response.json(ack(),{status:200}),()=>new Response('<html>protected</html>',{headers:{'content-type':'text/html'}}),()=>Response.json({status:'inactive'},{status:503})]){
  const c=createPrivateChecks({port:createTrackingPorts({enabled:true,fetcher:async()=>response()}).privatePort,clock:()=>T,id:()=>U});
  c.begin(M);await c.settled(U);assert.equal(c.get(U).status,'unavailable');assert.equal(c.get(U).serviceInactive,false);
 }
 const c=createPrivateChecks({port:createTrackingPorts({enabled:true,fetcher:async()=>Response.json({version:'scout-private-tracking/1',status:'inactive',sourceGo:false,activation:false},{status:503})}).privatePort,id:()=>U});
 c.begin(M);await c.settled(U);assert.equal(c.get(U).serviceInactive,true);
});
test('bounded body, no automatic retries and source-OFF transport are enforced',async()=>{
 let n=0;const p=createTrackingPorts({enabled:true,maxBytes:12,fetcher:async()=>{n++;return Response.json(ack(),{status:202});}});
 await assert.rejects(p.privatePort.save({mint:M,checkId:U}));assert.equal(n,1);assert.equal(createTrackingPorts().privatePort,null);
});
export function reportFixture(){
 const hs={'1m':60000,'5m':300000,'15m':900000,'1h':3600000,'6h':21600000,'24h':86400000};
 const evidence={mint:M,pool:M,quoteMint:M,name:'SYNTHETIC ONLY',symbol:'DEMO',ageMs:120000,marketCapUsd:25000,liquidityUsd:10000,sources:[{provider:'synthetic',receivedAt:T,sourceAt:null,responseHash:'a'.repeat(64)}],warnings:[],activity:{m1:null,m5:null},supply:null,walletEvidence:null};
 const d={observationId:V,acceptedAt:T-10,primary:true,mint:M,purged:false,checkStatus:'completed',decisionAt:T,classification:'INSUFFICIENT EVIDENCE',ruleVersion:'quick/1',reasons:['unavailable'],evidence,
 baseline:{state:'observed',priceUsd:1,receivedAt:T+1,sourceAt:null,pool:M},checkpoints:Object.fromEntries(Object.entries(hs).map(([h,ms])=>[h,{state:h==='1m'?'observed':'pending',dueAt:T+ms,receivedAt:h==='1m'?T+ms+1:null,sourceAt:null,priceUsd:h==='1m'?1.25:null,liquidityUsd:null,returnPct:h==='1m'?25:null,reason:null}])),
 sampled:{favorablePct:25,adversePct:0,completeIntraperiodHigh:false},executionCosts:null};
 return {version:'scout-private-tracking/1',status:'available',asOf:T+61000,observations:[d],nextCursor:null,total:1,truncated:false,population:'authenticated-owner-only'};
}
test('private six-horizon report preserves exact arithmetic, scope, missing data and original B statistics',()=>{
 const r=readPrivateReport(reportFixture()),p=performance(r);assert.equal(readPrivatePerformance(p,r).primaryChecks,1);assert.equal(p.byClassification['INSUFFICIENT EVIDENCE']['1m'].medianPct,25);
 assert.equal(privateItem(r.observations[0]).stage,null);
 for(const mutate of [r=>r.observations[0].checkpoints['1m'].returnPct=99,r=>r.observations[0].evidence.mint='11111111111111111111111111111112',r=>r.observations[0].sampled.favorablePct=100,r=>r.observations[0].checkpoints['1m'].receivedAt=T+120001,r=>r.population='public',r=>r.observations.push(r.observations[0]),r=>r.observations[0].executionCosts=0]){
  const v=reportFixture();mutate(v);assert.throws(()=>readPrivateReport(v));
 }
 assert.throws(()=>readPrivatePerformance({...p,primaryChecks:99},r));
});
test('fresh worker heartbeat is necessary; save alone, stopped, delayed, skew or expired health cannot imply active collection',()=>{
 const h={version:'scout-tracking-health/1',status:'healthy',asOf:T,storage:'postgres',lastSuccessfulTickAt:T-1000,lastSourceReceiptAt:null,nextDueAt:null,missed:0,uncertain:0,budget:null,sourceGo:false,activation:false};
 assert(workerActive(readHealth(h),T));for(const change of [{status:'stopped'},{status:'inactive'},{status:'delayed'},{uncertain:1},{lastSuccessfulTickAt:T-120001}])assert.equal(workerActive(readHealth({...h,...change}),T),false);
 assert.equal(workerActive(h,T+120001),false);assert.equal(workerActive(h,T-1),false);assert.match(healthText(h,T+120001),/stale/);
});
test('private read races and failures never replace newer reports or manufacture health',async()=>{
 let done;const old=new Promise(r=>done=r);let reads=0;const r=reportFixture(),p=performance(r),port={tracking:()=>++reads===1?old:Promise.resolve(r),health:async()=>({}),performance:async()=>p};
 const s=createPrivateSession({port});const first=s.refresh();await s.refresh();assert.equal(s.state.report,r);done({...r,asOf:T});await first;assert.equal(s.state.report,r);assert.equal(s.state.health,null);s.clear();assert.equal(s.state.report,null);
});
test('Genesis is display vocabulary only; expiry clears momentum, unsupported stage/execution stay unknown',()=>{
 const i=demoCheck('momentum');assert.equal(genesisDecision(i,T).stateLabel,'MOMENTUM');assert.equal(genesisDecision(i,T+180001).stateLabel,'INSUFFICIENT DATA');assert.equal(genesisDecision(i,T).roundTrip,null);assert.equal(genesisDecision(i,T).stage,'Bond stage unknown');
 assert.equal(genesisDecision(demoCheck('watch'),T).stateLabel,'WATCH');
});

test('retention tombstones retain known schedule without fabricating erased mint/decision evidence',()=>{
 const r=reportFixture(),d=r.observations[0];Object.assign(d,{purged:true,mint:null,evidence:null,decisionAt:null,classification:null,checkStatus:'failed',sampled:null,baseline:{state:'missing',priceUsd:null,receivedAt:null,sourceAt:null,pool:null}});
 for(const q of Object.values(d.checkpoints))Object.assign(q,{state:'missing',receivedAt:null,sourceAt:null,priceUsd:null,liquidityUsd:null,returnPct:null});
 assert.equal(readPrivateReport(r).observations[0].mint,null);
});

test('B SQL operation clock and payload insertion clock may differ; never retime horizons or widen receipt grace',()=>{
 const r=reportFixture(),d=r.observations[0];d.decisionAt=T+2;d.baseline.receivedAt=T+3;
 assert.equal(readPrivateReport(r).observations[0].checkpoints['1m'].dueAt,T+60000);
 const bad=structuredClone(r);bad.observations[0].checkpoints['5m'].dueAt++;assert.throws(()=>readPrivateReport(bad));
 const beforeSource=structuredClone(r);for(const q of Object.values(beforeSource.observations[0].checkpoints))q.dueAt-=5;assert.throws(()=>readPrivateReport(beforeSource));
 const late=structuredClone(r);late.observations[0].checkpoints['1m'].receivedAt=T+120001;assert.throws(()=>readPrivateReport(late));
});

test('completed observation windows never imply continuing per-token monitoring',()=>{
 const report=reportFixture();for(const q of Object.values(report.observations[0].checkpoints))if(q.state==='pending')q.state='missing';
 const health={status:'healthy',asOf:T+61000,lastSuccessfulTickAt:T+61000,uncertain:0};
 const html=privateCards({report:readPrivateReport(report),health},T+61000);assert.match(html,/No pending checkpoints/);assert.doesNotMatch(html,/Tracking automatically/);
});

test('flat reported flow cannot be labeled distribution; genuinely greater selling retains its warning',()=>{
 const i=demoCheck('watch');Object.assign(i.quickDecision,{state:'pass',reason:'net selling or flat',buys:100,sells:100});
 assert.equal(genesisDecision(i,T).stateLabel,'WATCH');i.quickDecision.sells=101;assert.equal(genesisDecision(i,T).stateLabel,'DISTRIBUTING');
});
