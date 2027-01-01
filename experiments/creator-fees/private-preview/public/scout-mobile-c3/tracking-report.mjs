import {isMint} from '../scout-forensics/model.mjs';
import {HORIZONS} from './new-pairs-contract.mjs';
import {performance} from './tracking-metrics.mjs';
const need=(v)=>{if(!v)throw Error('Private report could not be verified.');};
const clock=x=>Number.isSafeInteger(x)&&x>0;
const optionalTime=x=>x===null||clock(x);
const amount=x=>x===null||typeof x==='number'&&Number.isFinite(x)&&x>=0;
const number=x=>typeof x==='number'&&Number.isFinite(x);
const text=(x,max=200)=>typeof x==='string'&&x.length<=max;
const count=x=>Number.isSafeInteger(x)&&x>=0;
const near=(x,y)=>number(x)&&number(y)&&Math.abs(x-y)<=Math.max(1e-7,Math.abs(y)*1e-9);
const same=(a,b)=>JSON.stringify(a,(_,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v)===JSON.stringify(b,(_,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v);
export function source329(s,asOf){
 need(s&&text(s.provider,64)&&s.provider.length>0&&clock(s.receivedAt)&&s.receivedAt<=asOf&&optionalTime(s.sourceAt)&&(s.sourceAt===null||s.sourceAt<=s.receivedAt)&&/^[a-f0-9]{64}$/.test(s.responseHash));return s;
}
export function readPrivateReport(r){
 need(r?.version==='scout-private-tracking/1'&&r.status==='available'&&r.population==='authenticated-owner-only'&&clock(r.asOf)&&Array.isArray(r.observations)&&r.observations.length<=500&&count(r.total)&&r.total>=r.observations.length&&r.truncated===(r.total>r.observations.length)&&r.nextCursor===null);
 const ids=new Set();
 for(const d of r.observations){
  need(typeof d.observationId==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(d.observationId)&&!ids.has(d.observationId));ids.add(d.observationId);
  need(clock(d.acceptedAt)&&d.acceptedAt<=r.asOf&&typeof d.primary==='boolean'&&typeof d.purged==='boolean'&&(d.purged?d.mint===null:isMint(d.mint))&&['queued','completed','failed','uncertain'].includes(d.checkStatus)&&optionalTime(d.decisionAt)&&(d.decisionAt===null||d.decisionAt>=d.acceptedAt&&d.decisionAt<=r.asOf)&&['PASS','WATCH','MOMENTUM','INSUFFICIENT EVIDENCE',null].includes(d.classification)&&d.ruleVersion==='quick/1'&&Array.isArray(d.reasons)&&d.reasons.length<=20&&d.reasons.every(x=>text(x))&&d.executionCosts===null);
  if(d.evidence!==null){
   const e=d.evidence;need(e&&e.mint===d.mint&&(e.pool===null||isMint(e.pool))&&(e.quoteMint===null||isMint(e.quoteMint))&&(e.name===null||text(e.name,100))&&(e.symbol===null||text(e.symbol,24))&&amount(e.marketCapUsd)&&amount(e.liquidityUsd)&&amount(e.ageMs)&&Array.isArray(e.sources)&&e.sources.length<=10&&Array.isArray(e.warnings)&&e.warnings.length<=20&&e.warnings.every(x=>text(x)));
   for(const s of e.sources)source329(s,r.asOf);
   for(const window of ['m1','m5']){const a=e.activity?.[window];need(a===null||a&&['buys','sells','buyUsd','sellUsd','organicBuyUsd','organicSellUsd'].every(k=>amount(a[k]))&&(a.netBuyingUsd===null||number(a.netBuyingUsd)));if(a)source329(a.source,r.asOf);}
  }
  const b=d.baseline;need(b&&['observed','pending','missing'].includes(b.state)&&amount(b.priceUsd)&&optionalTime(b.receivedAt)&&optionalTime(b.sourceAt)&&(b.pool===null||isMint(b.pool)));
  if(b.state==='observed')need(d.decisionAt!==null&&b.priceUsd>0&&b.pool===d.evidence?.pool&&b.receivedAt>=d.decisionAt&&b.receivedAt<=d.decisionAt+30000&&b.receivedAt<=r.asOf&&(b.sourceAt===null||b.sourceAt>=d.decisionAt&&b.sourceAt<=b.receivedAt));
  else need(b.priceUsd===null);
  need(d.checkpoints&&same(Object.keys(d.checkpoints).sort(),Object.keys(HORIZONS).sort()));
  const values=[];let scheduleAnchor=null;
  for(const [h,ms] of Object.entries(HORIZONS)){
   const q=d.checkpoints[h];need(q&&['pending','observed','missing','unpriced','unavailable','uncertain'].includes(q.state)&&optionalTime(q.dueAt)&&optionalTime(q.receivedAt)&&optionalTime(q.sourceAt)&&amount(q.priceUsd)&&amount(q.liquidityUsd)&&(q.reason===null||text(q.reason))&&(q.returnPct===null||number(q.returnPct)));
   if(q.dueAt!==null){
    const anchor=q.dueAt-ms;need(clock(anchor)&&anchor>=d.acceptedAt&&(scheduleAnchor===null||anchor===scheduleAnchor));scheduleAnchor=anchor;
    // B329 schedules from its SQL operation clock; payload insertion has a separate clock.
    // Preserve both. Never shift due dates or widen the original 60-second receipt windows.
    if(d.decisionAt!==null)need(anchor<=d.decisionAt&&anchor>=Math.max(0,...(d.evidence?.sources||[]).map(s=>s.receivedAt)));
    else need(d.purged);
   }
   if(q.state==='observed'){
    need(b.state==='observed'&&q.priceUsd>0&&q.dueAt!==null&&q.receivedAt>=q.dueAt&&q.receivedAt<=q.dueAt+60000&&q.receivedAt<=r.asOf&&(q.sourceAt===null||q.sourceAt>=q.dueAt&&q.sourceAt<=q.receivedAt)&&near(q.returnPct,100*(q.priceUsd/b.priceUsd-1)));values.push(q.returnPct);
   }else need(q.returnPct===null);
  }
  need(values.length?d.sampled&&d.sampled.completeIntraperiodHigh===false&&near(d.sampled.favorablePct,Math.max(0,...values))&&near(d.sampled.adversePct,Math.min(0,...values)):d.sampled===null);
 }
 return r;
}
export function readPrivatePerformance(p,report){
 need(report&&p?.version==='scout-private-performance/1'&&p.sampledOnly===true&&p.executionNetReturns===null&&clock(p.asOf));
 // These are independent authenticated reads. A newer job can legitimately change the cohort.
 // Do not mix their denominators; keep unavailable until one explicit refresh agrees.
 need(same({...p,asOf:report.asOf},performance(report)));return p;
}
export function readHealth(r){
 need(r?.version==='scout-tracking-health/1'&&['inactive','awaiting-first-run','healthy','delayed','stopped','blocked'].includes(r.status)&&clock(r.asOf)&&r.storage==='postgres'&&r.sourceGo===false&&r.activation===false);
 for(const k of ['lastSuccessfulTickAt','lastSourceReceiptAt','nextDueAt'])need(optionalTime(r[k]));
 need((r.lastSuccessfulTickAt===null||r.lastSuccessfulTickAt<=r.asOf)&&(r.lastSourceReceiptAt===null||r.lastSourceReceiptAt<=r.asOf)&&count(r.missed)&&count(r.uncertain));
 const b=r.budget;need(b===null||b&&count(b.dailyLimit)&&count(b.reservedToday)&&count(b.lifetimeReserved)&&optionalTime(b.backoffUntil));return r;
}
export function workerActive(health,now){return !!health&&health.status==='healthy'&&now>=health.asOf&&now-health.asOf<=120000&&clock(health.lastSuccessfulTickAt)&&now-health.lastSuccessfulTickAt<=120000&&health.uncertain===0;}
export function healthText(h,now){
 if(!h)return 'Background collection unconfirmed';
 if(h.status==='stopped')return 'Background collection stopped';
 if(now<h.asOf-15000)return 'Phone and server clocks differ';
 if(now-h.asOf>120000)return 'Collection status is stale';
 return workerActive(h,now)?'Background collection active':({'inactive':'Background collection inactive','awaiting-first-run':'Waiting for first worker receipt','delayed':'Background collection delayed','blocked':'Background collection blocked'})[h.status]||'Background collection unconfirmed';
}
