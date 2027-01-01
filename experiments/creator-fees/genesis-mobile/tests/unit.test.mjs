import test from 'node:test';import {Script} from 'node:vm';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {execFileSync} from 'node:child_process';import {resolve} from 'node:path';
import {createGenesisPort,genesisReceipt} from '../../private-preview/public/scout-mobile-c3/genesis-transport.mjs';
import {readGenesisIndex,readGenesisDetail,readGenesisHealth,readGenesisPerformance,genesisSummary,genesisWorkerActive,GENESIS_HORIZONS} from '../../private-preview/public/scout-mobile-c3/genesis-model.mjs';
import {createGenesisSession} from '../../private-preview/public/scout-mobile-c3/genesis-session.mjs';
import {genesisCard,genesisTracking} from '../../private-preview/public/scout-mobile-c3/genesis-view.mjs';
import {fixture,ack,M,ID,B} from './fixtures.mjs';
const input={mint:M,checkId:ID},json=(x,status=200)=>new Response(JSON.stringify(x),{status,headers:{'content-type':'application/json'}});
test('exact client and contract bytes are immutable B330 inputs; nine horizons match original protocol',()=>{
 for(const [c,b] of [['experiments/creator-fees/private-preview/public/scout-mobile-c3/genesis-client.mjs','lib/scout-genesis/client.mjs'],['experiments/creator-fees/genesis-mobile/contracts.ts','lib/scout-genesis/contracts.ts']])assert.deepEqual(readFileSync(c),readFileSync(resolve(B,b)));
 assert.deepEqual(Object.keys(GENESIS_HORIZONS),['15s','30s','60s','3m','5m','15m','1h','6h','24h']);
 assert.equal(execFileSync('git',['-C',B,'rev-parse','HEAD'],{encoding:'utf8'}).trim(),'d1f7d22338c238ed0dfd43c88aef1ceb2e3435c0');
});
test('actual B client uses protected same-origin endpoints and exact POST intent; no old tracking request',async()=>{
 const calls=[];const port=createGenesisPort({enabled:true,fetcher:async(p,o)=>{calls.push({p,o});return json(ack(),202);}});
 const r=await port.save(input);assert.equal(r.durable,true);assert.equal(r.backgroundVerified,false);assert.equal(calls.length,1);assert.equal(calls[0].p,'/api/scout-genesis');assert.equal(calls[0].o.credentials,'same-origin');assert.equal(calls[0].o.redirect,'error');assert.deepEqual(JSON.parse(calls[0].o.body),{version:'genesis-check/1',requestId:ID,mint:M});assert.equal(calls[0].o.headers['X-Scout-Intent'],'GENESIS_CHECK_AND_TRACK');
});
test('unacknowledged, wrong-version, identity, UUID and worker claims cannot become accepted',async()=>{
 for(const change of [{version:'scout-private-check/1'},{mint:'11111111111111111111111111111113'},{requestId:'wrong'},{observationId:'bad'},{sourceGo:true},{background:'queued'},{primary:'true'},{acceptedAt:NaN}])assert.throws(()=>genesisReceipt({...ack(),...change},input));
 for(const status of [200,403,503])await assert.rejects(createGenesisPort({enabled:true,fetcher:async()=>json(ack(),status)}).save(input));
});
test('only literal B inactive permits legacy lookup; denied/ambiguous never do',async()=>{
 for(const [wire,status,inactive] of [[{version:'genesis-tracking/1',status:'inactive',sourceGo:false,activation:false},503,true],[{status:'unavailable'},503,false],[{error:'owner_session_required'},403,false]]){try{await createGenesisPort({enabled:true,fetcher:async()=>json(wire,status)}).save(input);assert.fail();}catch(e){assert.equal(e.serviceInactive,inactive);}}
});
test('bounded transport refuses HTML, redirect, oversized JSON, off-origin paths and times out; disabled makes zero reads',async()=>{
 assert.equal(createGenesisPort(),null);
 const redirected=json({});Object.defineProperty(redirected,'redirected',{value:true});
 for(const response of [redirected,new Response('html',{headers:{'content-type':'text/html'}}),json({x:'x'.repeat(100)})])await assert.rejects(createGenesisPort({enabled:true,maxBytes:20,fetcher:async()=>response}).index());
 await assert.rejects(createGenesisPort({enabled:true,timeoutMs:5,fetcher:()=>new Promise(()=>{})}).index());
 let count=0;assert.throws(()=>createGenesisPort({enabled:true,fetcher:async()=>{count++;return json({});}}).detail({id:'../health'}));assert.equal(count,0);
});
test('actual B report, index, all nine checkpoints and performance are accepted without B edits',()=>{
 const v=fixture(),d=readGenesisDetail(v.report,{id:ID,mint:M});assert.equal(readGenesisIndex(v.index).rows.length,1);assert.equal(d.row.checkpoints.length,10);assert.equal(readGenesisPerformance(v.performance).genuinePrimaryCount,0);assert.equal(readGenesisHealth(v.health).status,'healthy');
});
test('wrong mint, protocol, duplicate kind, bad clock and malformed economics fail closed',()=>{
 for(const alter of [x=>x.rows[0].mint='11111111111111111111111111111113',x=>x.protocolDigest='0'.repeat(64),x=>x.rows[0].checkpoints[1].kind='e0/initial',x=>x.rows[0].initial.sourceAt=x.asOf+1,x=>x.rows[0].checkpoints[0].economics[0].netReturn=Infinity]){const v=fixture();alter(v.report);assert.throws(()=>readGenesisDetail(v.report,{id:ID,mint:M}));}
});
test('graduation stays a separate nine-checkpoint episode; stale cannot retain current momentum',()=>{
 const v=fixture({graduated:true}),d=readGenesisDetail(v.report,{id:ID,mint:M}),s=genesisSummary(d.row,v.report.asOf);assert.equal(s.phase,'Post-bond');assert.equal(s.label,'MOMENTUM');assert.equal(d.row.episodes.length,2);assert.equal(d.row.checkpoints.length,20);assert.equal(genesisSummary(d.row,v.report.asOf+5000).label,'STALE EVIDENCE');
 const html=genesisCard({genesis:d,row:{}},v.report.asOf);assert.match(html,/DEMO \/ SYNTHETIC/);assert.match(html,/separate episode/);assert.equal((html.match(/data-checkpoints=/g)||[]).length,2);
});
test('missing, overdue, no evidence, zero liquidity and unverified worker remain distinct',()=>{
 const v=fixture({missing:true}),r=v.report.rows[0],s=genesisSummary(r,v.report.asOf);assert.equal(s.missed,2);assert.equal(r.initial.liquidityUsd,0);r.initial=null;r.checkpoints.forEach(c=>c.evidence=null);assert.equal(genesisSummary(r,v.report.asOf).label,'WAITING FOR EVIDENCE');
 assert.equal(genesisWorkerActive(v.health,v.health.asOf),true);for(const h of [{...v.health,status:'stopped'},{...v.health,uncertain:1},{...v.health,lastTick:null}])assert.equal(genesisWorkerActive(h,v.health.asOf),false);assert.equal(genesisWorkerActive(v.health,v.health.asOf+120001),false);
});
test('late private response cannot replace newer selected report; purged index removes memory payload',async()=>{
 const v=fixture();let release;const port={index:()=>new Promise(r=>{release=r;}),health:async()=>v.health,detail:async()=>v.report};
 const s=createGenesisSession({port});const old=s.refresh();await Promise.resolve();s.cancel();port.index=async()=>v.index;const latest=s.refresh();release({...v.index,asOf:v.index.asOf-1});await latest;await old;assert.equal(s.state.index.asOf,v.index.asOf);assert.ok(s.state.details[ID]);
 port.index=async()=>({...v.index,rows:v.index.rows.map(r=>({...r,purged:true,mint:null}))});await s.refresh();assert.equal(s.state.details[ID],undefined);
});
test('current frontend scope: no backend/source/security/dependency edits; suppression only adds this branch',()=>{
 const base='af727758ba2cb5678e617ec6634084476459f807',branch='research/scout-genesis-mobile-v1';
 const paths=execFileSync('git',['diff','--name-only',base,'HEAD'],{encoding:'utf8'}).trim().split('\n').filter(Boolean);
 for(const p of paths)assert(p.startsWith('experiments/creator-fees/private-preview/public/scout-mobile-c3/')||p.startsWith('experiments/creator-fees/genesis-mobile/')||['experiments/creator-fees/radar-mobile-c3/build.mjs','experiments/creator-fees/radar-mobile-c3/review.html','.github/workflows/scout-genesis-mobile.yml','vercel.json','experiments/creator-fees/private-preview/vercel.json'].includes(p),p);
 for(const p of ['vercel.json','experiments/creator-fees/private-preview/vercel.json']){const before=JSON.parse(execFileSync('git',['show',base+':'+p],{encoding:'utf8'})),after=JSON.parse(readFileSync(p));assert.equal(after.git.deploymentEnabled[branch],false);delete after.git.deploymentEnabled[branch];assert.deepEqual(after,before);}
 const app=readFileSync('experiments/creator-fees/private-preview/public/scout-mobile-c3/app.mjs','utf8');assert(!app.includes('createPrivateSession'));assert(!app.includes("from './tracking-report.mjs'"));assert.match(readFileSync('experiments/creator-fees/radar-mobile-c3/review.html','utf8'),/connect-src 'none'/);
});
test('private preview renders receipt facts, never estimates missing metrics or pools cohorts',()=>{
 const v=fixture(),detail=readGenesisDetail(v.report,{id:ID,mint:M});const html=genesisTracking({index:v.index,details:{[ID]:detail},health:null,limit:5},[],Date.now());assert.match(html,/Server accepted tracking/);assert.match(html,/Background collection unconfirmed/);assert(!html.includes('Tracking automatically'));assert.match(html,/Missed checks/);
});

