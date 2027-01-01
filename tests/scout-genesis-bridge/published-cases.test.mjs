// Public #331 examples only. All RPC account bytes below are synthetic, never genuine replays.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {loadPinnedAdapter,createBridgeBinding,READ_TIMEOUT_MS} from '../../lib/scout-genesis/bridge/adapter.mjs';
import {entries,exitOutcome} from '../../lib/scout-genesis/economics.mjs';
import {directory,rpcFixture,T} from './fixtures.mjs';
process.env.NODE_ENV='test';const published=await loadPinnedAdapter(directory);
const hashes={
 'protocol-pins.md':'48c947dec83f0caa9c2aef7d7d62d89d29c3974cfc9647867b9bb8b65ecf726c',
 'research/worker-smoke.json':'f9f1c3373dce63834944b46f029e4bd16cc8057dc3a35d7752e2db938fe9ddd8',
 'protocol.test.mjs':'b773e000e9f5ecaf277154fc5b8773776d514476c4f26fa6a742246f031f9253',
 'fee-review.md':'5e8848dad9a1d17deb88f225be5d61e6be26d4f8b9be1b2a3aaa043d4eaa3437'
};
const cases=[
 {label:'published pre-bond example',mint:'3sDAvSz8cxJSs8yQtonc2gs83AKpFCRdxzuH9sRGpump',stage:'PRE_BOND',elapsed:4899,curve:'BiCifRGKjD61vv3y9kEhJ47gzYUzYdcNLsnC1oiGAVB8',pool:null,reportedHash:'31f09452edf2bb18fb8b9b72d95c078bdd3487f4561a79b88c802f7ea98268b0'},
 {label:'STD public post-bond example',mint:'4GKiQSEWPvEdHq9jtHgECk9ttHxMvrLEwmbArQBH1Gpw',stage:'POST_BOND',elapsed:4854,curve:'Gir17Cma7uQYtrXLhpWHYntwQUrmEWnMWkiMpZVnVxUJ',pool:'62rU73xaJFW62UjXVZWdUqHr8AYKjuUEuqM7jxmLEaF1',reportedHash:'2ae4878cb89364c231fc8b3ea77325450a1237d1ad71b2539c9b08920128b6f4'}
];
async function capture(c,{elapsed=c.elapsed,deadline=T+10000,legacyMint=false,edit=()=>{}}={}){
 let clock=T,calls=0;const raw=JSON.stringify(rpcFixture(published,{mint:c.mint,stage:c.stage,token2022:true,legacyMint,edit}));
 const b=createBridgeBinding({published,enabled:true,synthetic:true,rights:'synthetic',clock:()=>clock,request:async plan=>{
  calls++;assert.deepEqual(plan.params[0],published.protocol.pumpKeys(c.mint).addresses);clock=T+elapsed;return new Response(raw);
 }});
 const e=await b.source.capture({mint:c.mint,previous:[],dueAt:T,deadline},key=>b.transport.read(key,{mint:c.mint,signal:new AbortController().signal}));
 return {e,calls,raw};
}
test('retained acceptance declarations are exact A bytes; no original RPC bodies or genuine replay claimed',()=>{
 for(const [path,hash]of Object.entries(hashes))assert.equal(createHash('sha256').update(readFileSync(directory+'/'+path)).digest('hex'),hash);
 const notes=readFileSync(directory+'/protocol-pins.md','utf8');
 for(const c of cases){assert(notes.includes(c.mint));assert(notes.includes(c.reportedHash));assert(notes.includes(c.elapsed+' ms'));}
 assert(readFileSync(directory+'/fee-review.md','utf8').includes('captured STD curve'));
 const smoke=JSON.parse(readFileSync(directory+'/research/worker-smoke.json'));
 const missed=smoke.points.find(p=>p.horizon==='15s');assert.equal(missed.status,'missed');assert.equal(missed.receivedAt-missed.deadline,5);
 assert.equal(smoke.points.find(p=>p.horizon==='60s').receivedAt-smoke.points.find(p=>p.horizon==='60s').due,5589);
});
for(const c of cases)test(c.label+': actual decoder, exact identity, synthetic bytes, no executable returns',async()=>{
 const {addresses}=published.protocol.pumpKeys(c.mint);assert.equal(addresses[1],c.curve);if(c.pool)assert.equal(addresses[2],c.pool);
 const {e,calls}=await capture(c);assert.equal(calls,1);assert.equal(e.stage,c.stage);assert.equal(e.pool,c.pool??c.curve);assert.equal(e.quoteMint,published.protocol.WSOL);
 assert.equal(e.synthetic,true);assert.equal(e.sourceAt,null);assert.equal(e.receivedAt,T+c.elapsed);assert.notEqual(e.adapterEvidence.responseHash,c.reportedHash);
 assert.equal(e.priceUsd,null);assert.deepEqual(e.quotes,[]);assert.equal(e.graduation,null);for(const entry of entries(e,T))assert.equal(exitOutcome(entry,e).netReturn,null);
 if(c.pool)assert.equal(e.adapterEvidence.accounts.find(a=>a.address===addresses[5]).size,165);
});
test('published decoder accepts unextended Token-2022 mint/vault layouts; unknown extensions still fail',async()=>{
 const c=cases[1];const {e}=await capture(c,{legacyMint:true});assert.equal(e.adapterEvidence.accounts[0].size,82);
 await assert.rejects(capture(c,{edit:({m})=>m[165]=2}),/unverified_venue/);
 await assert.rejects(capture(c,{edit:({b})=>b[108]=2}),/unverified_venue/);
});
test('latency profile covers documented 4.9s and 5.589s receipts without widening five-second windows',async()=>{
 assert(READ_TIMEOUT_MS>=5589);assert(READ_TIMEOUT_MS<=7000);
 await capture(cases[0],{elapsed:5589});
 await assert.rejects(capture(cases[0],{elapsed:5005,deadline:T+5000}),/window/);
 await assert.rejects(capture(cases[0],{elapsed:10001,deadline:T+10000}),/window/);
});
