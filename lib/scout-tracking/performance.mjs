import {HORIZONS} from '../../radar-ops/new-pairs/contract.mjs';
import {need} from './crypto.mjs';
const time=x=>x?Date.parse(x):null;
const finite=x=>typeof x==='number'&&Number.isFinite(x);
const positive=x=>finite(x)&&x>0;
const median=a=>{const b=[...a].sort((x,y)=>x-y),n=b.length;return n?b[(n-1)>>1]/2+b[n>>1]/2:null;};
export function decodeView(view,owner,codec,now=Date.now()){
 need(view.status==='available'&&Array.isArray(view.rows));
 const observations=view.rows.map(r=>{
  need(r.owner===owner,'tracking_owner');
  const p=new Map((r.payloads??[]).map(x=>[x.kind,{...x,value:codec.open(owner,r.id,x.kind,x.sealed)}]));
  const jobs=new Map(r.jobs.map(x=>[x.kind,x])),decision=p.get('decision'),baseline=p.get('baseline');
  const input=p.get('input')?.value,dm=time(decision?.at),d=decision?.value;
  const baselineOk=baseline?.value.state==='observed'&&positive(baseline.value.priceUsd)&&dm!==null&&baseline.value.receivedAt>=dm&&baseline.value.receivedAt<=dm+30000&&baseline.value.receivedAt<=now&&baseline.value.mint===input?.mint&&baseline.value.pool===d?.evidence?.pool&&baseline.value.quoteMint===d?.evidence?.quoteMint;
  const anchor=baselineOk?baseline.value.priceUsd:null;
  const checkpoints=Object.fromEntries(Object.entries(HORIZONS).map(([h,ms])=>{
   const j=jobs.get(h),q=p.get(h)?.value,due=j?time(j.due):dm===null?null:dm+ms;
   let state=j?.state==='done'?q?.state??'unavailable':j?.state==='leased'&&time(j.lease_until)<=now?'uncertain':j?.state==='failed'?'unavailable':j?.state??'pending';
   if(!j&&(r.purged||['failed','missing','uncertain'].includes(jobs.get('decision')?.state)))state='missing';if(state==='leased')state='pending';if(state==='pending'&&j&&time(j.deadline)<now)state='missing';
   const receipt=finite(q?.receivedAt)?q.receivedAt:null;
   const validReceipt=due!==null&&receipt>=due&&receipt<=time(j.deadline)&&receipt<=now&&
    (q.sourceAt===null||finite(q.sourceAt)&&q.sourceAt>=due&&q.sourceAt<=receipt)&&q.mint===input?.mint&&q.pool===d?.evidence?.pool&&q.quoteMint===d?.evidence?.quoteMint;
   const usable=state==='observed'&&positive(q?.priceUsd)&&validReceipt;
   if(state==='unpriced'&&!validReceipt)state='unavailable';
   if(state==='observed'&&!usable)state='unavailable';else if(state==='observed'&&anchor===null)state='unpriced';
   const pct=usable&&anchor!==null?100*(q.priceUsd/anchor-1):null;
   return [h,{state,dueAt:due,receivedAt:receipt,sourceAt:q?.sourceAt??null,priceUsd:usable?q.priceUsd:null,liquidityUsd:validReceipt&&finite(q?.liquidityUsd)&&q.liquidityUsd>=0?q.liquidityUsd:null,returnPct:finite(pct)?pct:null,reason:j?.reason??q?.reason??null}];
  }));
  const points=Object.values(checkpoints).filter(q=>finite(q.returnPct)).sort((a,b)=>a.receivedAt-b.receivedAt);
  let sampled=null;
  if(points.length){const multiples=Object.fromEntries([1.5,2,3,5].map(m=>[m,points.find(q=>q.returnPct>=(m-1)*100)?.receivedAt-dm||null]));const firstUp=points.find(q=>q.returnPct>=50),firstDown=points.find(q=>q.returnPct<0),last=points.at(-1);
   sampled={favorablePct:Math.max(0,...points.map(q=>q.returnPct)),adversePct:Math.min(0,...points.map(q=>q.returnPct)),firstMultiplesMs:multiples,
    drawdownBeforeUpside:firstUp?!!firstDown&&firstDown.receivedAt<firstUp.receivedAt:null,liquidityChangePct:positive(baseline?.value.liquidityUsd)&&finite(last.liquidityUsd)?100*(last.liquidityUsd/baseline.value.liquidityUsd-1):null,completeIntraperiodHigh:false};}
  const initial=jobs.get('decision'),state=r.purged?'failed':d?.checkStatus??(initial?.state==='uncertain'||initial?.state==='leased'&&time(initial.lease_until)<=now?'uncertain':['failed','missing'].includes(initial?.state)?'failed':'queued');
  return {observationId:r.id,acceptedAt:time(r.accepted_at),primary:r.primary_sample,mint:input?.mint??null,purged:r.purged,
   checkStatus:state,decisionAt:dm,classification:d?.classification??null,ruleVersion:'quick/1',reasons:d?.reasons??[r.purged?'payload retention elapsed':initial?.reason??'awaiting worker'],
   evidence:d?.evidence??null,quickDecision:d?.quickDecision??null,quickMint:input?.mint??null,
   baseline:{state:baselineOk?'observed':jobs.get('baseline')?.state==='pending'?'pending':'missing',priceUsd:anchor,receivedAt:baselineOk?baseline.value.receivedAt:null,sourceAt:baselineOk?baseline.value.sourceAt:null,pool:baselineOk?baseline.value.pool:null},
   checkpoints,sampled,executionCosts:null};
 });
 return {version:'scout-private-tracking/1',status:'available',asOf:now,observations,nextCursor:null,truncated:view.total>observations.length,total:view.total,population:'authenticated-owner-only'};
}
export function performance(tracking){
 const primary=tracking.observations.filter(x=>x.primary);
 const groups=['PASS','WATCH','MOMENTUM','INSUFFICIENT EVIDENCE',null];
 return {version:'scout-private-performance/1',asOf:tracking.asOf,primaryChecks:primary.length,repeatedChecksExcluded:tracking.observations.length-primary.length,
  totalRetained:tracking.total,reportTruncated:tracking.truncated,unsuccessfulChecks:primary.filter(x=>['failed','uncertain'].includes(x.checkStatus)).length,
  byClassification:Object.fromEntries(groups.map(s=>[s??'NO COMPLETED DECISION',Object.fromEntries(Object.keys(HORIZONS).map(h=>{
   const rows=primary.filter(x=>x.classification===s),observed=rows.filter(x=>finite(x.checkpoints[h].returnPct)),values=observed.map(x=>x.checkpoints[h].returnPct),pending=rows.filter(x=>x.checkpoints[h].state==='pending').length;
   return [h,{total:rows.length,observed:values.length,missing:rows.length-values.length-pending,pending,medianPct:median(values),meanPct:values.length?values.reduce((n,x)=>n+x/values.length,0):null,
    positive:values.filter(x=>x>0).length,baselineObserved:rows.filter(x=>x.baseline.state==='observed').length}];
  }))])),sampledOnly:true,executionNetReturns:null};
}
export function health(result,now=Date.now()){
 return {version:'scout-tracking-health/1',status:result.status,asOf:now,storage:'postgres',lastSuccessfulTickAt:time(result.lastTick),lastSourceReceiptAt:time(result.lastSource),nextDueAt:time(result.nextDue),missed:Number(result.missing??0),uncertain:Number(result.uncertain??0),budget:{dailyLimit:result.dailyLimit??0,reservedToday:Number(result.reservedToday??0),lifetimeReserved:Number(result.credits??0),backoffUntil:time(result.backoffUntil)},sourceGo:false,activation:false};
}
