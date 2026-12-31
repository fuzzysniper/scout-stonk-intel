// Real disposable PostgreSQL 18/TLS, synthetic local roles/keys only. No hosted address accepted.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,readFileSync,chmodSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {execFileSync} from 'node:child_process';
import {createServer} from 'node:net';
import {checkServerIdentity} from 'node:tls';
import {setDefaultResultOrder} from 'node:dns';
import {randomUUID} from 'node:crypto';
import {localPostgres} from '../onchain-api/postgres-harness.mjs';
import {StrictTrackingClient,plusEstablished} from '../../lib/scout-tracking/native.mjs';
import {schema,attest,postgresStore} from '../../lib/scout-tracking/store.mjs';
import {publicSchema,publicStore} from '../../lib/scout-tracking/public-store.mjs';
import {tick} from '../../lib/scout-tracking/worker.mjs';
import {decodeView,performance} from '../../lib/scout-tracking/performance.mjs';
import {privateHandler} from '../../lib/scout-tracking/http.mjs';
import {ownerBoundary} from '../../lib/scout-tracking/owner.mjs';
import {open as openPublic} from '../../radar-ops/new-pairs/journal.mjs';
import {report as publicReport} from '../../radar-ops/new-pairs/report.mjs';
import {M,codec,owner,input,evidence,asset,quote,issuer,pins,request} from './fixtures.mjs';
const PASS='SYNTHETIC_LOCAL_ONLY_329';
assert(process.env.SCOUT_C_CONTRACT,'exact C archive required, no silent skip');
const {readNewPairsReport}=await import(pathToFileURL(join(process.env.SCOUT_C_CONTRACT,'experiments/creator-fees/private-preview/public/scout-mobile-c3/new-pairs-adapter.mjs')));
async function fixture(){
 process.env.NODE_ENV='test';setDefaultResultOrder('ipv4first');
 const dir=mkdtempSync(join(tmpdir(),'tracking-only-')),cert=join(dir,'test.crt'),key=join(dir,'test.key');
 execFileSync('openssl',['req','-x509','-newkey','rsa:2048','-nodes','-days','1','-subj','/CN=localhost','-addext','subjectAltName=DNS:localhost','-keyout',key,'-out',cert],{stdio:'ignore',timeout:15000});chmodSync(key,0o600);
 const probe=createServer();await new Promise(r=>probe.listen(0,'127.0.0.1',r));const port=probe.address().port;await new Promise(r=>probe.close(r));
 const db=await localPostgres({tls:{port,cert,key}}),ca=readFileSync(cert,'utf8');
 const config=role=>({host:'localhost',port,database:'postgres',trackingDatabase:'postgres',user:'scout_tracking_'+role+'_login',password:PASS,ssl:{ca,servername:'localhost',rejectUnauthorized:true,minVersion:'TLSv1.2',checkServerIdentity},enableChannelBinding:true,connectionTimeoutMillis:1000,query_timeout:3000,statement_timeout:2000});
 const open=async(role,change={})=>{const c=new StrictTrackingClient({...config(role),...change});c.on('error',()=>{});await c.connect();return c;};
 try{
  assert.match((await db.owner.query('SHOW server_version')).rows[0].server_version,/^18\./);
  await db.owner.query(`CREATE ROLE tracking_installer LOGIN CREATEROLE PASSWORD '${PASS}';GRANT CREATE ON DATABASE postgres TO tracking_installer;REVOKE TEMP ON DATABASE postgres FROM PUBLIC`);
  const installer=db.pool('tracking_installer',PASS);assert.equal((await installer.query('SELECT rolsuper FROM pg_roles WHERE rolname=current_user')).rows[0].rolsuper,false);
  await installer.query(schema);await installer.query(publicSchema);
  for(const role of ['ingest','worker','reader','stopper'])await db.owner.query(`CREATE ROLE scout_tracking_${role}_login LOGIN PASSWORD '${PASS}';GRANT scout_tracking_${role} TO scout_tracking_${role}_login`);
  for(const role of ['writer','reader'])await db.owner.query(`CREATE ROLE scout_discovery_${role}_login LOGIN PASSWORD '${PASS}';GRANT scout_discovery_${role} TO scout_discovery_${role}_login`);
  const stores=Object.fromEntries(['ingest','worker','reader','stopper'].map(role=>[role,postgresStore({role,open:()=>open(role),verify:c=>attest(c,role,'postgres')})]));
  return {db,stores,open,config,close:async()=>{await db.close();rmSync(dir,{recursive:true,force:true});}};
 }catch(e){await db.close();rmSync(dir,{recursive:true,force:true});throw e;}
}
test('real PG18 non-superuser install, strict TLS/PLUS, durable private HTTP→worker→performance and recovery',async t=>{
 const f=await fixture(),{db,stores,open}=f;let first;
 try{
 await t.test('installer owns no schema; runtime NOLOGIN group has only step execute',async()=>{
  const q=await db.owner.query("SELECT nspname,pg_get_userbyid(nspowner) owner FROM pg_namespace WHERE nspname IN('scout_tracking','scout_discovery') ORDER BY nspname");assert.deepEqual(q.rows,[{nspname:'scout_discovery',owner:'scout_discovery_owner'},{nspname:'scout_tracking',owner:'scout_tracking_owner'}]);
  assert.equal((await db.owner.query("SELECT count(*) n FROM pg_roles WHERE rolname IN('scout_tracking_owner','scout_tracking_ingest','scout_tracking_worker','scout_tracking_reader','scout_tracking_stopper') AND rolcanlogin")).rows[0].n,'0');
  const c=await open('reader');try{assert(plusEstablished(c));await attest(c,'reader','postgres');await assert.rejects(c.query('SELECT * FROM scout_tracking.payloads'),/permission denied/);await assert.rejects(c.query('SELECT scout_tracking.step($1,$2)', ['enqueue',{}]),/tracking_role/);await assert.rejects(c.query('SELECT scout_discovery.latest()'),/permission denied/);}finally{await c.end();}
  assert.equal((await stores.reader.step('health',{owner})).status,'inactive');assert.equal((await stores.ingest.step('enqueue',input())).status,'inactive');
 });
 await t.test('unexpected role/table grants or function bodies stop runtime attestation',async()=>{
  await db.owner.query('GRANT SELECT ON scout_tracking.payloads TO scout_tracking_reader_login');await assert.rejects(stores.reader.step('health',{owner}),/tracking_store_unavailable/);await db.owner.query('REVOKE SELECT ON scout_tracking.payloads FROM scout_tracking_reader_login');
  await db.owner.query('CREATE FUNCTION scout_tracking.unreviewed() RETURNS integer LANGUAGE sql AS $$SELECT 1$$');await assert.rejects(stores.reader.step('health',{owner}),/tracking_store_unavailable/);await db.owner.query('DROP FUNCTION scout_tracking.unreviewed()');
  assert.equal((await stores.reader.step('health',{owner})).status,'inactive');
 });
 await t.test('real TLS rejects wrong password and untrusted CA without a cleartext fallback',async()=>{
  await assert.rejects(open('reader',{password:'SYNTHETIC_WRONG'}),/tracking_database_unavailable/);
  const cfg=f.config('reader');await assert.rejects(open('reader',{ssl:{...cfg.ssl,ca:undefined}}),/tracking_database_unavailable/);
  assert.throws(()=>new StrictTrackingClient({...cfg,ssl:false}));assert.throws(()=>new StrictTrackingClient({...cfg,enableChannelBinding:false}));
 });
 await db.owner.query("UPDATE scout_tracking.control SET enabled=true,source_enabled=true,source_expires=clock_timestamp()+interval '1 hour'");
 await t.test('12 simultaneous retry requests create one primary record; separate repeat remains',async()=>{
  first=input();const results=await Promise.all(Array.from({length:12},()=>stores.ingest.step('enqueue',first)));assert(results.every(r=>r.status==='accepted'&&r.id===first.id));assert.equal(results.filter(r=>!r.duplicate).length,1);
  const again=await stores.ingest.step('enqueue',input());assert.equal(again.primary,false);assert.notEqual(again.id,first.id);
  assert.equal((await stores.ingest.step('enqueue',{...first,mintTag:'f'.repeat(64)})).status,'conflict');
  assert.equal((await stores.reader.step('view',{owner})).total,2);assert.equal((await stores.reader.step('view',{owner:'f'.repeat(64)})).total,0);
 });
 await t.test('same-origin authenticated HTTP creates durable accepted row with DB timestamp and encrypted CA',async()=>{
  const now=Date.now(),o=ownerBoundary(issuer(now),pins,()=>Date.now()),h=privateHandler('check',{enabled:true,owner:o,codec,stores});
  const body={version:'scout-private-check/1',mint:M,requestId:randomUUID()};const r=await h(request('','POST',body));assert.equal(r.status,202);const x=await r.json();assert(x.acceptedAt>=now);assert.equal(x.primary,false);
  const rows=await db.owner.query('SELECT * FROM scout_tracking.payloads');assert(!JSON.stringify(rows.rows).includes(M));assert(!JSON.stringify(await db.owner.query('SELECT * FROM scout_tracking.events')).includes(M));
 });
 await t.test('native persistent worker freezes unchanged Quick/1 decision, then baseline in a new worker',async()=>{
  const source={check:async(m,authorize)=>{assert.equal(m,M);await authorize();return {asset:asset(Date.now()),evidence:evidence(Date.now())};},quote:async(_i,authorize)=>{await authorize();return quote(Date.now());}};
  assert.equal((await tick({enabled:true,store:stores.worker,codec,source})).status,'committed');
  const view=await stores.reader.step('view',{owner});const r=view.rows.find(r=>r.id===first.id);assert.equal(r.payloads.filter(p=>p.kind==='decision').length,1);assert.equal(r.jobs.length,8);assert.equal(r.payloads.filter(p=>p.kind==='baseline').length,0);
  await db.crashRestart(); // separate server and fresh connections, no counters reset
  // Advance only the synthetic spacing fixture; never alter a recorded observation or job window.
  await new Promise(resolve=>setTimeout(resolve,2100));
  assert.equal((await tick({enabled:true,store:stores.worker,codec,source})).status,'committed');
  const out=decodeView(await stores.reader.step('view',{owner}),owner,codec);assert.equal(out.observations.find(x=>x.observationId===first.id).baseline.state,'observed');assert.equal(performance(out).primaryChecks,1);assert.equal(performance(out).repeatedChecksExcluded,2);
 });
 await t.test('atomic lease allows one claimant; null fences fail and per-job tickets cannot exceed reservation',async()=>{
  await new Promise(resolve=>setTimeout(resolve,2100));
  const cs=await Promise.all(Array.from({length:8},()=>stores.worker.step('claim',{attempt:randomUUID()}))),c=cs.find(c=>c.status==='claimed');assert(c);assert.equal(cs.filter(c=>c.status==='claimed').length,1);
  const a={job:c.job.id,attempt:c.job.attempt,fence:c.job.fence};assert.equal((await stores.worker.step('ticket',{job:a.job})).status,'fenced');
  for(let i=0;i<c.cost;i++)assert.equal((await stores.worker.step('ticket',a)).status,'ticket');assert.equal((await stores.worker.step('ticket',a)).status,'fenced');
  assert.equal((await stores.worker.step('fail',{...a,reason:'rate_limited',retryAfterSeconds:60})).status,'failed');assert.equal((await stores.worker.step('claim',{attempt:randomUUID()})).status,'rate_limited');
 });
 await t.test('immutable decisions, no source retry, bounded expiration and owner-scoped health',async()=>{
  await assert.rejects(db.owner.query("UPDATE scout_tracking.payloads SET sealed='x' WHERE kind='decision'"),/tracking_immutable/);
  const reader=await open('reader');try{await assert.rejects(reader.query("UPDATE scout_tracking.control SET credits=0"),/permission denied/);}finally{await reader.end();}
  const h=await stores.reader.step('health',{owner});assert(Number(h.credits)>0);assert(h.lastSource);assert(Number(h.missing)>=1);
 });
 await t.test('public projection roles cannot read private ledger; missing-field report fails closed',async()=>{
  const c=await open('reader',{user:'scout_discovery_writer_login'});try{await assert.rejects(c.query('SELECT * FROM scout_tracking.checks'),/permission denied/);await assert.rejects(c.query('SELECT scout_discovery.publish($1::text)',['{}']),/public_report_invalid/);}finally{await c.end();}
  const bounded=await open('reader',{user:'scout_discovery_writer_login'});try{await assert.rejects(bounded.query('SELECT scout_discovery.publish($1::text)',[JSON.stringify({version:'new-pairs/1',mode:'public-research',asOf:Date.now(),rows:Array(2501).fill({})})]),/public_report_bound/);}finally{await bounded.end();}
  const p=publicStore({role:'reader',open:()=>open('reader',{user:'scout_discovery_reader_login'}),verify:async c=>assert(plusEstablished(c))});await assert.rejects(p.read(),/public_store_unavailable|tracking_invalid/);
  const writer=publicStore({role:'writer',open:()=>open('reader',{user:'scout_discovery_writer_login'}),verify:async c=>assert(plusEstablished(c))}),journal=openPublic(':memory:',{id:'empty-synthetic-test',mode:'public-research'});
  try{const report=publicReport(journal);assert.equal(await writer.publish(report),true);const restored=await p.read();assert.equal(restored.genuineSampleCount,0);assert.equal(JSON.stringify(restored),JSON.stringify(report),'preserve the producer report, including C contract field order');assert.equal(readNewPairsReport(restored,Date.now()).genuineSampleCount,0);await assert.rejects(writer.publish({...report,ownerSubject:'private'}),/public_store_unavailable/);
   const asOf=Date.now(),race=await Promise.allSettled(['synthetic-A','synthetic-B'].map(coverage=>writer.publish({...report,asOf,coverage})));assert.equal(race.filter(x=>x.status==='fulfilled').length,1);assert.equal(race.filter(x=>x.status==='rejected').length,1);
  }finally{journal.close();}
 });
 await t.test('database outage fails closed, restart preserves credits/first-owner-mint identity',async()=>{
  const before=(await db.owner.query('SELECT credits FROM scout_tracking.control')).rows[0].credits;
  await db.outage();await assert.rejects(stores.reader.step('view',{owner}),/^Error: tracking_store_unavailable$/);await db.restore();
  assert.equal((await db.owner.query('SELECT credits FROM scout_tracking.control')).rows[0].credits,before);assert.equal((await stores.ingest.step('enqueue',input())).primary,false);
 });
 await t.test('acknowledged STOP survives restart; never produces a successful reservation',async()=>{
  assert.equal((await stores.stopper.step('stop')).status,'stopped');await db.crashRestart();assert.equal((await stores.worker.step('claim',{attempt:randomUUID()})).status,'stopped');
  await assert.rejects(db.owner.query('UPDATE scout_tracking.control SET stopped=false'),/tracking_monotonic/);
  assert.equal((await stores.ingest.step('enqueue',input())).background,'blocked');
 });
 }finally{await f.close();}
});
test('clock rollback from an otherwise active ledger commits permanent STOP before any reservation',async()=>{
 const f=await fixture();try{
  await f.db.owner.query("UPDATE scout_tracking.control SET enabled=true,source_enabled=true,source_expires=clock_timestamp()+interval '1 hour',last_clock=clock_timestamp()+interval '1 minute'");
  assert.equal((await f.stores.worker.step('claim',{attempt:randomUUID()})).status,'stopped');
  const c=(await f.db.owner.query('SELECT stopped,credits FROM scout_tracking.control')).rows[0];assert.deepEqual(c,{stopped:true,credits:'0'});
 }finally{await f.close();}
});
test('lost acknowledgements, retention after outage, quota and clock rollback never reset history',async t=>{
 const f=await fixture(),{db,stores}=f;
 try{
 await db.owner.query("UPDATE scout_tracking.control SET enabled=true,source_enabled=true,source_expires=clock_timestamp()+interval '1 hour',daily_limit=3");
 const i=input();await stores.ingest.step('enqueue',i);
 await t.test('strict quota reserves worst-case calls before network; no refunds',async()=>{
  const c=await stores.worker.step('claim',{attempt:randomUUID()});assert.equal(c.cost,3);assert.equal((await db.owner.query('SELECT credits FROM scout_tracking.control')).rows[0].credits,'3');
  const a={job:c.job.id,attempt:c.job.attempt,fence:c.job.fence};await stores.worker.step('fail',a);await stores.ingest.step('enqueue',input());await new Promise(resolve=>setTimeout(resolve,2100));assert.equal((await stores.worker.step('claim',{attempt:randomUUID()})).status,'budget');
 });
 await t.test('seven-day payload purge keeps identities, counters, failed attempts and immutable tombstones',async()=>{
  const old=input(); // only synthetic installation fixture writes timestamps; production roles cannot.
  await db.owner.query("INSERT INTO scout_tracking.checks VALUES($1,$2,$3,$4,clock_timestamp()-interval '8 days',false)",[old.id,owner,old.requestId,old.mintTag]);await db.owner.query("INSERT INTO scout_tracking.payloads(check_id,kind,sealed) VALUES($1,'input',$2)",[old.id,old.sealed]);
  await stores.worker.step('purge');assert.equal((await db.owner.query('SELECT count(*) n FROM scout_tracking.payloads WHERE check_id=$1',[old.id])).rows[0].n,'0');assert.equal((await db.owner.query('SELECT count(*) n FROM scout_tracking.tombstones WHERE check_id=$1',[old.id])).rows[0].n,'1');assert.equal((await stores.ingest.step('enqueue',input())).primary,false);
 });
 await t.test('expired in-flight lease after restart is uncertain/permanent STOP, never retried',async()=>{
  await db.owner.query('UPDATE scout_tracking.control SET daily_limit=120');const c=await stores.worker.step('claim',{attempt:randomUUID()});assert.equal(c.status,'claimed');
  await db.owner.query("UPDATE scout_tracking.jobs SET lease_until=clock_timestamp()-interval '1 second' WHERE id=$1",[c.job.id]);await db.crashRestart();
  assert.equal((await stores.worker.step('claim',{attempt:randomUUID()})).status,'stopped');const h=await stores.reader.step('health',{owner});assert.equal(Number(h.uncertain),1);
  assert.equal((await stores.worker.step('finish',{job:c.job.id,attempt:c.job.attempt,fence:c.job.fence,sealed:'a'.repeat(40)})).status,'stopped');
 });
 await t.test('clock rollback commits HOLD without authorizing a request or lowering the anchor',async()=>{
  await db.owner.query("UPDATE scout_tracking.control SET last_clock=clock_timestamp()+interval '1 minute'");const before=(await db.owner.query('SELECT credits,last_clock FROM scout_tracking.control')).rows[0];
  assert.equal((await stores.worker.step('claim',{attempt:randomUUID()})).status,'stopped');const after=(await db.owner.query('SELECT credits,last_clock,stopped FROM scout_tracking.control')).rows[0];assert.equal(after.credits,before.credits);assert.equal(+after.last_clock,+before.last_clock);assert.equal(after.stopped,true);
 });
 }finally{await f.close();}
});
