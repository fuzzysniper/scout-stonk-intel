import {test} from 'node:test';
import assert from 'node:assert/strict';
import {publicRpcRequest,PUBLIC_RPC} from '../../lib/scout-genesis/bridge/request.mjs';
import {createBridgeBinding,loadPinnedAdapter} from '../../lib/scout-genesis/bridge/adapter.mjs';
import {directory,M,T,rpcFixture} from './fixtures.mjs';
process.env.NODE_ENV='test';const published=await loadPinnedAdapter(directory);
const plan=()=>({method:'getMultipleAccounts',params:[published.protocol.pumpKeys(M).addresses,{encoding:'base64',commitment:'finalized'}]});
test('fixed endpoint, exact serialized method/addresses/finality; no credentials, redirect or cache',async()=>{
 let calls=0;const request=publicRpcRequest({enabled:true,fetcher:async(url,o)=>{calls++;assert.equal(url,PUBLIC_RPC);assert.equal(url,'https://api.mainnet-beta.solana.com');assert.equal(o.method,'POST');assert.equal(o.credentials,'omit');assert.equal(o.redirect,'error');assert.equal(o.cache,'no-store');assert.deepEqual(o.headers,{'content-type':'application/json'});assert.deepEqual(JSON.parse(o.body),{jsonrpc:'2.0',id:1,...plan()});return Response.json(rpcFixture(published));}});
 const b=createBridgeBinding({published,enabled:true,synthetic:true,rights:'synthetic',clock:()=>T+6000,request});
 const e=await b.source.capture({mint:M,dueAt:T+5000,deadline:T+10000},key=>b.transport.read(key,{mint:M,signal:new AbortController().signal}));assert.equal(e.stage,'PRE_BOND');assert.equal(calls,1);assert.equal(e.sourceAt,null);
});
test('default OFF and pre-aborted plans never call a provider',async()=>{
 let calls=0;const fetcher=async()=>{calls++;};await assert.rejects(publicRpcRequest({fetcher})(plan(),new AbortController().signal),/off/);await assert.rejects(publicRpcRequest({enabled:true,fetcher})(plan(),AbortSignal.abort()),/aborted/);assert.equal(calls,0);
});
test('arbitrary targets/headers/methods/finality/counts never leave the process',async()=>{
 let calls=0;const request=publicRpcRequest({enabled:true,fetcher:async()=>{calls++;}});
 for(const change of [p=>p.url='https://synthetic.invalid',p=>p.headers={authorization:'SYNTHETIC'},p=>p.method='sendTransaction',p=>p.params[1].commitment='processed',p=>p.params[1].encoding='jsonParsed',p=>p.params[0].push(M),p=>p.params[0][1]=p.params[0][0],p=>p.params[0][0]='SOL',p=>p.params[1].apiKey='SYNTHETIC']){const p=plan();change(p);await assert.rejects(request(p,new AbortController().signal));}assert.equal(calls,0);
});
test('network denial is categorical, one attempt and no alternate provider',async()=>{
 let calls=0;const request=publicRpcRequest({enabled:true,fetcher:async()=>{calls++;throw Error('SYNTHETIC_PRIVATE_RESPONSE');}});await assert.rejects(request(plan(),new AbortController().signal),e=>e.message==='genesis_rpc_unavailable'&&!e.stack.includes('SYNTHETIC_PRIVATE'));assert.equal(calls,1);
});
test('HTTP429 passes to bounded bridge backoff without a retry',async()=>{
 let calls=0;const request=publicRpcRequest({enabled:true,fetcher:async()=>{calls++;return new Response('',{status:429});}}),b=createBridgeBinding({published,enabled:true,synthetic:true,rights:'synthetic',request});
 await assert.rejects(b.transport.read('state',{mint:M,signal:new AbortController().signal}),e=>e.code===429);assert.equal(calls,1);
});
