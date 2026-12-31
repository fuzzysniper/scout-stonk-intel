import {randomUUID} from 'node:crypto';
import {classify} from '../../radar-ops/quick.mjs';
import {need} from './crypto.mjs';
const labels={pass:'PASS',watch:'WATCH',momentum:'MOMENTUM',unknown:'INSUFFICIENT EVIDENCE'};
export async function tick({enabled=false,store,codec,source,clock=Date.now}={}){
 if(!enabled)return {status:'inactive',sourceGo:false};
 await store.step('purge',{});
 const claim=await store.step('claim',{attempt:randomUUID()});if(claim.status!=='claimed')return {status:claim.status,sourceGo:false};
 const j=claim.job,args={job:j.id,attempt:j.attempt,fence:j.fence},owner=claim.owner,id=j.check_id;
 const packet=kind=>{const p=claim.payloads.find(p=>p.kind===kind);return p?codec.open(owner,id,kind,p.sealed):null;};
 let reads=0;
 const authorize=async()=>{need(++reads<=claim.cost,'request_budget');const ticket=await store.step('ticket',args);need(ticket.status==='ticket'&&Date.parse(ticket.expires)>clock()+8000,'worker_fenced');};
 try{
  const input=packet('input');need(input,'retention_or_input_unavailable');
  if(j.kind==='decision'){
   const result=await source.check(input.mint,authorize),at=clock();
   const quick=result.asset?classify(result.asset,result.creatorHistory,at):{version:'quick/1',state:'unknown',reason:'unavailable'};
   const value={quickDecision:JSON.parse(JSON.stringify(quick)),classification:labels[quick.state],reasons:[quick.reason],evidence:result.evidence,checkStatus:result.asset?'completed':'failed'};
   need(value.classification&&result.evidence?.mint===input.mint);
   const r=await store.step('decision',{...args,sealed:codec.seal(owner,id,'decision',value),observed:result.evidence.sources.length>0});
   return {status:r.status,sourceGo:false};
  }
  const decision=packet('decision');need(decision?.evidence?.pool&&decision.evidence.quoteMint,'same_pool_unavailable');
  const q=await source.quote({mint:input.mint,pool:decision.evidence.pool,quoteMint:decision.evidence.quoteMint},authorize);
  const at=clock(),due=Date.parse(j.due),end=Date.parse(j.deadline);
  need(q&&q.mint===input.mint&&q.pool===decision.evidence.pool&&q.quoteMint===decision.evidence.quoteMint&&(q.state==='unavailable'&&q.reason==='pair_not_reported'||q.state==='unpriced'&&q.priceUsd===null||Number.isFinite(q.priceUsd)&&q.priceUsd>0)&&Number.isSafeInteger(q.receivedAt)&&q.receivedAt>=due&&q.receivedAt<=end&&q.receivedAt<=at&&at-q.receivedAt<=30000&&(q.sourceAt===null||Number.isSafeInteger(q.sourceAt)&&q.sourceAt>=due&&q.sourceAt<=q.receivedAt),'quote_unavailable');
  const r=await store.step('finish',{...args,sealed:codec.seal(owner,id,j.kind,{state:'observed',...q}),observed:true});return {status:r.status,sourceGo:false};
 }catch(error){
  // No retry or refund. If this acknowledgement is itself lost, the lease becomes uncertain/STOP.
  const r=await store.step('fail',{...args,...(error?.message==='provider_rate_limit'?{reason:'rate_limited',retryAfterSeconds:error.retryAfterSeconds??60}:{})}).catch(()=>({status:'uncertain'}));return {status:r.status,sourceGo:false};
 }
}
