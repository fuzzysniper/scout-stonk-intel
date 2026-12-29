import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createService } from '../engine.mjs';
import { createProvider } from '../provider.mjs';
import { sharedAdmission } from '../admission.mjs';
import { fixture, fakeFetch, FREENET, TIME, environment, request } from './fixtures.mjs';
import { WSOL } from '../../contract.mjs';
const allow=async()=>true;
test('no A/C/REVIVAL/legacy edits; only service, its CI and precise suppression',()=>{
 const base='ba60261a694d3b36499399ff1dc95683b09e5adf';
 const files=execFileSync('git',['diff','--name-only',base],{encoding:'utf8'}).trim().split('\n').filter(Boolean);
 assert.ok(files.every(p=>p.startsWith('experiments/creator-fees/service/')||['vercel.json','.github/workflows/creator-fees-service.yml'].includes(p)),files.join('\n'));
 const originals=execFileSync('git',['ls-tree','-r','--name-only',base,'experiments/creator-fees'],{encoding:'utf8'}).trim().split('\n');
 for(const p of originals) assert.deepEqual(readFileSync(new URL('../../../../'+p,import.meta.url)),execFileSync('git',['show',base+':'+p]),p);
 const before=JSON.parse(execFileSync('git',['show',base+':vercel.json'],{encoding:'utf8'}));
 const after=JSON.parse(readFileSync(new URL('../../../../vercel.json',import.meta.url),'utf8'));
 assert.equal(after.git.deploymentEnabled['service/creator-fees-private-beta'],false);delete after.git.deploymentEnabled['service/creator-fees-private-beta'];assert.deepEqual(after,before);
});
test('no historical fallback or arbitrary transport in service implementation',()=>{
 for(const f of readdirSync(new URL('../',import.meta.url)).filter(x=>x.endsWith('.mjs')&&!['build.mjs','probe.mjs'].includes(x))){
  const s=readFileSync(new URL('../'+f,import.meta.url),'utf8');
  assert.doesNotMatch(s,/import.*fixtures|\.Connection\b|sendTransaction|signTransaction|privateKey|HELIUS|DATABASE_URL|setInterval/);
 }
});
test('two distinct lookups maximum; third is refused before source I/O',async()=>{
 let release;const held=new Promise(r=>release=r);
 const f=fakeFetch({override:async op=>{if(op==='coin')await held;}}),s=createService({fetchImpl:f.fn,now:()=>TIME,admit:allow});
 const a=s.lookup(FREENET),b=s.lookup(WSOL);await Promise.resolve();await Promise.resolve();
 await assert.rejects(s.lookup('11111111111111111111111111111111'),/CAPACITY/);
 assert.equal(f.calls.length,2);release();await Promise.all([a,b]);
});
test('missing Retry-After creates local source hold, not an invented short retry',async()=>{
 let now=TIME;const f=fakeFetch({override:op=>op==='coin'?new Response('',{status:429}):undefined});
 const s=createService({fetchImpl:f.fn,now:()=>now,admit:allow});await s.lookup(FREENET);now+=86400000;
 const r=await s.lookup(FREENET);assert.equal(f.calls.filter(x=>x.op==='coin').length,1);assert.equal(r.receipts[0].reason,'RATE_LIMITED');
});
for(const bad of [Number.MAX_SAFE_INTEGER,0,-1,'123',TIME/1000+1])test('malformed/future block time does not erase independent decoded chain facts '+bad,async()=>{
 const d=fixture();d.blockTime=bad;const f=fakeFetch({data:d}),r=await createService({fetchImpl:f.fn,now:()=>TIME,admit:allow}).lookup(FREENET);
 assert.equal(r.status,'partial');assert.equal(r.sources.blockchain.state,'freshness_unknown');assert.equal(r.data.blockchain.slot,123456);
 assert.equal(r.receipts.find(x=>x.operation==='blockTime').reason,'MALFORMED');
});
test('body streaming deadline aborts slow JSON, rather than waiting indefinitely',async t=>{
 t.mock.timers.enable({apis:['setTimeout']});let canceled=false;
 const f=fakeFetch({override:op=>op==='coin'?new Response(new ReadableStream({start(c){c.enqueue(new TextEncoder().encode('{'));},cancel(){canceled=true;}}),{headers:{'content-type':'application/json'}}):undefined});
 const work=createProvider({fetchImpl:f.fn,now:()=>TIME})(FREENET,new AbortController().signal);
 for(let i=0;i<8;i++)await Promise.resolve();t.mock.timers.tick(2001);const r=await work;
 assert.equal(r.receipts[0].reason,'TIMEOUT');assert.equal(canceled,true);assert.ok(r.data.blockchain);
});
test('real pinned firewall SDK: 404/403/redirect/timeout fail closed, 204 only succeeds',async()=>{
 const originalFetch=globalThis.fetch,old=process.env.NODE_ENV;process.env.NODE_ENV='production';
 const {checkRateLimit}=await import('@vercel/firewall');let calls=0;
 try{
  for(const [status,allowed] of [[404,false],[403,false],[429,false],[302,false],[500,false],[204,true]]){
   globalThis.fetch=async(url,options)=>{calls++;assert.equal(new URL(url).host,'synthetic-private.vercel.app');assert.equal(options.redirect,'manual');assert.ok(options.signal);return new Response(null,{status});};
   assert.equal(await sharedAdmission(request(),{env:environment(),check:checkRateLimit}),allowed);
  }
  globalThis.fetch=async()=>{throw Error('SYNTHETIC secret must never escape');};
  assert.equal(await sharedAdmission(request(),{env:environment(),check:checkRateLimit}),false);assert.equal(calls,6);
 }finally{globalThis.fetch=originalFetch;if(old===undefined)delete process.env.NODE_ENV;else process.env.NODE_ENV=old;}
});
test('genuine standalone function package imports and denies while OFF without any network',async()=>{
 const old=globalThis.fetch;let calls=0;globalThis.fetch=async()=>{calls++;throw Error('NO NETWORK')};
 try{
  const {default:handler}=await import('../.vercel/output/functions/api/creator-fees.func/live/index.mjs');
  let status,body;await handler({url:'/api/creator-fees?mint='+FREENET,method:'GET',headers:{}},{writeHead(s){status=s},end(b){body=b}});
  assert.equal(status,503);assert.equal(JSON.parse(body).error,'SOURCE_OFF');assert.equal(calls,0);
 }finally{globalThis.fetch=old;}
});
test('expiry during admission cannot begin source reads',async()=>{
 let now=TIME;const f=fakeFetch(),s=createService({fetchImpl:f.fn,now:()=>now,admit:async()=>{now+=1000;return true;}});
 await assert.rejects(s.lookup(FREENET,null,{deadline:TIME+1000}),/APPROVAL_EXPIRED/);assert.equal(f.calls.length,0);
});
test('source chain cannot start another operation after absolute approval deadline',async()=>{
 let now=TIME;const f=fakeFetch({override:op=>{if(op==='coin')now+=1000;}});
 const r=await createProvider({fetchImpl:f.fn,now:()=>now})(FREENET,new AbortController().signal,TIME+1000);
 assert.equal(f.calls.length,1);assert.equal(r.data,null);assert.ok(r.receipts.filter(x=>x.operation!=='coin').every(x=>x.reason==='TIMEOUT'));
});
