// LOCAL / SYNTHETIC ONLY. Reports are produced by exact B330 report.mjs, not a C analytics substitute.
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
export const B=process.env.SCOUT_B_GENESIS;
if(!B)throw Error('Exact B330 checkout required');
const load=p=>import(pathToFileURL(resolve(B,p)));
export const {tracking,performance,indexView}=await load('lib/scout-genesis/report.mjs');
export const {evidence,codec,owner,M,P,Q,P2}=await load('tests/scout-genesis/fixtures.mjs');
export const {HORIZONS,TOLERANCES,PROTOCOL_DIGEST}=await load('lib/scout-genesis/protocol.mjs');
export const ID='11111111-1111-4111-8111-111111111111',ID2='22222222-2222-4222-8222-222222222222';
const iso=n=>new Date(n).toISOString();
export function fixture({mint=M,id=ID,now=Date.now(),graduated=false,stale=false,missing=false,stage='PRE_BOND'}={}){
 const accepted=now-(graduated||missing?40000:7000),initial=evidence(accepted+6000,{mint,stage,classification:'WATCH'});
 const event=graduated?evidence(now-1000,{mint,pool:P2,stage:'POST_BOND',classification:'MOMENTUM',graduation:{mint,fromPool:P,toPool:P2,identityVerified:true,occurredAt:now-1000,responseHash:'a'.repeat(64)}}):null;
 if(stale)initial.sourceAt=initial.receivedAt-10000;
 const payloads=[{kind:'input',sealed:codec.seal(owner,id,'input',{mint})},{kind:'e0/initial',sealed:codec.seal(owner,id,'e0/initial',initial)}];
 const jobs=[{kind:'e0/initial',due:iso(accepted+5000),deadline:iso(accepted+10000),state:'done',reason:null},...Object.entries(HORIZONS).map(([h,ms])=>({kind:'e0/'+h,due:iso(accepted+ms),deadline:iso(accepted+ms+TOLERANCES[h]),state:missing&&ms<=30000?'missing':'pending',reason:missing&&ms<=30000?'window_missed':null}))];
 const episodes=[{episode:0,at:iso(accepted),baseline_kind:'e0/initial'}];
 if(event){payloads.push({kind:'e0/event',sealed:codec.seal(owner,id,'e0/event',event)});jobs.push({kind:'e0/event',due:iso(event.receivedAt-500),deadline:iso(event.receivedAt+5000),state:'done',reason:null},...Object.entries(HORIZONS).map(([h,ms])=>({kind:'e1/'+h,due:iso(event.receivedAt+ms),deadline:iso(event.receivedAt+ms+TOLERANCES[h]),state:'pending',reason:null})));episodes.push({episode:1,at:iso(event.receivedAt),baseline_kind:'e0/event'});}
 const row={id,owner,accepted_at:iso(accepted),primary_sample:true,purged:false,payloads,jobs,episodes};
 const raw={status:'available',at:iso(now),total:1,rows:[row]},report=tracking(raw,owner,codec);
 const counts={};for(const j of jobs)counts[j.state]=(counts[j.state]||0)+1;
 const index=indexView({...raw,rows:[{...row,sealed:payloads[0].sealed,states:counts}]},owner,codec);
 return {report,index,performance:performance(report),health:{version:'genesis-health/1',status:'healthy',asOf:now,sourceGo:false,lastTick:iso(now),lastSource:iso(event?.receivedAt||initial.receivedAt),nextDue:iso(accepted+15000),overdue:0,missing:missing?2:0,uncertain:0}};
}
export const ack=(mint=M,requestId=ID)=>({version:'genesis-check/1',status:'accepted',requestId,mint,observationId:ID,acceptedAt:Date.now()-7000,primary:true,duplicate:false,background:'not-verified',sourceGo:false});
