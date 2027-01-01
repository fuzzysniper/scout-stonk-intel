import {randomUUID} from 'node:crypto';
import {setTimeout as pause} from 'node:timers/promises';
import {validateEvidence,freshAtReceipt} from './protocol.mjs';
import {need} from './crypto.mjs';
import {verifyFrozenComparison} from './report.mjs';
import {READ_PROFILE} from './bridge/read-profile.mjs';
const METHODS=Object.freeze(['state','buy5','buy25','buy100','sell5','sell25','sell100','graduation']);
/** Trusted server source adapter only. Read keys are finite; it cannot supply URLs, auth or an owner.
 * transport is a reviewed fixed-provider implementation, not a browser/HTTP input. Not installed. */
export async function tick({enabled=false,store,codec,source,transport,synthetic=false,clock=Date.now,readTimeoutMs=750}={}){
 if(!enabled)return {status:'inactive',sourceGo:false};
 need(Number.isInteger(readTimeoutMs)&&readTimeoutMs>=1&&readTimeoutMs<=READ_PROFILE.timeoutMs,'genesis_read_timeout_bound');
 let c,a,calls=0,timer,finishStarted=false;
 try{
  c=await store.step('claim',{attempt:randomUUID()});if(c.status!=='claimed')return c;
  const j=c.job;a={job:j.id,attempt:j.attempt,fence:j.fence};
  const input=codec.open(c.owner,c.check.id,'input',c.payloads.find(p=>p.kind==='input')?.sealed);
  const previous=c.payloads.filter(p=>p.kind!=='input').map(p=>({kind:p.kind,evidence:codec.open(c.owner,c.check.id,p.kind,p.sealed)}));
  const used=new Set(),abort=new AbortController();let active=false;
  const read=async key=>{
   need(!abort.signal.aborted&&!active&&METHODS.includes(key)&&!used.has(key)&&calls<8,'genesis_read_plan');
   active=true;used.add(key);
   try{
    // A refused ticket is not a provider retry. No subsequent call is attempted for this observation.
    const ticket=await store.step('ticket',a);need(ticket.status==='ticket','genesis_ticket');calls++;
    const remaining=Math.min(readTimeoutMs,Date.parse(ticket.expires)-clock()-50);need(remaining>0);
    let timeout;try{return await Promise.race([transport.read(key,{mint:input.mint,previous,signal:abort.signal}),new Promise((_r,reject)=>{timeout=setTimeout(()=>{abort.abort();reject(Error('genesis_timeout'));},remaining);})]);}finally{clearTimeout(timeout);}
   }finally{active=false;}
  };
  const ms=Date.parse(j.lease_until)-clock()-50;need(ms>0);
  let value;try{value=await Promise.race([source.capture({mint:input.mint,acceptedAt:Date.parse(c.check.accepted_at),kind:j.kind,dueAt:Date.parse(j.due),deadline:Date.parse(j.deadline),previous},read),new Promise((_r,reject)=>{timer=setTimeout(()=>{abort.abort();reject(Error('genesis_timeout'));},ms);})]);}finally{clearTimeout(timer);abort.abort();}
  need(calls>0,'genesis_no_observation');
  const e=validateEvidence(value,{mint:input.mint,now:clock(),due:Date.parse(j.due),deadline:Date.parse(j.deadline),synthetic});
  if(e.comparison!==undefined){need(j.kind==='e0/initial','genesis_comparison_first_only');verifyFrozenComparison(e.comparison,e,clock());}
  const original=previous.find(p=>p.kind==='e0/initial')?.evidence;
  // Graduation creates a priced episode only with independently verified price/quote and old/new pool identity.
  const graduation=Boolean(original&&['PRE_BOND','MIGRATING'].includes(original.stage)&&e.graduation?.fromPool===original.pool&&e.graduation.occurredAt>=original.receivedAt&&freshAtReceipt(e)&&e.priceUsd>0&&e.priceVerified===true&&e.quoteMint);
  finishStarted=true;
  const r=await store.step('finish',{...a,sealed:codec.seal(c.owner,c.check.id,j.kind,e),receivedAt:e.receivedAt,graduation});
  return {status:r.status,calls,sourceGo:false};
 }catch(error){
  clearTimeout(timer);
  if(!a)return {status:'store_unavailable',sourceGo:false};
  if(finishStarted){try{await store.step('hold');}catch{}return {status:'uncertain',calls,sourceGo:false};}
  const reason=error?.message==='genesis_timeout'?'timeout':error?.code===429?'rate_limited':'invalid_evidence';
  try{const r=await store.step('fail',{...a,reason,retryAfterSeconds:60});return {status:r.status==='failed'?'failed':'uncertain',reason,calls,sourceGo:false};}catch{return {status:'uncertain',calls,sourceGo:false};}
 }
}
/** No cron, no filesystem state. Can restart on another host with the same verified DB + keys.
 * An uncertain lease permanently stops at SQL; it is never reset/replayed automatically. */
export async function runWorker({enabled=false,store,codec,source,transport,synthetic=false,signal,maxTicks=172800,wait=pause,onStatus=()=>{},readTimeoutMs=750}={}){
 if(!enabled)return {status:'inactive'};
 need(Number.isInteger(maxTicks)&&maxTicks>0&&maxTicks<=172800);
 await store.step('purge');
 for(let i=0;i<maxTicks&&!signal?.aborted;i++){
  const r=await tick({enabled,store,codec,source,transport,synthetic,readTimeoutMs});
  onStatus({status:r.status,calls:r.calls??0}); // No mint, owner, payload, raw error or URL in log callback.
  if(['stopped','store_unavailable','uncertain','inactive','budget'].includes(r.status))return r;
  if(i%120===119)await store.step('purge');
  await wait(r.status==='idle'?1000:500,undefined,{signal}).catch(()=>{});
 }
 return {status:'paused'};
}
/** Event observer's verified notification queues ONE bounded probe, not a replacement/backfill.
 * No public event webhook is exposed. Acquisition still needs SQL source authority + tickets. */
export async function notifyGraduation({enabled=false,store,id,verifiedEvent}={}){
 if(!enabled)return {status:'inactive'};
 need(verifiedEvent===true,'genesis_event_unverified');return store.step('notify',{id});
}
