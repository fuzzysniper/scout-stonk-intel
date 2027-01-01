// Disposable PostgreSQL 18 with synthetic data only. No hosted DSNs or environment credentials.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {setTimeout as wait} from 'node:timers/promises';
import {fixture} from './pg-fixture.mjs';
import {input,owner,codec,M,evidence} from './fixtures.mjs';
import {attest} from '../../lib/scout-genesis/store.mjs';
import {plusEstablished} from '../../lib/scout-tracking/native.mjs';
import {tick} from '../../lib/scout-genesis/worker.mjs';
const activate=db=>db.owner.query("UPDATE scout_genesis.control SET enabled=true,source_enabled=true,source_expires=clock_timestamp()+interval '2 days'");
async function ready(f,i){await f.stores.ingest.step('enqueue',i);await wait(5100);}
const lease=c=>({job:c.job.id,attempt:c.job.attempt,fence:c.job.fence});
test('PG18 installer/role/TLS/atomicity/idempotency and durable recovery',async t=>{
 const f=await fixture(),{db,stores,open}=f;
 try{
 await t.test('non-superuser installer, NOLOGIN groups, strict negotiated PLUS and exact functions',async()=>{
  assert.equal((await db.owner.query("SELECT rolsuper FROM pg_roles WHERE rolname='genesis_installer'")).rows[0].rolsuper,false);
  assert.equal((await db.owner.query("SELECT count(*) n FROM pg_roles WHERE rolname LIKE 'scout_genesis_%' AND rolname NOT LIKE '%_login' AND rolcanlogin")).rows[0].n,'0');
  const c=await open('reader');try{assert(plusEstablished(c));await attest(c,'reader','postgres');await assert.rejects(c.query('SELECT * FROM scout_genesis.payloads'),/permission denied/);await assert.rejects(c.query("SELECT scout_genesis.schedule(gen_random_uuid(),0,clock_timestamp())"),/permission denied/);await assert.rejects(c.query("SELECT scout_genesis.step('enqueue','{}')"),/genesis_role/);}finally{await c.end();}
  await assert.rejects(open('reader',{password:'SYNTHETIC_WRONG'}));await assert.rejects(open('reader',{ssl:{...f.config('reader').ssl,ca:undefined}}));
  assert.equal((await stores.ingest.step('enqueue',input())).status,'inactive');
 });
 await t.test('unexpected grant or extra function fails attestation',async()=>{
  await db.owner.query('GRANT SELECT ON scout_genesis.payloads TO scout_genesis_reader_login');await assert.rejects(stores.reader.step('health',{owner}));await db.owner.query('REVOKE SELECT ON scout_genesis.payloads FROM scout_genesis_reader_login');
  await db.owner.query('CREATE FUNCTION scout_genesis.extra() RETURNS int LANGUAGE sql AS $$SELECT 1$$');await assert.rejects(stores.reader.step('health',{owner}));await db.owner.query('DROP FUNCTION scout_genesis.extra()');
 });
 await activate(db);const i=input();
 await t.test('12 simultaneous retry admissions create one record; deliberate repeat is secondary',async()=>{
  const r=await Promise.all(Array.from({length:12},()=>stores.ingest.step('enqueue',i)));assert(r.every(x=>x.id===i.id));assert.equal(r.filter(x=>!x.duplicate).length,1);assert.equal((await stores.ingest.step('enqueue',input())).primary,false);assert.equal((await stores.ingest.step('enqueue',{...i,mintTag:'f'.repeat(64)})).status,'conflict');
  const v=await stores.reader.step('view',{owner});assert.equal(v.rows.length,2);assert.equal(v.rows[0].jobs.length,10);assert.equal((await stores.reader.step('view',{owner:'f'.repeat(64)})).rows.length,0);
  assert(!JSON.stringify((await db.owner.query('SELECT * FROM scout_genesis.payloads')).rows).includes(M));
 });
 await wait(5100);
 await t.test('concurrency has one lease per check and bounded aggregate; counters reserved atomically',async()=>{
  const r=await Promise.all(Array.from({length:8},()=>stores.worker.step('claim',{attempt:randomUUID()}))),claims=r.filter(c=>c.status==='claimed');assert.equal(claims.length,2);assert.equal(new Set(claims.map(c=>c.check.id)).size,2);
  assert.equal((await db.owner.query('SELECT credits FROM scout_genesis.control')).rows[0].credits,'16');
  for(const c of claims){assert.equal((await stores.worker.step('ticket',{job:c.job.id})).status,'fenced');await stores.worker.step('fail',{...lease(c),reason:'unavailable'});}
 });
 await t.test('runtime cannot mutate immutable snapshots, reset counters or cross schemas',async()=>{
  await assert.rejects(db.owner.query('UPDATE scout_genesis.checks SET primary_sample=false'),/genesis_immutable/);
  const c=await open('worker');try{await assert.rejects(c.query('UPDATE scout_genesis.control SET credits=0'),/permission denied/);await assert.rejects(c.query('SELECT * FROM scout_mint.policy'),/permission denied/);}finally{await c.end();}
  await assert.rejects(db.owner.query('UPDATE scout_genesis.control SET credits=0'),/genesis_monotonic/);
 });
 await t.test('event creates one bounded probe, no duplicate/replaced snapshots; real PG restart preserves it',async()=>{
  const n=await Promise.all(Array.from({length:5},()=>stores.worker.step('notify',{id:i.id})));assert(n.every(x=>x.status==='queued'));assert.equal((await db.owner.query("SELECT count(*) n FROM scout_genesis.jobs WHERE kind='e0/event'")).rows[0].n,'1');
  await db.crashRestart();assert.equal((await stores.reader.step('view',{owner})).rows.length,2);
  const r=await tick({enabled:true,store:stores.worker,codec,synthetic:true,source:{capture:async(_c,read)=>{await read('state');return evidence(Date.now());}},transport:{read:async()=>({synthetic:true})}});assert.equal(r.status,'committed');
  assert.equal((await db.owner.query('SELECT credits FROM scout_genesis.control')).rows[0].credits,'24');
 });
 await t.test('DB outage no memory fallback; authenticated STOP persists without resetting history',async()=>{
  await db.outage();await assert.rejects(stores.worker.step('claim',{attempt:randomUUID()}),/^Error: genesis_store_unavailable$/);await db.restore();
  assert.equal((await stores.stopper.step('stop')).status,'stopped');await db.crashRestart();assert.equal((await stores.worker.step('claim',{attempt:randomUUID()})).status,'stopped');assert.equal((await db.owner.query('SELECT credits FROM scout_genesis.control')).rows[0].credits,'24');await assert.rejects(db.owner.query('UPDATE scout_genesis.control SET stopped=false'),/genesis_monotonic/);
  const r=await stores.ingest.step('enqueue',input());assert.equal(r.status,'accepted');const v=await stores.reader.step('view',{owner});assert(v.rows.find(x=>x.id===r.id).jobs.every(j=>j.reason==='stopped'));
 });
 }finally{await f.close();}
});
test('real PG bounded budget, expiry, clock rollback, retention and uncertain restart',async t=>{
 const f=await fixture(),{db,stores}=f;
 try{
 await activate(db);await db.owner.query('UPDATE scout_genesis.control SET daily_limit=8');const i=input();await ready(f,i);
 const c=await stores.worker.step('claim',{attempt:randomUUID()}),a=lease(c);assert.equal(c.status,'claimed');
 await t.test('reserved quota cannot be refunded; global rate limiter and finite tickets',async()=>{
  assert.equal((await stores.worker.step('ticket',a)).status,'ticket');assert.equal((await stores.worker.step('ticket',a)).status,'rate_limited');await wait(270);assert.equal((await stores.worker.step('ticket',a)).status,'ticket');
  await stores.worker.step('fail',{...a,reason:'rate_limited',retryAfterSeconds:120});assert.equal((await stores.worker.step('claim',{attempt:randomUUID()})).status,'rate_limited');
  // Synthetic clock/setup fixture, never an allowed runtime operation.
  await db.owner.query('UPDATE scout_genesis.control SET backoff_until=NULL');await stores.worker.step('notify',{id:i.id});assert.equal((await stores.worker.step('claim',{attempt:randomUUID()})).status,'budget');
 });
 await t.test('purge removes private payloads, preserves first identities/counters/STOP tombstones',async()=>{
  const old=input();await db.owner.query("INSERT INTO scout_genesis.checks VALUES($1,$2,$3,$4,clock_timestamp()-interval '8 days',false)",[old.id,owner,old.requestId,old.mintTag]);await db.owner.query("INSERT INTO scout_genesis.payloads(check_id,kind,sealed) VALUES($1,'input',$2)",[old.id,old.sealed]);await stores.worker.step('purge');assert.equal((await db.owner.query('SELECT count(*) n FROM scout_genesis.payloads WHERE check_id=$1',[old.id])).rows[0].n,'0');assert.equal((await db.owner.query('SELECT count(*) n FROM scout_genesis.tombstones')).rows[0].n,'1');assert.equal((await stores.ingest.step('enqueue',input())).primary,false);
 });
 await t.test('late first receipt never replaced; deadline-expired jobs remain missing',async()=>{
  await db.owner.query("UPDATE scout_genesis.jobs SET deadline=clock_timestamp()-interval '1 second' WHERE kind='e0/15s'");await stores.worker.step('claim',{attempt:randomUUID()});assert(Number((await stores.reader.step('health',{owner})).missing)>=1);
 });
 await t.test('lost finish acknowledgment is not retried; expired lease commits permanent STOP',async()=>{
  await db.owner.query('UPDATE scout_genesis.control SET daily_limit=16000');const c=await stores.worker.step('claim',{attempt:randomUUID()});assert.equal(c.status,'claimed');await db.owner.query("UPDATE scout_genesis.jobs SET lease_until=clock_timestamp()-interval '1 second' WHERE id=$1",[c.job.id]);await db.crashRestart();assert.equal((await stores.worker.step('claim',{attempt:randomUUID()})).status,'stopped');assert.equal(Number((await stores.reader.step('health',{owner})).uncertain),1);assert.equal((await stores.worker.step('finish',{...lease(c)})).status,'stopped');
 });
 }finally{await f.close();}
});
test('clock rollback commits STOP instead of returning a reservation or authorizing I/O',async()=>{const f=await fixture();try{await activate(f.db);await f.db.owner.query("UPDATE scout_genesis.control SET last_clock=clock_timestamp()+interval '1 minute'");assert.equal((await f.stores.worker.step('claim',{attempt:randomUUID()})).status,'stopped');assert.deepEqual((await f.db.owner.query('SELECT credits,stopped FROM scout_genesis.control')).rows[0],{credits:'0',stopped:true});}finally{await f.close();}});
test('verified priced graduation creates one immutable episode; atomic full horizon and failure recovery',async t=>{
 const f=await fixture(),{db,stores}=f;
 try{
  await activate(db);const i=input();await ready(f,i);
  const source={capture:async(_ctx,read)=>{await read('state');return evidence(Date.now());}},transport={read:async()=>({synthetic:true})};
  assert.equal((await tick({enabled:true,store:stores.worker,codec,synthetic:true,source,transport})).status,'committed');
  await stores.worker.step('notify',{id:i.id});await wait(270);
  const initial=(await stores.reader.step('view',{owner})).rows[0];const first=codec.open(owner,i.id,'e0/initial',initial.payloads.find(p=>p.kind==='e0/initial').sealed);
  const {P,P2}=await import('./fixtures.mjs');
  source.capture=async(_ctx,read)=>{await read('state');const now=Date.now();return evidence(now,{pool:P2,stage:'POST_BOND',graduation:{mint:M,fromPool:P,toPool:P2,occurredAt:now-1,identityVerified:true,responseHash:'a'.repeat(64)}});};
  await t.test('graduation timestamps are actual receipt clocks, original episode and entry immutable',async()=>{
   assert.equal((await tick({enabled:true,store:stores.worker,codec,synthetic:true,source,transport})).status,'committed');
   const row=(await stores.reader.step('view',{owner})).rows[0];assert.equal(row.episodes.length,2);assert.equal(row.jobs.length,20);assert.equal(row.episodes[1].baseline_kind,'e0/event');assert(Date.parse(row.episodes[1].at)>first.receivedAt);
   assert.equal(row.payloads.find(p=>p.kind==='e0/initial').sealed,initial.payloads.find(p=>p.kind==='e0/initial').sealed);assert.equal((await stores.worker.step('notify',{id:i.id})).status,'ignored');await assert.rejects(db.owner.query('UPDATE scout_genesis.episodes SET at=clock_timestamp()'),/genesis_immutable/);
  });
  await t.test('worker HOLD survives restart even when prior completion committed',async()=>{assert.equal((await stores.worker.step('hold')).status,'stopped');await db.crashRestart();assert.equal((await stores.worker.step('claim',{attempt:randomUUID()})).status,'stopped');assert.equal((await stores.reader.step('view',{owner})).rows[0].episodes.length,2);});
 }finally{await f.close();}
});
test('eight one-use read tickets, immutable horizon offsets and hard lifetime limit',async()=>{
 const f=await fixture(),{db,stores}=f;try{
  await activate(db);const i=input();await ready(f,i);const v=(await stores.reader.step('view',{owner})).rows[0];const {HORIZONS,TOLERANCES}=await import('../../lib/scout-genesis/protocol.mjs');
  for(const [h,ms] of Object.entries(HORIZONS)){const j=v.jobs.find(x=>x.kind==='e0/'+h);assert.equal(Date.parse(j.due)-Date.parse(v.accepted_at),ms);assert.equal(Date.parse(j.deadline)-Date.parse(j.due),TOLERANCES[h]);}
  const c=await stores.worker.step('claim',{attempt:randomUUID()}),a=lease(c);assert.equal(c.status,'claimed');
  for(let n=0;n<8;n++){if(n)await wait(260);assert.equal((await stores.worker.step('ticket',a)).status,'ticket');}
  await wait(260);assert.equal((await stores.worker.step('ticket',a)).status,'fenced');await stores.worker.step('fail',{...a,reason:'unavailable'});
  await stores.worker.step('notify',{id:i.id});await db.owner.query('UPDATE scout_genesis.control SET credits=80000');assert.equal((await stores.worker.step('claim',{attempt:randomUUID()})).status,'budget');
  await assert.rejects(db.owner.query('UPDATE scout_genesis.control SET credits=80001'),/check constraint/);
 }finally{await f.close();}
});
test('bounded index, ten-record tracking and owner-isolated exact-id detail preserve all 500 metadata records',async()=>{
 const f=await fixture(),{db,stores}=f;try{
  // Pure synthetic LOAD fixture, not source acquisition or 500 independent research observations.
  const ids=[];for(let n=0;n<500;n++){const i=input();ids.push(i.id);await db.owner.query('INSERT INTO scout_genesis.checks VALUES($1,$2,$3,$4,clock_timestamp(),$5)',[i.id,owner,i.requestId,i.mintTag,n===0]);await db.owner.query("INSERT INTO scout_genesis.payloads(check_id,kind,sealed) VALUES($1,'input',$2)",[i.id,i.sealed]);}
  const idx=await stores.reader.step('index',{owner});assert.equal(idx.rows.length,500);assert.equal(idx.total,500);assert(idx.rows.every(r=>r.payloads===undefined&&r.sealed));
  const page=await stores.reader.step('view',{owner,limited:true});assert.equal(page.rows.length,10);assert.equal(page.total,500);
  const detail=await stores.reader.step('view',{owner,id:ids[0]});assert.equal(detail.rows.length,1);assert.equal(detail.rows[0].id,ids[0]);assert.equal((await stores.reader.step('view',{owner:'f'.repeat(64),id:ids[0]})).rows.length,0);
  const {indexView}=await import('../../lib/scout-genesis/report.mjs');const safe=indexView(idx,owner,codec);assert(Buffer.byteLength(JSON.stringify(safe))<2000000);assert.equal(safe.rows[0].mint,M);assert(!JSON.stringify(safe).includes('sealed'));
  console.log(JSON.stringify({demo:'SYNTHETIC_500_RECORD_INDEX',genuineN:0,indexBytes:Buffer.byteLength(JSON.stringify(safe)),fullTrackingPage:page.rows.length,isolatedDetail:true}));
 }finally{await f.close();}
});
