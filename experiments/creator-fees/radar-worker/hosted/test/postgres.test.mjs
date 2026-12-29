import {test} from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import {randomUUID} from 'node:crypto';
import {fixture} from './pg-fixture.mjs';import {policy,runtime,scan,M,P,N} from './fixtures.mjs';import {hash} from '../contract.mjs';
import {storeFromClient,attest} from '../postgres.mjs';import {StrictRadarClient,strictBindingEstablished} from '../native-tls.mjs';import {transport} from '../source.mjs';
test('real isolated PG18 installation / TLS PLUS / durable worker state',async t=>{
 const f=await fixture(),p=policy(),binding=hash(p);let lease;
 const store=role=>storeFromClient({policy:p,role,runtime,open:()=>f.open('scout_radar_'+role+'_login','scout_radar',true),verify:async c=>{assert.equal(strictBindingEstablished(c),true);await attest(c,role,p,false);const q=await c.query("SELECT current_setting('fsync')='on' AND current_setting('synchronous_commit')='on' ok");assert.equal(q.rows[0].ok,true)}});
 const writer=store('writer'),reader=store('reader'),stopper=store('stopper');
 const ctl=async()=> (await f.query('SELECT * FROM scout_radar_v2.control')).rows[0];
 try{
  await t.test('NOLOGIN roles, non-superuser installer and pristine disabled state; no reinstall/reset',async()=>{
   const roles=(await f.query("SELECT rolname,rolcanlogin,rolsuper,rolcreatedb,rolcreaterole FROM pg_roles WHERE rolname LIKE 'scout_radar_%' AND rolname NOT LIKE '%_login' ORDER BY rolname")).rows;assert.equal(roles.length,4);assert(roles.every(r=>!r.rolcanlogin&&!r.rolsuper&&!r.rolcreatedb&&!r.rolcreaterole));
   assert.equal((await ctl()).enabled,false);assert.equal((await writer.step('claim',{})).status,'inactive');
   const i=await f.open('radar_installer');await assert.rejects(i.query(fs.readFileSync(new URL('../schema.sql',import.meta.url),'utf8')),/already installed/);await i.query('ROLLBACK');await i.end();
  });
  await t.test('actual mandatory TLS PLUS, least privilege roles and fingerprint attestation',async()=>{
   for(const role of ['writer','reader','stopper']){const c=await f.open('scout_radar_'+role+'_login','scout_radar',true);assert(strictBindingEstablished(c));await attest(c,role,p,false);await assert.rejects(c.query('SELECT * FROM scout_radar_v2.control'),/permission/);await assert.rejects(c.query('CREATE TEMP TABLE leak(x int)'),/permission/);await assert.rejects(c.query('SET ROLE scout_radar_owner'),/permission/);await c.end()}
   const read=await f.open('scout_radar_reader_login','scout_radar',true);await assert.rejects(read.query("SELECT scout_radar_v2.step('claim',$1,'{}')",[binding]),/permission/);await assert.rejects(read.query('SELECT scout_radar_v2.stop()'),/permission/);await read.end();
   const bad=new StrictRadarClient({...f.config('scout_radar_writer_login'),ssl:{...f.config('scout_radar_writer_login').ssl,ca:'SYNTHETIC INVALID CA'}});await assert.rejects(bad.connect());await bad.end().catch(()=>{});
   assert.throws(()=>new StrictRadarClient({...f.config('scout_radar_writer_login'),enableChannelBinding:false}));
  });
  // Test-only database owner approval in the fresh isolated cluster. No runtime bootstrap method exists.
  await f.query('UPDATE scout_radar_v2.control SET enabled=true,binding=$1,policy=$2,approved_deployment=$3,approved_origin=$4',[binding,p,runtime.deployment,runtime.origin]);
  await t.test('wrong deployment, null slot and function drift fail closed',async()=>{
   const c=await f.open('scout_radar_writer_login','scout_radar',true);assert.equal((await c.query("SELECT scout_radar_v2.step('claim',$1,$2) result",[binding,{...runtime,deployment:'wrong'}])).rows[0].result.status,'identity_denied');await assert.rejects(writer.step('claim',{worker:randomUUID()}));await c.end();
   const c2=await f.open('scout_radar_writer_login','scout_radar',true);await f.query('ALTER FUNCTION scout_radar_v2.read_view() SET search_path=public');await assert.rejects(attest(c2,'writer',p,false));await f.query('ALTER FUNCTION scout_radar_v2.read_view() SET search_path=pg_catalog');await c2.end();
  });
  await t.test('reproduced PLpgSQL unassigned-record alias collision is rejected, not suppressed',async()=>{
   await assert.rejects(f.query('DO $old$ DECLARE t record; BEGIN PERFORM t.entry FROM scout_radar_v2.tasks t; END $old$'),/record "t" is not assigned yet/);
  });
  await t.test('eight concurrent claims, one fenced owner, duplicate tick cannot run twice',async()=>{
   const slot=Math.floor(Date.now()/60000)*60000;const results=await Promise.all(Array.from({length:8},async()=>{const worker=randomUUID();return {worker,result:await writer.step('claim',{slot,worker})}}));
   assert.equal(results.filter(x=>x.result.status==='claimed').length,1);const winner=results.find(x=>x.result.status==='claimed');lease={slot,worker:winner.worker,fence:winner.result.fence,leaseUntil:winner.result.leaseUntil};assert(results.filter(x=>x!==winner).every(x=>x.result.status==='duplicate'));
  });
  await t.test('concurrent duplicate reservations debit exactly once; lost acknowledgement never authorizes fetch',async()=>{
   const id=hash('one');const result=await Promise.all(Array.from({length:8},()=>writer.step('reserve',{...lease,id,provider:'dexscreener'})));assert.equal(result.filter(x=>x.status==='reserved').length,1);assert.equal(Number((await ctl()).spent),1);
   let calls=0;const broken={step:async(op,input)=>{await writer.step(op,input);throw Error('SYNTHETIC_LOST_ACK')}};
   await assert.rejects(transport({store:broken,lease,fetchImpl:async()=>{calls++;throw Error()},signal:new AbortController().signal}).read('profiles'));assert.equal(calls,0);assert.equal(Number((await ctl()).spent),2);assert.equal(Number((await reader.view()).requests.uncertain),2);
  });
  await t.test('transaction rollback leaves no half scan; immutable first events and nine tasks',async()=>{
   const s=scan(Date.now()),invalid=structuredClone(s);invalid.entries[1].mint='invalid';await assert.rejects(writer.step('scan',{...lease,scan:invalid,sha:hash(invalid)}));assert.equal((await reader.view()).entries.length,0);const identityWrong=structuredClone(s);identityWrong.entries[0].row.mint=N;await assert.rejects(writer.step('scan',{...lease,scan:identityWrong,sha:hash(identityWrong)}));
   const saved=await writer.step('scan',{...lease,scan:s,sha:hash(s)});assert.equal(saved.enrolled,2);assert.equal((await writer.step('scan',{...lease,scan:s,sha:hash(s)})).status,'duplicate');await assert.rejects(writer.step('scan',{...lease,scan:s,sha:hash('different')}));const replacement={...s,id:hash('replacement')};await assert.rejects(writer.step('scan',{...lease,scan:replacement,sha:hash(replacement)}));
   assert.equal(Number((await f.query('SELECT count(*) n FROM scout_radar_v2.tasks')).rows[0].n),18);
   await assert.rejects(f.query("UPDATE scout_radar_v2.entries SET payload='{}'"),/immutable/);
  });
  await t.test('exact mint/pair/window; observed zero liquidity, missed horizon cannot be favorably replaced',async()=>{
   const entries=(await reader.view()).entries,entry=entries.find(e=>e.role==='signal'),at=Date.now();
   await f.query("UPDATE scout_radar_v2.tasks SET due=$1 WHERE entry=$2 AND h='5m'",[at-100,entry.id]);await f.query("UPDATE scout_radar_v2.tasks SET due=$1 WHERE entry=$2 AND h='15m'",[at-180001,entry.id]);
   await writer.step('observe',{...lease,quotes:[{mint:M,pair:P,priceUsd:5,liquidity:0,observedAt:at,sourceAt:null}],coverage:{requested:1}});
   let v=await reader.view();assert.equal(v.outcomes.find(o=>o.h==='5m').payload.liquidity,0);assert.equal(v.outcomes.find(o=>o.h==='15m').state,'missing');
   await writer.step('observe',{...lease,quotes:[{mint:M,pair:P,priceUsd:500,observedAt:Date.now()}],coverage:{requested:1}});v=await reader.view();assert.equal(v.outcomes.find(o=>o.h==='5m').payload.priceUsd,5);assert.equal(v.outcomes.find(o=>o.h==='15m').state,'missing');
  });
  await t.test('durable 429 backoff and immutable receipt, no refund',async()=>{
   const id=hash('rate');await writer.step('reserve',{...lease,id,provider:'gecko'});await writer.step('receipt',{...lease,id,receipt:{state:'failed',reason:'rate_limited',retryAfterMs:60000}});assert.equal((await writer.step('receipt',{...lease,id,receipt:{state:'received'}})).status,'receipt_conflict');assert.equal((await writer.step('reserve',{...lease,id:hash('blocked'),provider:'gecko'})).status,'backoff');
  });
  await t.test('daily budget and rolling provider limit are shared across clients without counter reset',async()=>{
   const all=await Promise.all(Array.from({length:24},(_,i)=>writer.step('reserve',{...lease,id:hash('rolling'+i),provider:'jupiter'})));assert.equal(all.filter(x=>x.status==='reserved').length,20);assert.equal(all.filter(x=>x.status==='rate').length,4);
   const n=Number((await ctl()).spent);await f.query("UPDATE scout_radar_v2.control SET policy=jsonb_set(policy,'{dailyRequests}',to_jsonb($1::bigint))",[n+1]);const day=await Promise.all(Array.from({length:3},(_,i)=>writer.step('reserve',{...lease,id:hash('daily'+i),provider:'dexscreener'})));assert.equal(day.filter(x=>x.status==='reserved').length,1);assert.equal(day.filter(x=>x.status==='budget').length,2);assert.equal(Number((await ctl()).spent),n+1);await f.query("UPDATE scout_radar_v2.control SET policy=jsonb_set(policy,'{dailyRequests}',to_jsonb($1::bigint))",[p.dailyRequests]);
  });
  await t.test('atomic shared lifetime budget, rollbacks never refund uncertain requests',async()=>{
   const n=Number((await ctl()).spent);await f.query("UPDATE scout_radar_v2.control SET policy=jsonb_set(policy,'{totalRequests}',to_jsonb($1::bigint))",[n+2]);const r=await Promise.all(Array.from({length:6},(_,i)=>writer.step('reserve',{...lease,id:hash('cap'+i),provider:'dexscreener'})));assert.equal(r.filter(x=>x.status==='reserved').length,2);assert.equal(Number((await ctl()).spent),n+2);
  });
  await t.test('stale fence rejected; expired lease never permits receipt/completion',async()=>{
   assert.equal((await writer.step('finish',{...lease,fence:lease.fence-1,summary:{}})).status,'fenced');await f.query('UPDATE scout_radar_v2.control SET lease_until=0');assert.equal((await writer.step('finish',{...lease,summary:{}})).status,'fenced');
  });
  await t.test('clock rollback commits permanent STOP, including after restart/outage',async()=>{
   const spent=Number((await ctl()).spent);await f.query('UPDATE scout_radar_v2.control SET last_clock=$1',[Date.now()+100000]);assert.equal((await writer.step('reserve',{...lease,id:hash('never'),provider:'jupiter'})).status,'stopped');assert.equal((await ctl()).stopped,true);assert.equal(Number((await ctl()).spent),spent);
   f.stop();await assert.rejects(reader.view(),e=>e.message==='RADAR_DATABASE_UNAVAILABLE');f.start();assert.equal((await ctl()).stopped,true);assert.equal(Number((await ctl()).spent),spent);assert.equal((await writer.step('claim',{slot:Math.floor(Date.now()/60000)*60000,worker:randomUUID()})).status,'stopped');assert.equal((await stopper.stop()).status,'stopped');
  });
  await t.test('retention purge removes expired detail but preserves STOP, counters, fences and uncertain requests',async()=>{
   const old=Date.now()-100*86400000,id=hash('old'),e=hash('old-entry');
   await f.query("INSERT INTO scout_radar_v2.scans VALUES($1,$2,'radar-pilot-1',$2,'{}',$1)",[id,old]);await f.query("INSERT INTO scout_radar_v2.entries VALUES($1,$2,'radar-pilot-1','signal',$3,$4,$5,NULL,'{}')",[e,id,M,P,old]);await f.query("INSERT INTO scout_radar_v2.tasks VALUES($1,'5m',$2)",[e,old]);await f.query("INSERT INTO scout_radar_v2.outcomes VALUES($1,'5m',NULL,'missing','window_missed',NULL)",[e]);
   await f.query("INSERT INTO scout_radar_v2.runs VALUES($1,1,$1,$1,'uncertain',false,'{}')",[old]);await f.query("INSERT INTO scout_radar_v2.requests VALUES($1,$2,'jupiter',$2,NULL),($3,$2,'jupiter',$2,'{\"state\":\"received\"}')",[hash('old-unknown'),old,hash('old-ack')]);await f.query('UPDATE scout_radar_v2.control SET spent=spent+2');
   const before=await ctl();await f.query('SELECT scout_radar_v2.purge()');const after=await ctl();for(const key of ['stopped','spent','enrolled','fence','last_clock'])assert.equal(after[key],before[key]);assert.equal(after.stopped,true);assert.equal(Number(after.purged),Number(before.purged)+1);assert.equal(Number((await f.query('SELECT count(*) n FROM scout_radar_v2.requests WHERE id=$1',[hash('old-unknown')])).rows[0].n),1);assert.equal(Number((await f.query('SELECT count(*) n FROM scout_radar_v2.requests WHERE id=$1',[hash('old-ack')])).rows[0].n),0);
  });
 }finally{f.close()}
});
test('complete scheduled worker through actual PG PLUS, unchanged A detector, exact receipts and read-only health API',async()=>{
 const {tick}=await import('../worker.mjs'),{api}=await import('../http.mjs'),{env}=await import('./fixtures.mjs');const f=await fixture(),p={...policy(),scanSeconds:60},binding=hash(p);
 const store=role=>storeFromClient({policy:p,role,runtime,open:()=>f.open('scout_radar_'+role+'_login','scout_radar',true),verify:async c=>{assert(strictBindingEstablished(c));await attest(c,role,p,false)}});
 let calls=0;const at=Date.now(),token={id:M,mcap:250000,liquidity:18000,createdAt:new Date(at-90*60000).toISOString(),updatedAt:new Date(at).toISOString(),stats5m:{buyVolume:701,sellVolume:300,numTraders:12}},pool={chainId:'solana',pairAddress:P,baseToken:{address:M},marketCap:250000,liquidity:{usd:18000},priceUsd:'0.00025',pairCreatedAt:at-3600000,volume:{m5:1000,h1:6500},priceChange:{m5:4,h1:20},txns:{m5:{buys:8,sells:4},h1:{buys:20,sells:9}}};
 try{
  await f.query('UPDATE scout_radar_v2.control SET enabled=true,binding=$1,policy=$2,approved_deployment=$3,approved_origin=$4',[binding,p,runtime.deployment,runtime.origin]);
  const previous=Math.floor(Date.now()/60000)*60000-60000;
  await f.query("INSERT INTO scout_radar_v2.runs VALUES($1,7,$1,NULL,'running',false,'{}')",[previous]);await f.query("UPDATE scout_radar_v2.control SET fence=7,worker='expired-synthetic-worker',lease_until=$1,last_tick=$2",[Date.now()-1,previous]);
  const result=await tick({store:store('writer'),config:{enabled:true,policy:p,binding},fetchImpl:async url=>{calls++;return Response.json(url.includes('geckoterminal')?{data:[]}:url.includes('token-profiles')?[]:url.includes('dexscreener')?[pool]:[token])}});
  assert.equal(result.state,'finished');assert.equal(result.versions.length,2);assert(result.versions.every(x=>x.coverage.complete));const v=await store('reader').view();assert(v.entries.some(e=>e.version==='radar-discovery-2'&&e.role==='signal'));assert.equal(Number(v.control.spent),calls);assert.equal(Number(v.requests.uncertain),0);assert.equal(v.runs.find(r=>Number(r.slot)===previous).status,'uncertain');assert.equal((await store('writer').step('reserve',{slot:previous,fence:7,worker:'expired-synthetic-worker',id:hash('stale'),provider:'jupiter'})).status,'fenced');
  const e={...env(),RADAR_MANIFEST:JSON.stringify(p),RADAR_MANIFEST_SHA256:binding};const response=await api({env:e,storeFactory:({role})=>store(role)})(new Request(runtime.origin+'/api/radar-v2/report',{headers:{authorization:'Bearer '+e.RADAR_READ_TOKEN}}));assert.equal(response.status,200);const report=await response.json();assert.equal(report.health.state,'observing');assert.equal(report.performance.genuineEdgeEstablished,false);assert.equal(report.activate,false);
  await store('stopper').stop();const before=calls;const stopped=await tick({store:store('writer'),config:{enabled:true,policy:p,binding},fetchImpl:()=>calls++});assert.equal(stopped.state,'inactive');assert.equal(calls,before);
 }finally{f.close()}
});
