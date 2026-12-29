import test from 'node:test';
import assert from 'node:assert/strict';
import { createService } from '../engine.mjs';
import { createProvider } from '../provider.mjs';
import { createApi, previewConfig } from '../api.mjs';
import { sharedAdmission } from '../admission.mjs';
import { LIMITS, RPC, DONATE } from '../policy.mjs';
import { TIME, FREENET, fakeFetch, fixture, request, environment } from './fixtures.mjs';
const allow = async () => true;
const collect = f => createProvider({fetchImpl:f,now:()=>TIME})(FREENET,new AbortController().signal);
test('SYNTHETIC Freenet: original decoder, five fixed calls, independent attribution and clocks',async()=>{
  const f=fakeFetch(),s=createService({fetchImpl:f.fn,now:()=>TIME,admit:allow}),r=await s.lookup(FREENET);
  assert.equal(r.status,'available');assert.equal(r.data.blockchain.slot,123456);assert.equal(r.requestCount,5);
  assert.equal(r.data.donate.reportedNetSettledUsd,'1.234567');assert.equal(r.data.donate.bankReceiptVerified,false);
  assert.equal(r.data.blockchain.relay.distributedSolCounter,'0.000999999');assert.equal(r.sources.donate.sourceTime,null);
  assert.ok(r.receipts.every(x=>/^[a-f0-9]{64}$/.test(x.responseSha256)));
  assert.equal(f.calls.filter(x=>x.url===RPC).length,3);assert.equal(f.calls.filter(x=>x.url.startsWith(DONATE)).length,2);
  for(const x of f.calls){assert.equal(x.options.redirect,'error');assert.equal(x.options.credentials,'omit');assert.ok(x.options.signal);}
  assert.deepEqual(f.calls.filter(x=>x.request).map(x=>x.request.method).sort(),['getBlockTime','getMinimumBalanceForRentExemption','getMultipleAccounts']);
  assert.equal(f.calls.find(x=>x.op==='accounts').request.params[1].commitment,'finalized');
});
for(const bad of ['FREENET','0'.repeat(44),'1'.repeat(31),'1'.repeat(33),FREENET+' ',FREENET+'?url=https://evil.invalid',null])
test('invalid CA rejects before admission or transport '+String(bad),async()=>{
  const f=fakeFetch();let admissions=0;const s=createService({fetchImpl:f.fn,admit:async()=>{admissions++;return true}});
  await assert.rejects(s.lookup(bad),/INVALID_MINT/);assert.equal(admissions,0);assert.equal(f.calls.length,0);
});
test('coalesces simultaneous same-mint requests and caches without renewing receipt clocks',async()=>{
  let now=TIME;const f=fakeFetch(),s=createService({fetchImpl:f.fn,now:()=>now,admit:allow});
  const rs=await Promise.all([s.lookup(FREENET),s.lookup(FREENET),s.lookup(FREENET)]);
  assert.equal(f.calls.length,5);assert.deepEqual(rs.map(r=>r.cache.state),['miss','coalesced','coalesced']);
  now+=1000;const cached=await s.lookup(FREENET);assert.equal(cached.cache.state,'hit');assert.equal(cached.cache.ageMs,1000);
  assert.equal(cached.fetchedAt,rs[0].fetchedAt);assert.equal(cached.expiresAt,rs[0].expiresAt);assert.deepEqual(cached.receipts,rs[0].receipts);
  now+=30000;assert.equal((await s.lookup(FREENET)).cache.state,'miss');assert.equal(f.calls.length,10);
});
test('expired evidence is never historical fallback on error',async()=>{
  let now=TIME,bad=false;const f=fakeFetch({override:op=>bad&&op==='accounts'?new Response('',{status:503}):undefined});
  const s=createService({fetchImpl:f.fn,now:()=>now,admit:allow});assert.equal((await s.lookup(FREENET)).status,'available');
  now+=30000;bad=true;const r=await s.lookup(FREENET);assert.equal(r.status,'unavailable');assert.equal(r.data,null);
});
test('stale chain clock and unavailable processor clock never get refreshed by retrieval',async()=>{
  const data=fixture();data.blockTime=TIME/1000-121;const f=fakeFetch({data});
  const r=await createService({fetchImpl:f.fn,now:()=>TIME,admit:allow}).lookup(FREENET);
  assert.equal(r.sources.blockchain.state,'stale');assert.equal(r.sources.donate.freshness,'provider_state_clock_unavailable');
});
for(const op of ['coin','charity','rent','blockTime'])test('independent optional failure '+op,async()=>{
  const f=fakeFetch({override:x=>x===op?new Response('PRIVATE_RESPONSE',{status:503}):undefined});
  const r=await createService({fetchImpl:f.fn,now:()=>TIME,admit:allow}).lookup(FREENET);
  assert.equal(r.status,'partial');assert.ok(r.data.blockchain.recipients.length);assert.ok(r.receipts.some(x=>x.operation===op&&x.reason==='HTTP_ERROR'));
  assert.doesNotMatch(JSON.stringify(r),/PRIVATE_RESPONSE/);
});
test('RPC outage retains independent Donate receipt without claiming chain identity',async()=>{
  const f=fakeFetch({override:op=>op==='accounts'?new Response('',{status:503}):undefined});const r=await collect(f.fn);
  assert.equal(r.data,null);assert.equal(r.receipts.find(x=>x.operation==='coin').state,'received');
  assert.equal(r.receipts.some(x=>x.operation==='blockTime'),false);
});
test('Donate identity mismatch cannot add an arbitrary account or charity request',async()=>{
  const data=fixture();data.coin.address='11111111111111111111111111111111';const f=fakeFetch({data}),r=await collect(f.fn);
  assert.equal(r.receipts[0].reason,'IDENTITY_MISMATCH');assert.equal(f.calls.find(x=>x.op==='accounts').request.params[0].length,6);
  assert.ok(!f.calls.some(x=>x.op==='charity'));assert.ok(r.data.blockchain);
});
for(const [name,make,reason] of [
  ['denied',()=>new Response('SECRET',{status:403}),'DENIED'],
  ['429',()=>new Response('',{status:429,headers:{'retry-after':'120'}}),'RATE_LIMITED'],
  ['wrong MIME',()=>new Response('{}',{headers:{'content-type':'text/html'}}),'MALFORMED'],
  ['duplicate JSON',()=>new Response('{"a":1,"a":2}',{headers:{'content-type':'application/json'}}),'MALFORMED'],
  ['oversize',()=>new Response(' '.repeat(LIMITS.maxBytes+1),{headers:{'content-type':'application/json'}}),'TOO_LARGE'],
  ['oversize declared',()=>new Response('{}',{headers:{'content-type':'application/json','content-length':'9999999'}}),'TOO_LARGE'],
  ['wrong RPC ID',()=>new Response('{"jsonrpc":"2.0","id":"wrong","result":{}}',{headers:{'content-type':'application/json'}}),'MALFORMED'],
  ['RPC error',()=>new Response('{"jsonrpc":"2.0","id":"accounts","error":{"message":"SECRET"}}',{headers:{'content-type':'application/json'}}),'RPC_ERROR'],
])test('bounded transport rejects '+name,async()=>{
  const f=fakeFetch({override:op=>op==='accounts'?make():undefined}),r=await collect(f.fn);
  assert.equal(r.receipts.find(x=>x.operation==='accounts').reason,reason);assert.equal(r.data,null);
  assert.equal(f.calls.filter(x=>x.op==='accounts').length,1);assert.doesNotMatch(JSON.stringify(r),/SECRET/);
});
test('exception redaction and no retry/fallback URL',async()=>{
  const f=fakeFetch({override:()=>{throw Error('https://secret.invalid/?api-key=PRIVATE')}}),r=await collect(f.fn);
  assert.equal(r.data,null);assert.doesNotMatch(JSON.stringify(r),/secret|PRIVATE/);assert.ok(f.calls.every(c=>c.url===RPC||c.url.startsWith(DONATE)));
});
test('429 Retry-After honored locally, missing delay holds indefinitely, unaffected source remains independent',async()=>{
  let now=TIME;const f=fakeFetch({override:op=>op==='coin'?new Response('',{status:429,headers:{'retry-after':'120'}}):undefined});
  const s=createService({fetchImpl:f.fn,now:()=>now,admit:allow});await s.lookup(FREENET);now+=61000;await s.lookup(FREENET);
  assert.equal(f.calls.filter(x=>x.op==='coin').length,1);assert.equal(f.calls.filter(x=>x.op==='accounts').length,2);
});
test('timeout aborts stuck provider and still obtains independent chain result',async t=>{
  t.mock.timers.enable({apis:['setTimeout']});let aborted=false;
  const f=fakeFetch({override:(op,_calls,o)=>op==='coin'?new Promise((_,reject)=>o.signal.addEventListener('abort',()=>{aborted=true;reject(Error('private timeout'))})):undefined});
  const work=collect(f.fn);await Promise.resolve();t.mock.timers.tick(2001);const r=await work;
  assert.equal(aborted,true);assert.equal(r.receipts[0].reason,'TIMEOUT');assert.ok(r.data.blockchain);
});
test('shared denial and uncertainty are fail-closed; process limiter is not substituted',async()=>{
  for(const admit of [async()=>false,async()=>({allowed:true}),async()=>{throw Error('PRIVATE')}]){
    const f=fakeFetch();await assert.rejects(createService({fetchImpl:f.fn,admit}).lookup(FREENET),/SHARED_ADMISSION_DENIED/);assert.equal(f.calls.length,0);
  }
});
test('local request cap includes cache hits; no unlimited coalesced amplification',async()=>{
  const f=fakeFetch(),s=createService({fetchImpl:f.fn,now:()=>TIME,admit:allow});
  for(let i=0;i<6;i++)await s.lookup(FREENET);await assert.rejects(s.lookup(FREENET),/LOCAL_RATE_LIMIT/);assert.equal(f.calls.length,5);
});
test('clock rollback holds even cached evidence and never revives',async()=>{
  let now=TIME;const f=fakeFetch(),s=createService({fetchImpl:f.fn,now:()=>now,admit:allow});await s.lookup(FREENET);
  now--;await assert.rejects(s.lookup(FREENET),/CLOCK_HOLD/);now+=10000;await assert.rejects(s.lookup(FREENET),/CLOCK_HOLD/);
});
test('default/production/mismatched/expired configuration stays source-OFF before admission',async()=>{
  const base=environment();assert.equal(previewConfig(base).ready,true);assert.equal(previewConfig({}).ready,false);
  for(const key of Object.keys(base)){const e={...base};delete e[key];assert.equal(previewConfig(e).ready,false,key);}
  for(const e of [{...base,VERCEL_ENV:'production'},{...base,CREATOR_FEES_APPROVED_SHA:'b'.repeat(40)},
    {...base,CREATOR_FEES_APPROVED_UNTIL:new Date(TIME+3600000).toISOString()}])assert.equal(previewConfig(e).ready,false);
  let calls=0;const api=createApi({service:{lookup:()=>{calls++}},config:previewConfig(base),now:()=>TIME+60000});
  assert.equal((await api(request())).status,503);assert.equal(calls,0);
});
test('API requires exact origin, explicit action and one exact CA; never accepts a provider URL',async()=>{
  const f=fakeFetch(),api=createApi({service:createService({fetchImpl:f.fn,now:()=>TIME,admit:allow}),config:previewConfig(environment()),now:()=>TIME});
  assert.equal((await api(request(FREENET,{origin:'https://evil.invalid'}))).status,403);
  assert.equal((await api(request(FREENET,{'x-scout-lookup':'0'}))).status,403);
  assert.equal((await api(request(FREENET,{'sec-fetch-site':'cross-site'}))).status,403);
  assert.equal((await api(request(FREENET+'&url=bad'))).status,400);
  const post = await api(new Request(request(),{method:'POST'})); assert.equal(post.status,405);
  const r=await api(request());assert.equal(r.status,200);assert.equal(r.headers.get('cache-control'),'private, no-store');
  assert.equal(r.headers.get('access-control-allow-origin'),null);
  const browserGet=request();browserGet.headers.delete('origin');assert.equal((await api(browserGet)).status,200);
});
for(const result of [undefined,{rateLimited:true},{rateLimited:false,error:'not-found'},{rateLimited:false,error:undefined},{rateLimited:false,extra:true}])
test('SDK missing/ambiguous rule never authorizes '+JSON.stringify(result),async()=>{
  assert.equal(await sharedAdmission(request(),{env:environment(),check:async()=>result}),false);
});
test('shared SDK pins verified host, global bucket, timeout and rejects development shortcut',async()=>{
  const env=environment();let called=0;
  const check=async(id,o)=>{called++;assert.equal(id,'creator-fees-private-six-per-minute');assert.equal(o.headers.get('host'),env.VERCEL_URL);
    assert.equal(o.rateLimitKey,'creator-fees-private-beta-v1-global');assert.equal(o.timeout,1000);return {rateLimited:false}};
  assert.equal(await sharedAdmission(request(),{env,check}),true);
  assert.equal(await sharedAdmission(request(),{env:{...env,NODE_ENV:'development'},check}),false);
  assert.equal(await sharedAdmission(request(),{env:{...env,PUBLIC_VERCEL_FIREWALL_PATH_PREFIX:'/escape'},check}),false);
  assert.equal(await sharedAdmission(request(FREENET,{host:'evil.invalid'}),{env,check}),false);assert.equal(called,1);
});
