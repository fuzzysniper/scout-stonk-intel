import {test} from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {setTimeout as wait} from 'node:timers/promises';
import {tick} from '../../lib/scout-genesis/worker.mjs';
import {loadPinnedAdapter,createBridgeBinding} from '../../lib/scout-genesis/bridge/adapter.mjs';
import {codec,owner,input} from '../scout-genesis/fixtures.mjs';
import {rpcFixture,M,T,directory} from './fixtures.mjs';
process.env.NODE_ENV='test';const published=await loadPinnedAdapter(directory);
function store(){
 const i=input(),calls=[];return {calls,step:async(op,x)=>{
  calls.push({op,x});if(op==='claim')return {status:'claimed',owner,check:{id:i.id,accepted_at:new Date(T).toISOString()},payloads:[{kind:'input',sealed:i.sealed}],job:{id:1,attempt:randomUUID(),fence:1,kind:'e0/initial',due:new Date(T+5000).toISOString(),deadline:new Date(T+10000).toISOString(),lease_until:new Date(T+10000).toISOString()}};
  if(op==='ticket')return {status:'ticket',expires:new Date(T+10000).toISOString()};return {status:op==='fail'?'failed':'committed'};
 }};
}
const binding=request=>createBridgeBinding({published,enabled:true,synthetic:true,rights:'synthetic',clock:()=>T+6000,request});
test('late completion after timeout cannot write snapshot, retry, refund or replace entry',async()=>{
 const s=store();let reads=0;const b=binding(async()=>{reads++;await wait(60);return Response.json(rpcFixture(published));});
 const r=await tick({enabled:true,store:s,codec,...b,readTimeoutMs:10,synthetic:true,clock:()=>T+6000});assert.equal(r.status,'failed');assert.equal(r.reason,'timeout');await wait(80);
 assert.equal(reads,1);assert.equal(s.calls.filter(x=>x.op==='ticket').length,1);assert.equal(s.calls.filter(x=>x.op==='finish').length,0);assert.equal(s.calls.filter(x=>x.op==='fail').length,1);
});
test('RPC unavailable is a failed observation; no historical, cached or fixture fallback',async()=>{
 const s=store();let reads=0;const r=await tick({enabled:true,store:s,codec,...binding(async()=>{reads++;return new Response('',{status:503});}),synthetic:true,clock:()=>T+6000});assert.equal(r.status,'failed');assert.equal(reads,1);assert.equal(s.calls.filter(x=>x.op==='finish').length,0);
});
test('bounded profile retains worker STOP/ticket/no-refund and no hidden index calls',async()=>{
 const s=store();let reads=0;const b=binding(async plan=>{reads++;assert.equal(plan.method,'getMultipleAccounts');assert(Object.isFrozen(plan.params));assert(Object.isFrozen(plan.params[0]));assert(Object.isFrozen(plan.params[1]));assert.throws(()=>{plan.params[0][0]='SYNTHETIC_WRONG';});return Response.json(rpcFixture(published));});
 const r=await tick({enabled:true,store:s,codec,...b,synthetic:true,clock:()=>T+6000});assert.equal(r.status,'committed');assert.equal(reads,1);assert.deepEqual(s.calls.map(x=>x.op),['claim','ticket','finish']);
 const finish=s.calls.at(-1),id=s.calls[0];assert.equal(finish.x.graduation,false);assert.equal(typeof id.op,'string');
 for(const limit of [0,-1,7001,Infinity,NaN,'7000'])await assert.rejects(tick({enabled:true,store:s,codec,...b,readTimeoutMs:limit,synthetic:true,clock:()=>T+6000}),/timeout_bound/);
});
test('lease expiry still dominates read profile; no reads after denied ticket or permanent STOP',async()=>{
 for(const status of ['stopped','rate_limited','fenced']){
  const s=store(),original=s.step;let reads=0;s.step=async(op,x)=>op===(status==='stopped'?'claim':'ticket')?{status}:original(op,x);
  await tick({enabled:true,store:s,codec,...binding(async()=>{reads++;return Response.json(rpcFixture(published));}),synthetic:true,clock:()=>T+6000});assert.equal(reads,0);
 }
 const s=store();let reads=0;await tick({enabled:true,store:s,codec,...binding(async()=>{reads++;}),synthetic:true,clock:()=>T+10001});assert.equal(reads,0);
});
test('lost completion acknowledgment commits HOLD; bridge does not retry the source',async()=>{
 const s=store(),old=s.step;let reads=0;s.step=async(op,x)=>{if(op==='finish')throw Error('synthetic_lost_ack');return old(op,x);};
 const r=await tick({enabled:true,store:s,codec,...binding(async()=>{reads++;return Response.json(rpcFixture(published));}),synthetic:true,clock:()=>T+6000});assert.equal(r.status,'uncertain');assert.equal(reads,1);assert.equal(s.calls.at(-1).op,'hold');
});
test('reader cancelled on abort; streamed size overflow and null data never enter storage',async()=>{
 for(const type of ['hanging','oversize','empty']){
  let cancelled=false;const abort=new AbortController();const b=binding(async()=>new Response(new ReadableStream({start(c){if(type==='oversize')c.enqueue(new Uint8Array(262145));else if(type==='empty')c.close();},cancel(){cancelled=true;}})));
  const result=b.transport.read('state',{mint:M,signal:abort.signal});if(type==='hanging')setTimeout(()=>abort.abort(),10);await assert.rejects(result);if(type!=='empty')assert.equal(cancelled,true);
 }
});
test('ordinary worker retains 750ms default; explicit slow profile cannot outlive SQL ticket',async()=>{
 for(const shortTicket of [false,true]){
  const s=store(),original=s.step;let reads=0,aborted=false;
  if(shortTicket)s.step=async(op,x)=>op==='ticket'?{status:'ticket',expires:new Date(T+6200).toISOString()}:original(op,x);
  const b=binding(async(_plan,signal)=>{reads++;try{await wait(850,undefined,{signal});return Response.json(rpcFixture(published));}finally{aborted=signal.aborted;}});
  const r=await tick({enabled:true,store:s,codec,...b,...(!shortTicket?{readTimeoutMs:undefined}:{}),synthetic:true,clock:()=>T+6000});
  assert.equal(r.status,'failed');assert.equal(r.reason,'timeout');assert.equal(reads,1);assert.equal(aborted,true);
  assert.equal(s.calls.filter(x=>x.op==='finish').length,0);assert.equal(s.calls.filter(x=>x.op==='fail').length,1);
 }
});
