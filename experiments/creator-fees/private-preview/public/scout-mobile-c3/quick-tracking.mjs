
import {isMint,fresh,finite,count} from '../scout-forensics/model.mjs';
import {eligibleCheck,decisionView} from './quick-adapter.mjs';
export const TRACKING_VERSION='scout-quick-tracking/1';
export const QUICK_HORIZONS=[1,5,15,60,360,1440];
const need=(ok,why)=>{if(!ok)throw Error(why);};
const instant=x=>Number.isSafeInteger(x)&&x>0;
const near=(a,b)=>finite(a)&&Math.abs(a-b)<=Math.max(1e-7,Math.abs(b)*1e-9);
export const horizonLabel=h=>h<60?h+'m':h/60+'h';
export function readPublicReport(report,now){
 need(report&&JSON.stringify(report).length<=2000000,'Report exceeds 2 MB.');
 need(['radar-pilot-1','radar-discovery-2'].includes(report.version)&&instant(report.asOf)&&report.asOf<=now+15000&&Array.isArray(report.quick)&&report.quick.length<=2500,'Unsupported public report.');
 const keys=new Set();
 const rows=report.quick.map(r=>{
  need(r.quick==='quick/1'&&isMint(r.mint)&&isMint(r.pair)&&['signal','control'].includes(r.kind)&&instant(r.scan)&&instant(r.decided)&&instant(r.at)&&r.scan<=r.decided&&r.decided<=r.at&&r.at<=report.asOf,'Invalid discovery identity or clock.');
  need(r.key===r.scan+'/'+r.mint&&!keys.has(r.key),'Duplicate or unbound discovery.');keys.add(r.key);
  need(r.decision?.version==='quick/1'&&['unknown','watch','pass','momentum'].includes(r.decision.state),'Unknown decision version.');
  need(r.decision.state==='unknown'||decisionView(r.decision,{mint:r.mint,now:r.decided}).state===r.decision.state,'Invalid recorded decision.');
  const baseline=finite(r.entry)&&r.entry>0&&instant(r.t)&&r.t>=r.decided&&r.t<=r.at&&r.t<=r.decided+30000;
  need(baseline||r.entry===null&&r.t===null,'Invalid post-classification baseline.');
  need(Array.isArray(r.checks)&&r.checks.length===6&&new Set(r.checks.map(c=>c.h)).size===6,'Incomplete horizon accounting.');
  const checks=r.checks.map(c=>{
   need(QUICK_HORIZONS.includes(c.h),'Unknown horizon.');
   const due=baseline?r.t+c.h*60000:null,end=baseline?due+(c.h===1?60000:180000):null;
   if(c.state==='seen'){
    need(baseline&&c.quick==='quick/1'&&c.key===r.key&&c.due===due&&instant(c.at)&&c.at>=due&&c.at<=end&&c.at<=report.asOf&&finite(c.price)&&c.price>0&&near(c.pct,(c.price/r.entry-1)*100),'Unbound, late or conflicting outcome.');
   }else{
    need(c.due===due&&c.end===end&&c.state===(!baseline?'no baseline':report.asOf>end?'missed':report.asOf<due?'pending':'due'),'Incorrect missing-observation status.');
   }
   return {...c};
  });
  return {...r,checks,cohort:'public',source:'Supplied public collector report',preliminary:true};
 });
 return {version:TRACKING_VERSION,asOf:report.asOf,stale:!fresh(report.asOf,now),rows,health:{background:'UNCONFIRMED',lastReceipt:rows.length?Math.max(...rows.map(r=>r.at),...rows.flatMap(r=>r.checks.filter(c=>c.state==='seen').map(c=>c.at))):null,
  scans:count(report.run?.scans)?report.run.scans:null,errors:count(report.run?.errors)?report.run.errors:null,source:'Supplied report; no authenticated collector-health endpoint.'}};
}
export function createPrivateLog(){
 const rows=new Map();
 return {
  record(item,decision,now){
   if(!eligibleCheck(item,now)||rows.has(item.mint))return false;
   if(rows.size>=100)return false;
   // Existing manual endpoints return no eligible post-decision price. Never use MCAP as price.
   rows.set(item.mint,{quick:'quick/1',key:'private/'+now+'/'+item.mint,mint:item.mint,pair:item.market.pair,kind:'manual',cohort:'private',at:now,decided:now,entry:null,t:null,source:'Private browser check · this tab only',decision,
    checks:QUICK_HORIZONS.map(h=>({h,due:null,end:null,state:'no baseline'})),marketAt:item.market.fetched});
   return true;
  },
  rows(){return structuredClone([...rows.values()]);},
  clear(){rows.clear();}
 };
}
export function summarize(rows,h){
 const checks=rows.map(r=>r.checks.find(c=>c.h===h));
 const seen=checks.filter(c=>c?.state==='seen'),values=seen.map(c=>c.pct).sort((a,b)=>a-b);
 const n=values.length,positive=values.filter(x=>x>0).length;
 return {total:rows.length,observed:n,positive,median:n?n%2?values[(n-1)/2]:(values[n/2-1]+values[n/2])/2:null,hitRate:n?100*positive/n:null,
  missing:checks.filter(c=>!c||['missed','no baseline'].includes(c.state)).length,noBaseline:checks.filter(c=>c?.state==='no baseline').length,pending:checks.filter(c=>c&&['pending','due'].includes(c.state)).length};
}