test('oldest-first B index still preloads the newest five records shown by the mobile view',async()=>{
 const v=fixture(),rows=Array.from({length:6},(_,i)=>({...v.index.rows[0],id:String(i+1).repeat(8)+'-1111-4111-8111-111111111111',acceptedAt:v.index.rows[0].acceptedAt-i*100})).reverse(),requested=[];
 const s=createGenesisSession({port:{index:async()=>({...v.index,total:6,rows}),health:async()=>v.health,detail:async({id})=>{requested.push(id);return fixture({id}).report;}}});
 await s.refresh();assert.equal(requested.length,5);assert.equal(requested[0],rows.at(-1).id);assert(!requested.includes(rows[0].id));
});

test('index/detail immutable admission metadata must agree before showing the record',async()=>{
 const v=fixture(),bad=structuredClone(v.report);bad.rows[0].acceptedAt-=1;
 const s=createGenesisSession({port:{index:async()=>v.index,health:async()=>v.health,detail:async()=>bad}});
 await s.refresh();assert.equal(s.state.details[ID],undefined);assert.match(s.state.error,/could not be refreshed/);
});

test('missing source clock is unknown, not proof of stale evidence',()=>{
 const v=fixture();v.report.rows[0].initial.sourceAt=null;v.report.rows[0].checkpoints[0].evidence.sourceAt=null;const d=readGenesisDetail(v.report,{id:ID,mint:M});const s=genesisSummary(d.row,v.report.asOf);assert.equal(s.label,'INSUFFICIENT DATA');assert.match(s.reason,/freshness is unknown/);
});

