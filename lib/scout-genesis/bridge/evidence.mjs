// Small dependency-free validator so the original normalized port can retain sanitized A facts.
import {mint} from '../../../radar-ops/new-pairs/contract.mjs';
import {need} from '../crypto.mjs';
const exact=(o,ks)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).sort().join()===ks.slice().sort().join();
const integer=n=>Number.isSafeInteger(n)&&n>=0;
const hash=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
export function validateBridgeEvidence(x){
 need(exact(x,['version','adapterCommit','mint','stage','pool','quoteMint','curve','slot','finality','sourceAt','requestStartedAt','receivedAt','finalizedReceivedAt','responseHash','accounts','reserveMarkSol','markKind','economics','reason']),'genesis_bridge_metadata');
 need(x.version==='genesis-live-bridge/1'&&x.adapterCommit==='f40ccb5cd4673841b481555b9e43eaed6982abdf'&&mint(x.mint),'genesis_bridge_metadata_identity');
 need(['PRE_BOND','MIGRATING','POST_BOND','UNKNOWN'].includes(x.stage)&&[x.pool,x.quoteMint,x.curve].every(v=>v===null||mint(v)),'genesis_bridge_metadata_venue');
 need(x.sourceAt===null&&[x.requestStartedAt,x.receivedAt,x.finalizedReceivedAt].every(integer)&&x.requestStartedAt<=x.finalizedReceivedAt&&x.finalizedReceivedAt<=x.receivedAt,'genesis_bridge_metadata_clock');
 need((x.slot===null||integer(x.slot)&&x.slot>0)&&['finalized','unavailable'].includes(x.finality)&&(x.responseHash===null||hash(x.responseHash)),'genesis_bridge_metadata_source');
 need(Array.isArray(x.accounts)&&x.accounts.length<=6,'genesis_bridge_accounts');
 const seen=new Set();for(const a of x.accounts){need(exact(a,['address','owner','size','sha256'])&&mint(a.address)&&mint(a.owner)&&integer(a.size)&&a.size>0&&a.size<=49152&&hash(a.sha256)&&!seen.has(a.address),'genesis_bridge_account');seen.add(a.address);}
 need(x.reserveMarkSol===null||typeof x.reserveMarkSol==='number'&&Number.isFinite(x.reserveMarkSol)&&x.reserveMarkSol>=0,'genesis_bridge_mark');
 need(x.markKind==='marginal-reserve-ratio-not-executable'&&x.economics==='unavailable'&&[null,'unverified_or_unavailable'].includes(x.reason),'genesis_bridge_limits');
 return x;
}

/** Observation grouping, NOT a verified migration time or a new priced paper position.
 * Missing/failed windows are kept separately, never assigned a retrospectively guessed stage. */
export function venueRecords(row){
 const groups=[],unobserved=[];let last=null;
 for(const j of [...row.checkpoints].sort((a,b)=>a.dueAt-b.dueAt||a.kind.localeCompare(b.kind))){
  const e=j.evidence,info=e?.adapterEvidence;
  if(!info){unobserved.push({kind:j.kind,state:j.state,reason:j.reason??'no_bridge_evidence'});continue;}
  validateBridgeEvidence(info);
  const identity=JSON.stringify([e.stage,e.pool,e.quoteMint]);
  if(identity!==last){groups.push({stage:e.stage,pool:e.pool,quoteMint:e.quoteMint,firstObservedAt:e.receivedAt,verifiedTransitionAt:null,pricedBaseline:null,records:[]});last=identity;}
  groups.at(-1).records.push({kind:j.kind,dueAt:j.dueAt,receivedAt:e.receivedAt,sourceAt:e.sourceAt,slot:info.slot,responseHash:info.responseHash});
 }
 return {version:'genesis-venue-records/1',groups,unobserved,missingCount:unobserved.filter(x=>['missing','failed','uncertain'].includes(x.state)).length,pendingCount:unobserved.filter(x=>['pending','leased'].includes(x.state)).length,independentSamples:false,economicContinuity:'unverified; no cost-basis reset or compounded returns'};
}
