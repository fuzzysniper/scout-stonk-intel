import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm,readFile,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawn} from 'node:child_process';
import {RULE_HASH,STATES,HORIZONS,classify,validate,mint,dexRows,digest} from '../contract.mjs';
import {open,ingest,claim,complete,expire,stop,stopped,integrity} from '../journal.mjs';
import {checkpoint,restore} from '../checkpoint.mjs';
import {collectOnce} from '../collector.mjs';
import {report} from '../report.mjs';
import {read,endpoint,LIMITS} from '../source.mjs';
import {T,row,scan,identity,demo} from '../fixtures.mjs';
const fresh=()=>open(':memory:',{id:'test',mode:'synthetic'});
const quote=(n,at,patch={})=>row(n,{receivedAt:at,source:{provider:'synthetic',sourceAt:at,responseHash:digest({n,at})},...patch});
const observed=(db,id,at,rows)=>{assert.equal(claim(db,id,at).state,'reserved');return complete(db,id,{state:'ok',rows},at);};

test('exact Solana identities; zero not null; future/stale clocks and private lane rejected',()=>{
  assert.equal(mint(identity(1)),true);assert.equal(mint('1'.repeat(33)),false);assert.equal(mint('M'),false);
  assert.throws(()=>validate(row(1,{quoteMint:identity(1)}),T,'synthetic'));
  for(const patch of [{origin:'phone'},{phoneQuery:'private'},{priceUsd:-1},{marketCapUsd:NaN},{launchAt:T+1},{receivedAt:T+1},{source:{provider:'synthetic',sourceAt:T+1,responseHash:digest(1)}}])assert.throws(()=>validate(row(1,patch),T,'synthetic'));
  assert.equal(validate(row(1,{volume5mUsd:0,buys5m:0}),T,'synthetic').volume5mUsd,0);
  assert.throws(()=>validate(row(),T,'public-research'));
});
test('frozen experimental bands include boundaries, pregraduation, migrated, and prior big moves',()=>{
  for(const cap of [5000,500000])for(const age of [0,3600000])for(const stage of ['pre-graduation','migrated'])assert.equal(classify(row(1,{marketCapUsd:cap,launchAt:T-age,stage,change1h:900}),T).state,'QUICK FLIP CANDIDATE');
  for(const patch of [{marketCapUsd:4999},{marketCapUsd:500001},{launchAt:T-3600001}])assert.equal(classify(row(1,patch),T).state,'IGNORE');
  for(const patch of [{launchAt:null},{marketCapUsd:null},{liquidityUsd:null},{source:{sourceAt:null}},{source:{sourceAt:T-180001}}])assert.equal(classify(row(1,patch),T).state,'INSUFFICIENT EVIDENCE');
  assert.equal(classify(row(1,{buys5m:0,sells5m:0,volume5mUsd:0}),T).state,'WATCH');
  assert.equal(classify(row(1,{warnings:['suspected manipulation']}),T).state,'WATCH');
  assert.equal(classify(row(),T).recommendation,false);assert.equal(classify(row(),T).conviction,'withheld');
  assert.equal(STATES.includes('CONVICTION CANDIDATE'),true);
});
test('DEX adapter never substitutes FDV, pool age, source timestamps or migration status',()=>{
  const p={chainId:'solana',baseToken:{address:identity(1)},quoteToken:{address:identity(999)},pairAddress:identity(1001),pairCreatedAt:T-10000,fdv:10000,priceUsd:'1',volume:{m5:0},txns:{m5:{buys:0,sells:0}}};
  const [r]=dexRows([p],T,digest(p));assert.equal(r.marketCapUsd,null);assert.equal(r.launchAt,null);assert.equal(r.source.sourceAt,null);assert.equal(r.stage,'unknown');assert.equal(r.volume5mUsd,0);
  assert.equal(classify(r,T).state,'INSUFFICIENT EVIDENCE');
});
test('atomic immutable first decision; no migration re-enrollment, favorable backfill or post-quote baseline',()=>{
  const db=fresh();ingest(db,scan([row(1,{priceUsd:null}),row(2)]),T);const before=integrity(db);
  assert.equal(ingest(db,scan([row(1,{priceUsd:null}),row(2)]),T).duplicate,true);
  assert.throws(()=>ingest(db,scan([row(1,{priceUsd:10})]),T),/conflicting/);
  ingest(db,scan([quote(1,T+1000,{pool:identity(501),priceUsd:10})],T+1000),T+1000);
  const r=report(db,T+1000);assert.equal(r.rows.length,2);assert.equal(r.rows[0].baselineUsd,null);assert.equal(r.rows[0].row.pool,identity(1001));assert.equal(r.rows[0].ruleHash,RULE_HASH);
  assert.throws(()=>db.prepare('DELETE FROM decisions').run(),/immutable/);assert.notEqual(integrity(db).contentHash,before.contentHash);db.close();
});
test('multiple changing pools and conflicting records never select a favorable baseline',()=>{
  const db=fresh();ingest(db,scan([row(),row(1,{pool:identity(1002),priceUsd:10})]),T);
  const r=report(db,T).rows[0];assert.equal(r.state,'INSUFFICIENT EVIDENCE');assert.equal(r.baselineUsd,null);assert.equal(r.alternatives,2);db.close();
});
test('malformed scan fails atomically, including scan identity and first entries',()=>{
  const db=fresh();assert.throws(()=>ingest(db,scan([row(),row(2,{priceUsd:Infinity})]),T));assert.equal(report(db,T).rows.length,0);assert.equal(report(db,T).health.scans,0);db.close();
});
test('one durable attempt, fencing, zero retries, rate limit and hard non-resettable budgets',()=>{
  const db=fresh();assert.equal(claim(db,'first',T).state,'reserved');assert.equal(claim(db,'first',T).state,'already-attempted');assert.equal(claim(db,'second',T+1).state,'busy');
  assert.equal(claim(db,'second',T+12001).state,'uncertain');assert.equal(complete(db,'first',{state:'ok',rows:[]},T+12001).state,'uncertain');
  assert.equal(claim(db,'third',T+100000).state,'uncertain');assert.throws(()=>claim(db,'bad',T+100000,{limit:121}));db.close();
  const d=fresh();claim(d,'a',T,{limit:1});complete(d,'a',{state:'unavailable'},T);assert.equal(claim(d,'b',T+2000,{limit:1}).state,'budget-exhausted');d.close();
});
test('429 cooldown persists, failure consumes a slot, clock rollback commits permanent STOP',()=>{
  const db=fresh();claim(db,'a',T);complete(db,'a',{state:'rate-limited',retryAfterMs:120000},T);
  assert.equal(claim(db,'b',T+60000).state,'rate-limited');assert.equal(claim(db,'b',T+120000).state,'reserved');complete(db,'b',{state:'unavailable'},T+120000);
  assert.equal(claim(db,'c',T+1).state,'stopped');assert.equal(stopped(db),true);assert.equal(claim(db,'d',T+999999).state,'stopped');db.close();
  const d=fresh();ingest(d,scan([row()]),T);assert.equal(ingest(d,scan([row(2)],T-1),T-1).stopped,true);assert.equal(stopped(d),true);d.close();
});
test('horizon boundaries, late/source-old/wrong-pool receipts; missing cannot revive after rollback',()=>{
  const db=fresh();ingest(db,scan([row()]),T);
  observed(db,'wrong',T+60000,[quote(1,T+60000,{pool:identity(9999),priceUsd:2})]);
  observed(db,'old',T+62000,[quote(1,T+62000,{source:{provider:'synthetic',sourceAt:T,responseHash:digest(1)}})]);
  assert.equal(report(db,T+62000).rows[0].outcomes['1m'],undefined);
  observed(db,'edge',T+120000,[quote(1,T+120000,{priceUsd:2})]);assert.equal(report(db,T+120000).rows[0].outcomes['1m'].pct,100);
  expire(db,T+360001);assert.equal(report(db,T+360001).rows[0].outcomes['5m'].state,'missing');
  assert.equal(claim(db,'rollback',T+300000).state,'stopped');assert.equal(report(db,T+300000).rows[0].outcomes['5m'].state,'missing');db.close();
});
test('conflicting quotes never last-write-win, unavailable is not zero, genuinely zero liquidity retained',()=>{
  const db=fresh();ingest(db,scan([row(),row(2)]),T);observed(db,'a',T+60000,[quote(1,T+60000),quote(1,T+60000,{priceUsd:3}),quote(2,T+60000,{priceUsd:0.01,liquidityUsd:0})]);
  const r=report(db,T+60000);assert.equal(r.rows[0].outcomes['1m'].state,'conflict');assert.equal(r.rows[1].outcomes['1m'].pct,-99);assert.equal(r.rows[1].outcomes['1m'].liquidityUsd,0);db.close();
});
test('disappeared tokens, upper-band exits, overnight reversals stay in original denominators',()=>{
  const db=demo();const r=report(db,T+86460001);assert.equal(r.syntheticSampleCount,8);assert.equal(r.genuineSampleCount,0);
  const first=r.rows.find(x=>x.mint===identity(1));assert.ok(Math.abs(first.sampled.maxGainPct-220)<0.001);assert.ok(first.sampled.peakToTroughPct<-70);assert.equal(first.sampled.timeToSampledPeakMs,3600000);assert.equal(first.sampled.completeIntraperiodHigh,false);
  assert.equal(r.rows.find(x=>x.mint===identity(5)).outcomes['24h'].state,'missing');assert.equal(r.rows.find(x=>x.mint===identity(7)).state,'IGNORE');
  assert.equal(r.execution.netReturns,null);assert.equal(r.matchedControls.pairs,1);assert.equal(r.rows.find(x=>x.mint===identity(3)).baselineUsd,null);
  for(const h of Object.keys(HORIZONS)){const s=r.performance['QUICK FLIP CANDIDATE'][h];assert.equal(s.observed+s.missing+s.pending,s.total);}
  db.close();
});
test('controls are same-scan point-in-time, not selected by eventual winners, stage or quote mismatch',()=>{
  const db=fresh();ingest(db,scan([row(),row(2,{buys5m:5}),row(3,{buys5m:5,stage:'migrated'})]),T);
  const c=db.prepare('SELECT * FROM controls').get();assert.equal(c.control,identity(2));
  observed(db,'loss',T+60000,[quote(1,T+60000,{priceUsd:0.1}),quote(2,T+60000,{priceUsd:2})]);
  assert.equal(report(db,T+60000).matchedControls.horizons['1m'].medianSpreadPoints,-190);db.close();
});
test('serial finite collection commits decision with acknowledgement; default off and failure gates',async()=>{
  let now=T,calls=0,active=0,max=0;const db=fresh();
  const source=async(kind)=>{calls++;active++;max=Math.max(active,max);await Promise.resolve();active--;return kind==='profiles'?{state:'ok',rows:[],ids:[identity(1)]}:{state:'ok',rows:[quote(1,now)],at:now,rejected:0};};
  assert.equal((await collectOnce(db,{source})).state,'inactive');assert.equal(calls,0);
  const result=await collectOnce(db,{enabled:true,runId:'run-1',clock:()=>now,source,pause:async ms=>{now+=ms;}});
  assert.equal(result.state,'complete');assert.equal(calls,2);assert.equal(max,1);assert.equal(report(db,now).rows.length,1);
  assert.equal(db.prepare('SELECT count(*) n FROM finishes').get().n,2);assert.equal(report(db,now).rows[0].at,now);
  await collectOnce(db,{enabled:true,runId:'run-1',clock:()=>now,source});assert.equal(calls,2);stop(db,now,'test');await collectOnce(db,{enabled:true,runId:'run-2',clock:()=>now,source});assert.equal(calls,2);db.close();
});
test('source transport fixed targets, streaming bound, denied, malformed, 429 and no retries',async()=>{
  assert.throws(()=>endpoint('arbitrary',['https://elsewhere']));assert.throws(()=>endpoint('pairs',[identity(1),identity(1)]));assert.throws(()=>endpoint('profiles',[identity(1)]));
  for(const response of [new Response('{}',{status:503}),new Response('bad'),new Response('{}'),new Response('x'.repeat(LIMITS.maxBytes+1))]){
    let calls=0;const r=await read('profiles',[],{fetcher:async(url,opts)=>{calls++;assert.equal(new URL(url).hostname,'api.dexscreener.com');assert.equal(opts.redirect,'error');assert.equal(opts.method,'GET');return response;},clock:()=>T});assert.equal(r.state,'unavailable');assert.equal(calls,1);
  }
  assert.equal((await read('profiles',[],{fetcher:async()=>new Response('',{status:429,headers:{'Retry-After':'120'}})})).retryAfterMs,120000);
  assert.equal((await read('profiles',[],{fetcher:async()=>{throw Error('secret raw exception');}})).reason,'transport-or-contract');
  const ok=await read('profiles',[],{fetcher:async()=>Response.json([{chainId:'solana',tokenAddress:identity(1)}]),clock:()=>T});assert.deepEqual(ok.ids,[identity(1)]);
});
test('actual timeout aborts the only read without retry or exception-body disclosure',async()=>{
  let calls=0,aborted=false;
  const result=await read('profiles',[],{fetcher:async(_url,{signal})=>{calls++;return new Promise((_resolve,reject)=>{
    signal.addEventListener('abort',()=>{aborted=true;reject(Error('synthetic private exception must not escape'));},{once:true});
  });}});
  assert.equal(aborted,true);assert.equal(calls,1);assert.deepEqual(result,{state:'unavailable',reason:'transport-or-contract'});
});
test('normal next-job recovery continues frozen cohort and records due outcomes without resampling',async()=>{
  const dir=await mkdtemp(join(tmpdir(),'pairs-next-job-'));let db=open(join(dir,'job1.sqlite'),{id:'next-job',mode:'synthetic'});
  try{
    ingest(db,scan([row()]),T);const frozen=report(db,T).rows[0];
    const cp=await checkpoint(db,join(dir,'checkpoint.sqlite'),{sha:'b'.repeat(40),runId:'101',workflow:'new-pairs-reviewed-collector',branch:'main'});db.close();db=null;
    await restore(join(dir,'checkpoint.sqlite'),join(dir,'job2.sqlite'),{anchor:cp.anchor,verifyProvenance:async p=>p.runId==='101'});
    db=open(join(dir,'job2.sqlite'));observed(db,'job2-follow',T+60000,[quote(1,T+60000,{priceUsd:1.5})]);
    const after=report(db,T+60000).rows[0];assert.equal(after.at,frozen.at);assert.equal(after.firstReceiptHash,frozen.firstReceiptHash);assert.equal(after.state,frozen.state);assert.equal(after.outcomes['1m'].pct,50);
    ingest(db,scan([quote(1,T+61000,{pool:identity(2500),priceUsd:10})],T+61000),T+61000);
    assert.equal(report(db,T+61000).rows.length,1);assert.equal(report(db,T+61000).rows[0].baselineUsd,1);
  }finally{db?.close();await rm(dir,{recursive:true,force:true});}
});
test('real SQLite restart and concurrent processes: one durable reservation only',async()=>{
  const dir=await mkdtemp(join(tmpdir(),'pairs-concurrent-'));const path=join(dir,'j.sqlite');const db=open(path,{id:'restart',mode:'synthetic'});ingest(db,scan([row()]),T);db.close();
  const url=new URL('../journal.mjs',import.meta.url).href;
  const child=id=>new Promise((resolve,reject)=>{const p=spawn(process.execPath,['--input-type=module','-e',`import {open,claim} from ${JSON.stringify(url)};const d=open(${JSON.stringify(path)});console.log(JSON.stringify(claim(d,${JSON.stringify(id)},${T+60000})));d.close();`]);let out='';p.stdout.on('data',x=>out+=x);p.on('error',reject);p.on('exit',code=>code?reject(Error('child failed')):resolve(JSON.parse(out)));});
  try{const results=await Promise.all([child('job-a'),child('job-b')]);assert.equal(results.filter(r=>r.state==='reserved').length,1);assert.equal(results.filter(r=>r.state==='busy').length,1);
    const restarted=open(path);assert.equal(claim(restarted,'job-c',T+80000).state,'uncertain');assert.equal(report(restarted,T+80000).rows.length,1);restarted.close();
  }finally{await rm(dir,{recursive:true,force:true});}
});
test('cross-job backup/recovery requires independent current anchor; STOP, uncertain and history survive',async()=>{
  const dir=await mkdtemp(join(tmpdir(),'pairs-checkpoint-'));const db=open(join(dir,'live.sqlite'),{id:'recovery',mode:'synthetic'});
  const provenance={sha:'a'.repeat(40),runId:'123',workflow:'new-pairs-reviewed-collector',branch:'main'};
  try{
    ingest(db,scan([row()]),T);const old=await checkpoint(db,join(dir,'old.sqlite'),provenance);
    claim(db,'unacknowledged',T+60000);stop(db,T+60001,'operator');const latest=await checkpoint(db,join(dir,'latest.sqlite'),{...provenance,runId:'124'});
    await assert.rejects(restore(join(dir,'old.sqlite'),join(dir,'bad.sqlite'),{anchor:latest.anchor,verifyProvenance:async()=>true}),/stale/);
    await assert.rejects(restore(join(dir,'latest.sqlite'),join(dir,'bad.sqlite')),/anchor/);
    await assert.rejects(restore(join(dir,'latest.sqlite'),join(dir,'bad.sqlite'),{anchor:latest.anchor,verifyProvenance:async()=>false}),/untrusted/);
    assert.equal((await restore(join(dir,'latest.sqlite'),join(dir,'restored.sqlite'),{anchor:latest.anchor,verifyProvenance:async p=>p.runId==='124'})).activate,false);
    const restored=open(join(dir,'restored.sqlite'));assert.equal(stopped(restored),true);assert.equal(report(restored,T+70000).health.uncertain,1);assert.equal(integrity(restored).contentHash,integrity(db).contentHash);restored.close();
    assert.notEqual(old.anchor.manifestHash,latest.anchor.manifestHash);
    await writeFile(join(dir,'latest.sqlite'),Buffer.concat([await readFile(join(dir,'latest.sqlite')),Buffer.from('tamper')]));
    await assert.rejects(restore(join(dir,'latest.sqlite'),join(dir,'tamper.sqlite'),{anchor:latest.anchor,verifyProvenance:async()=>true}),/hash/);
  }finally{db.close();await rm(dir,{recursive:true,force:true});}
});
