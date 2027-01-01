// LOCAL / SYNTHETIC: actual A decoder -> B333 bridge/report. No provider requests.
import {pathToFileURL} from 'node:url';import {resolve} from 'node:path';
import {fixture,ID,M} from './fixtures.mjs';
process.env.NODE_ENV='test';
const root=process.env.SCOUT_B_BRIDGE;if(!root||!process.env.SCOUT_GENESIS_A)throw Error('Exact A/B bridge checkouts required');
const load=p=>import(pathToFileURL(resolve(root,p)));
const {loadPinnedAdapter,createBridgeBinding}=await load('lib/scout-genesis/bridge/adapter.mjs');
const {rpcFixture}=await load('tests/scout-genesis-bridge/fixtures.mjs');
const {venueRecords}=await load('lib/scout-genesis/bridge/evidence.mjs');
const {tracking,performance}=await load('lib/scout-genesis/report.mjs');
const {codec,owner}=await load('tests/scout-genesis/fixtures.mjs');
export const published=await loadPinnedAdapter(process.env.SCOUT_GENESIS_A);
export async function bridgeFixture({now=Date.now(),post=false}={}){
 const v=fixture({now,missing:post}),r=v.report.rows[0],accepted=r.acceptedAt;
 async function capture(stage,at){const binding=createBridgeBinding({published,enabled:true,synthetic:true,rights:'synthetic',clock:()=>at,request:async()=>Response.json(rpcFixture(published,{stage,slot:stage==='PRE_BOND'?200:201}))});return binding.source.capture({mint:M,kind:'e0/initial',previous:[],dueAt:at,deadline:at+1000},key=>binding.transport.read(key,{mint:M,signal:new AbortController().signal}));}
 const initial=await capture('PRE_BOND',accepted+6000),payloads=[{kind:'input',sealed:codec.seal(owner,ID,'input',{mint:M})},{kind:'e0/initial',sealed:codec.seal(owner,ID,'e0/initial',initial)}];
 const jobs=r.checkpoints.map(c=>({kind:c.kind,due:new Date(c.dueAt).toISOString(),deadline:new Date(c.deadline).toISOString(),state:c.state,reason:c.reason}));
 if(post){const e=await capture('POST_BOND',accepted+31000),j=jobs.find(j=>j.kind==='e0/30s');j.state='done';j.reason=null;payloads.push({kind:j.kind,sealed:codec.seal(owner,ID,j.kind,e)});}
 const raw={status:'available',at:new Date(now).toISOString(),total:1,rows:[{id:ID,owner,accepted_at:new Date(accepted).toISOString(),primary_sample:true,purged:false,payloads,jobs,episodes:[{episode:0,at:new Date(accepted).toISOString(),baseline_kind:'e0/initial'}]}]};
 v.report=tracking(raw,owner,codec);v.performance=performance(v.report);const counts={};for(const j of jobs)counts[j.state]=(counts[j.state]||0)+1;v.index.rows[0].states=counts;
 v.health.lastSource=new Date(post?accepted+31000:initial.receivedAt).toISOString();
 return v;
}
export {venueRecords};
