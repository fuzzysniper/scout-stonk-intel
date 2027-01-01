import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,cpSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {loadPinnedAdapter,createBridgeBinding,normalizeGenesis,ADAPTER_PIN,READ_TIMEOUT_MS} from '../../lib/scout-genesis/bridge/adapter.mjs';
import {venueRecords} from '../../lib/scout-genesis/bridge/evidence.mjs';
import {HORIZONS,TOLERANCES} from '../../lib/scout-genesis/protocol.mjs';
import {entries,exitOutcome} from '../../lib/scout-genesis/economics.mjs';
import {rpcFixture,M,P,T,directory} from './fixtures.mjs';
process.env.NODE_ENV='test';
assert(directory,'SCOUT_GENESIS_A must point to the exact archived, locked A checkout');
const published=await loadPinnedAdapter(directory);
const capture=async(changes={},options={})=>{
 let clock=options.due??T+5000,calls=0;const raw=JSON.stringify(rpcFixture(published,changes));
 const binding=createBridgeBinding({published,enabled:true,synthetic:true,rights:'synthetic',clock:()=>clock,request:async(plan,signal)=>{calls++;assert.equal(plan.method,'getMultipleAccounts');assert.deepEqual(plan.params,[published.protocol.pumpKeys(M).addresses,{encoding:'base64',commitment:'finalized'}]);assert(!signal.aborted);clock=options.at??T+6000;return new Response(raw,{status:200});}});
 const context={mint:M,previous:[],kind:'e0/initial',dueAt:options.due??T+5000,deadline:options.deadline??T+10000};
 const e=await binding.source.capture(context,key=>binding.transport.read(key,{mint:M,signal:new AbortController().signal}));
 return {e,calls,raw,binding};
};
test('actual published adapter and transitive files pinned; source OFF, no caller pin override',async()=>{
 assert.equal(ADAPTER_PIN.commit,'f40ccb5cd4673841b481555b9e43eaed6982abdf');assert.equal(ADAPTER_PIN.sourceEnabled,false);assert.equal(READ_TIMEOUT_MS,4500);
 const dir=mkdtempSync(join(tmpdir(),'genesis-pin-'));try{for(const f of Object.keys(ADAPTER_PIN.files))cpSync(join(directory,f),join(dir,f));writeFileSync(join(dir,'adapter.mjs'),'// synthetic tamper');await assert.rejects(loadPinnedAdapter(dir),/source_pin/);}finally{rmSync(dir,{recursive:true,force:true});}
 assert.throws(()=>createBridgeBinding({published:{...published}}),/pinned_decoder/);
});
test('actual A observe(details=false) matches bridge genesis/1 decoding, with network mocked',async()=>{
 const old=globalThis.fetch;let calls=0;const raw=JSON.stringify(rpcFixture(published)),start=Date.now();
 globalThis.fetch=async(url,options)=>{calls++;assert.equal(url,'https://api.mainnet-beta.solana.com');const body=JSON.parse(options.body);assert.equal(body.method,'getMultipleAccounts');assert.equal(body.params[1].commitment,'finalized');return new Response(raw);};
 let a;try{a=await published.adapter.observe(M,{details:false});}finally{globalThis.fetch=old;}
 assert.equal(calls,1);assert.equal(a.version,'genesis/1');assert.equal(a.sourceAt,null);assert.equal(a.priceVerified,false);
 const e=normalizeGenesis(a,{published,mint:M,startedAt:start,receivedAt:a.receivedAt,now:Date.now(),due:start,deadline:start+10000,synthetic:true,rights:'synthetic'}),b=(await capture()).e;
 for(const k of ['mint','stage','pool','quoteMint','priceUsd','priceVerified','sourceAt'])assert.equal(e[k],b[k]);assert.equal(e.adapterEvidence.responseHash,createHash('sha256').update(raw).digest('hex'));assert.equal(e.adapterEvidence.reserveMarkSol,a.priceSol);
});
for(const stage of ['PRE_BOND','MIGRATING','POST_BOND'])test('actual A pure decoder and exact '+stage+' identity, costs remain unknown',async()=>{
 const {e,calls}=await capture({stage});assert.equal(calls,1);assert.equal(e.stage,stage);assert.equal(e.adapterEvidence.slot,200);assert.equal(e.sourceAt,null);assert.equal(e.priceUsd,null);assert.equal(e.priceVerified,false);assert.equal(e.adapterEvidence.economics,'unavailable');assert.deepEqual(e.quotes,[]);assert.equal(entries(e,T)[0].state,'entry_unavailable');assert.equal(exitOutcome(entries(e,T)[0],e).netReturn,null);assert(Object.isFrozen(e.adapterEvidence.accounts[0]));
});
async function aValue(){const old=globalThis.fetch;globalThis.fetch=async()=>Response.json(rpcFixture(published));try{return await published.adapter.observe(M,{details:false});}finally{globalThis.fetch=old;}}
for(const [name,mutate] of Object.entries({
 wrongMint:a=>a.mint=P,wrongSnapshotMint:a=>a.snapshot.mint=P,wrongCurve:a=>a.snapshot.curve=P,wrongPool:a=>a.pool=P,wrongQuote:a=>a.quoteMint=P,wrongSnapshotQuote:a=>a.snapshot.quote=P,aliasQuote:a=>a.quoteMint='SOL',wrongStage:a=>a.stage='POST_BOND',
 missingHash:a=>a.snapshot.proof.responseSha256=null,conflictingHash:a=>a.sources[0].responseHash='b'.repeat(64),sourceTimeInvented:a=>a.sourceAt=a.receivedAt,futureFinalizedReceipt:a=>a.snapshot.observedAt=new Date(a.receivedAt+1).toISOString(),forgedPrice:a=>a.priceVerified=true,unreviewedQuotes:a=>a.quotes=[{}],unverifiedGraduation:a=>a.graduation={},wrongFinality:a=>a.snapshot.proof.commitment='processed',missingAccounts:a=>a.snapshot.proof.accounts.pop(),wrongAccount:a=>a.snapshot.proof.accounts[0].address=P,wrongProgram:a=>a.snapshot.proof.accounts[0].owner=P,hiddenRaw:a=>a.snapshot.proof.accounts[0].raw='SYNTHETIC_PRIVATE',wrongMark:a=>a.priceSol=99,unreviewedFlow:a=>a.flow={},unreviewedMarket:a=>a.market={priceUsd:1},extraSource:a=>a.sources.push({...a.sources[0]})
}))test('actual contract rejects '+name,async()=>{const a=await aValue(),start=Date.parse(a.snapshot.observedAt);mutate(a);assert.throws(()=>normalizeGenesis(a,{published,mint:M,startedAt:start,receivedAt:a.receivedAt,now:Date.now(),due:start,deadline:start+10000,synthetic:true,rights:'synthetic'}));});
test('right to inspect public endpoint is not assumed to grant retention rights',async()=>{
 const a=await aValue(),start=Date.parse(a.snapshot.observedAt);for(const rights of [null,'public','licensed-by-default','synthetic'])assert.throws(()=>normalizeGenesis(a,{published,mint:M,startedAt:start,receivedAt:a.receivedAt,now:Date.now(),due:start,deadline:start+10000,synthetic:false,rights}));
});
test('all nine original windows; receipt at deadline retained, late receipt never backdated',async()=>{
 for(const [name,offset]of Object.entries(HORIZONS)){const due=T+offset,deadline=due+TOLERANCES[name];const {e}=await capture({}, {due,deadline,at:deadline});assert.equal(e.receivedAt,deadline);await assert.rejects(capture({}, {due,deadline,at:deadline+1}),/window/);}
 await assert.rejects(capture({}, {at:T+10001}),/window/);await assert.rejects(capture({}, {at:T+4999}),/clock_rollback/);
});
test('OFF, unapproved rights, unsupported methods and aborted reads perform zero requests',async()=>{
 let calls=0;const request=async()=>{calls++;return Response.json(rpcFixture(published));};
 for(const cfg of [{},{enabled:true,rights:null}]){const b=createBridgeBinding({published,request,...cfg});await assert.rejects(b.transport.read('state',{mint:M,signal:new AbortController().signal}));}
 const b=createBridgeBinding({published,enabled:true,request,synthetic:true,rights:'synthetic'});
 await assert.rejects(b.transport.read('sell5',{mint:M,signal:new AbortController().signal}));await assert.rejects(b.transport.read('state',{mint:M,signal:AbortSignal.abort()}));assert.equal(calls,0);
});
for(const [name,response]of Object.entries({denied:()=>new Response('',{status:403}),unavailable:()=>new Response('',{status:503}),malformed:()=>new Response('{'),wrongId:()=>Response.json({...rpcFixture(published),id:2}),rpcError:()=>Response.json({jsonrpc:'2.0',id:1,error:{code:-1}}),huge:()=>new Response('x'.repeat(262145)),unknownVenue:()=>Response.json(rpcFixture(published,{edit:({c})=>c[0]++}))}))test('one call, no fallback on '+name,async()=>{
 let calls=0;const b=createBridgeBinding({published,enabled:true,synthetic:true,rights:'synthetic',request:async()=>{calls++;return response();}});await assert.rejects(b.source.capture({mint:M,dueAt:0,deadline:Date.now()+10000},key=>b.transport.read(key,{mint:M,signal:new AbortController().signal})));assert.equal(calls,1);
});
test('429 preserves rate-limit category; raw upstream exceptions sanitized',async()=>{
 for(const code of [429,'rpc429','private']){const b=createBridgeBinding({published,enabled:true,synthetic:true,rights:'synthetic',request:async()=>{if(code===429)return new Response('',{status:429});if(code==='rpc429')return Response.json({jsonrpc:'2.0',id:1,error:{code:429}});throw Error('SYNTHETIC_PRIVATE_MINT_URL');}});await assert.rejects(b.transport.read('state',{mint:M,signal:new AbortController().signal}),e=>code!=='private'?e.code===429:e.message==='genesis_bridge_transport'&&!e.stack.includes('SYNTHETIC_PRIVATE'));}
});
test('separate pre/migrating/post observation records; unknown migration clock and no invented baseline',async()=>{
 const pre=(await capture()).e,post=(await capture({stage:'POST_BOND'})).e;
 const row={checkpoints:[{kind:'e0/initial',dueAt:T+5000,state:'done',evidence:pre},{kind:'e0/15s',dueAt:T+15000,state:'missing',reason:'window_elapsed',evidence:null},{kind:'e0/30s',dueAt:T+30000,state:'done',evidence:post}]};
 const v=venueRecords(row);assert.equal(v.groups.length,2);assert.equal(v.groups[0].stage,'PRE_BOND');assert.equal(v.groups[1].stage,'POST_BOND');assert.equal(v.groups[1].verifiedTransitionAt,null);assert.equal(v.groups[1].pricedBaseline,null);assert.equal(v.missingCount,1);assert.equal(v.independentSamples,false);
});