test('standalone HTML contains executable JavaScript; currency literals survive template assembly',()=>{
 const html=readFileSync('experiments/creator-fees/radar-mobile-c3/review.html','utf8'),start=html.indexOf('<script>'),end=html.lastIndexOf('</script>');assert(start>=0&&end>start);const script=html.slice(start+8,end);assert.doesNotThrow(()=>new Script(script));assert(!script.includes('</body></html>'));
});

test('offline browser refuses transport before any private request',async()=>{
 const previous=Object.getOwnPropertyDescriptor(globalThis.navigator,'onLine');let calls=0;
 try{Object.defineProperty(globalThis.navigator,'onLine',{value:false,configurable:true});await assert.rejects(createGenesisPort({enabled:true,fetcher:async()=>{calls++;return json({});}}).index(),/Offline/);assert.equal(calls,0);}
 finally{if(previous)Object.defineProperty(globalThis.navigator,'onLine',previous);else delete globalThis.navigator.onLine;}
});

test('replacement refresh waits for aborted reads to drain before using the two-request budget',async()=>{
 const v=fixture();let active=0,release,hold=true,max=0;
 const gate=new Promise(r=>{release=r;});
 async function read(value){if(active>=2)throw Error('Private request limit reached.');active++;max=Math.max(max,active);try{if(hold)await gate;return value;}finally{active--;}}
 const s=createGenesisSession({port:{index:()=>read(v.index),health:()=>read(v.health),detail:()=>read(v.report)}});
 const first=s.refresh();await Promise.resolve();assert.equal(active,2);
 const latest=s.refresh();await Promise.resolve();hold=false;release();await Promise.all([first,latest]);
 assert.equal(max,2);assert.equal(s.state.error,null);assert.equal(s.state.index.asOf,v.index.asOf);assert.ok(s.state.details[ID]);
});
