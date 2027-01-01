import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createBridgeBinding,loadPinnedAdapter} from '../../lib/scout-genesis/bridge/adapter.mjs';
import {directory,M,T,rpcFixture} from './fixtures.mjs';
process.env.NODE_ENV='test';const published=await loadPinnedAdapter(directory);
const capture=async({slot=200,stage='PRE_BOND',previous=[],edit=()=>{}}={})=>{
 const b=createBridgeBinding({published,enabled:true,synthetic:true,rights:'synthetic',clock:()=>T+6000,request:async()=>Response.json(rpcFixture(published,{slot,stage,edit}))});
 return b.source.capture({mint:M,previous,dueAt:T+5000,deadline:T+10000},key=>b.transport.read(key,{mint:M,signal:new AbortController().signal}));
};
test('a later received but lower finalized slot cannot rewrite prospective state',async()=>{
 const initial=await capture();await assert.rejects(capture({slot:199,previous:[{kind:'e0/initial',evidence:initial}]}),/slot/);
});
test('same finalized slot cannot support contradictory pre/post venues or account bytes',async()=>{
 const initial=await capture(),previous=[{kind:'e0/initial',evidence:initial}];
 await assert.rejects(capture({stage:'POST_BOND',previous}),/slot/);
 await assert.rejects(capture({previous,edit:({m})=>m.writeBigUInt64LE(1001n,36)}),/slot/);
});
test('same unchanged finalized facts may be retained, with source time and returns still unknown',async()=>{
 const initial=await capture(),next=await capture({previous:[{kind:'e0/initial',evidence:initial}]});assert.equal(next.adapterEvidence.slot,200);assert.equal(next.sourceAt,null);assert.equal(next.priceVerified,false);
});
test('a verified later-slot post-bond record retains original pre-bond evidence and unknown transition time',async()=>{
 const initial=await capture(),before=JSON.stringify(initial),next=await capture({slot:201,stage:'POST_BOND',previous:[{kind:'e0/initial',evidence:initial}]});assert.equal(next.stage,'POST_BOND');assert.equal(next.graduation,null);assert.equal(JSON.stringify(initial),before);
});
test('a later slot cannot silently undo a verified migration',async()=>{
 const initial=await capture({stage:'POST_BOND'});await assert.rejects(capture({slot:201,stage:'PRE_BOND',previous:[{kind:'e0/initial',evidence:initial}]}),/phase_regression/);
});
