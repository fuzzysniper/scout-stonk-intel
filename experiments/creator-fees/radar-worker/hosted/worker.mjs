import {randomUUID} from 'node:crypto';
import {hash,need,LIMITS,HORIZONS} from './contract.mjs';
import {transport,collectV1,collectV2,collectQuotes} from './source.mjs';
export function duePairs(view,now){
 const done=new Set(view.outcomes.map(o=>o.entry+':'+o.h));const tasks=[];
 for(const e of view.entries)for(const [h,m] of Object.entries(HORIZONS)){const due=Number(e.at)+m*60000;if(!done.has(e.id+':'+h)&&due<=now&&now<=due+180000)tasks.push({pair:e.pair,due})}
 tasks.sort((a,b)=>a.due-b.due||a.pair.localeCompare(b.pair));return [...new Set(tasks.map(t=>t.pair))];
}
export const claimClockValid=(started,received,databaseNow)=>[started,received,databaseNow].every(Number.isSafeInteger)&&received>=started&&databaseNow>=started-1000&&databaseNow<=received+1000;
export async function tick({store,config,fetchImpl,now=Date.now}){
 if(!config?.enabled)return {schema:'scout-radar-observation/2',state:'inactive',activate:false};
 const started=now(),slot=Math.floor(started/60000)*60000,worker=randomUUID();
 const claim=await store.step('claim',{slot,worker});if(claim.status!=='claimed')return {state:claim.status,activate:false};
 const lease={slot,worker,fence:claim.fence,leaseUntil:claim.leaseUntil};
 need(claimClockValid(started,now(),claim.now)&&config.binding===hash(claim.policy),'CLOCK_OR_POLICY_HOLD');
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),Math.min(LIMITS.runMs,config.policy.endsAt-now()));
 const io=transport({store,lease,fetchImpl,now,signal:controller.signal});const summary={scanDue:slot%(config.policy.scanSeconds*1000)===0,versions:[],errors:[],receipts:0};
 let scanOk=false;
 try{
  const view=await store.view();const followed=await collectQuotes(io,duePairs(view,now()),now);
  need((await store.step('observe',{...lease,...followed})).status==='recorded');
  if(summary.scanDue){for(const collect of [collectV1,collectV2]){try{
   need(!controller.signal.aborted,'RUN_TIMEOUT');const receiptStart=io.receipts.length,scan=await collect(io,now);scan.receipts=io.receipts.slice(receiptStart);const result=await store.step('scan',{...lease,scan,sha:hash(scan)});need(result.status==='recorded'||result.status==='duplicate');summary.versions.push({version:scan.version,coverage:scan.coverage,...result});
  }catch(e){if(['RADAR_DATABASE_UNAVAILABLE','RECEIPT_UNCERTAIN','RUN_TIMEOUT'].includes(e.message))throw e;summary.errors.push('SCAN_INCOMPLETE')}}scanOk=summary.versions.length===2&&summary.versions.every(x=>x.coverage.complete);}
  summary.receipts=io.receipts.length;
  const end=await store.step('finish',{...lease,scanOk,summary});need(end.status==='finished');
  return {state:summary.errors.length?'degraded':'finished',activate:false,...summary};
 }finally{clearTimeout(timer);controller.abort()}
}
