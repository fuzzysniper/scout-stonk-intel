
import {FAMILY,count,finite,isMint,stamp} from './model.mjs';
export const HORIZONS={'5m':5,'15m':15,'30m':30,'1h':60,'3h':180,'6h':360,'12h':720,'24h':1440,'48h':2880};
export const median=values=>{const a=[...values].sort((a,b)=>a-b),n=a.length;return n?(a[(n-1)>>1]+a[n>>1])/2:null;};
const validPct=p=>finite(p)&&p>=-100;
const check=(v,m)=>{if(!v)throw Error(m);};
function stats(row,total){
 check(row&&row.total===total&&[row.observed,row.missed,row.pending].every(count)&&row.observed+row.missed+row.pending===total,'Invalid outcome denominator');
 check(row.observed===0?row.medianPct===null:validPct(row.medianPct),'Invalid median');
 return {total,observed:row.observed,missed:row.missed,pending:row.pending,medianPct:row.medianPct,matured:row.observed+row.missed};
}
export function adaptWorkerReport(report,{synthetic=false}={}){
 check(report?.version==='radar-pilot-1'&&count(report.asOf)&&count(report.signals)&&count(report.controls)&&report.controls<=report.signals&&report.unmatched===report.signals-report.controls,'Unsupported worker report');
 check(report.signals<=100000&&report.controls<=100000,'Oversized cohort');
 const rows=[];
 for(const h of Object.keys(HORIZONS)){
  const r=report.score?.[h];check(r,'Missing worker horizon');
  const signals=stats(r.signals,report.signals),controls=stats(r.controls,report.controls);
  check(count(r.paired)&&r.paired<=Math.min(signals.observed,controls.observed),'Invalid paired denominator');
  check(r.paired===0?r.medianSpreadPoints===null:finite(r.medianSpreadPoints),'Invalid comparison');
  rows.push({h,signals,controls,paired:r.paired,spread:r.medianSpreadPoints});
 }
 const bestWorst={};
 if(report.records!==undefined){
  check(Array.isArray(report.records)&&report.records.length<=10000,'Oversized records');
  for(const h of Object.keys(HORIZONS)){
   const entries=report.records.filter(r=>r.kind==='signal'&&validPct(r.checkpoints?.[h]?.pct)&&isMint(r.mint)).map(r=>({mint:r.mint,pct:r.checkpoints[h].pct}));
   const matching=rows.find(r=>r.h===h);
   // Do not attach an extrema sample to an incompatible aggregate.
   check(entries.length===matching.signals.observed&&median(entries.map(r=>r.pct))===matching.signals.medianPct,'Detail/aggregate conflict');
   entries.sort((a,b)=>a.pct-b.pct);bestWorst[h]=entries.length?{worst:entries[0],best:entries.at(-1)}:null;
  }
 }
 return {version:'scout-performance-view/1',mode:synthetic?'synthetic':'imported-local-report',family:report.version,asOf:report.asOf,signals:report.signals,
  rows,bestWorst,monitoring:{hosted:'INACTIVE_IN_THIS_PROTOTYPE',lastScan:null,reason:'Report time is not a scan time. No monitoring-health contract is connected.'},
  limitation:'Supplied local worker report, not independently authenticated. Price changes before costs; unmatched and missing outcomes can bias results. No predictive-edge claim.'};
}
export function adaptBrowserLog(file,{synthetic=false}={}){
 check(FAMILY.includes(file?.version)&&count(file.exportedAt)&&Array.isArray(file.log)&&file.log.length<=500,'Unsupported browser export');
 const seen=new Set(),records=[];
 for(const e of file.log){
  check(e.version===file.version&&isMint(e.mint)&&isMint(e.pair)&&finite(e.priceUsd)&&e.priceUsd>0&&count(e.observedAt)&&e.observedAt<=file.exportedAt,'Invalid browser entry');
  const id=e.mint+':'+e.observedAt;check(!seen.has(id),'Duplicate browser observation');seen.add(id);records.push(e);
 }
 const rows=[];
 for(const h of ['5m','15m','1h','6h','24h']){
  const values=[];let missed=0,pending=0;
  for(const e of records){
   const c=e.checkpoints?.[h],due=e.observedAt+HORIZONS[h]*60000;
   if(c===null){check(file.exportedAt>due+180000,'Premature missed outcome');missed++;continue;}
   if(c===undefined){if(file.exportedAt>due+180000)missed++;else pending++;continue;}
   check(finite(c.priceUsd)&&c.priceUsd>0&&count(c.observedAt)&&c.observedAt>=due&&c.observedAt<=due+180000&&c.observedAt<=file.exportedAt,'Invalid quote window');
   const pct=(c.priceUsd-e.priceUsd)/e.priceUsd*100;
   check(validPct(c.returnPct)&&Math.abs(pct-c.returnPct)<=1e-7,'Stored return mismatch');
   values.push({mint:e.mint,pct});
  }
  values.sort((a,b)=>a.pct-b.pct);
  rows.push({h,signals:{total:records.length,observed:values.length,missed,pending,matured:values.length+missed,medianPct:median(values.map(x=>x.pct))},controls:null,paired:null,spread:null,
   bestWorst:values.length?{worst:values[0],best:values.at(-1)}:null});
 }
 return {version:'scout-performance-view/1',mode:synthetic?'synthetic':'browser-local-import',family:file.version,asOf:file.exportedAt,signals:records.length,rows,bestWorst:Object.fromEntries(rows.map(x=>[x.h,x.bestWorst])),
  monitoring:{hosted:'INACTIVE_IN_THIS_PROTOTYPE',lastScan:null,reason:'An exported phone log does not establish the last complete scan or monitoring health.'},
  limitation:'Browser-local observations only. No controls, missing intervals, selection bias and price changes before costs. Separate from B’s prospective cohort.'};
}
export function performanceImport(input,options={}){return input?.schema==='scout-radar-observation/2'?adaptHostedReport(input,options):input?.score?adaptWorkerReport(input):adaptBrowserLog(input);}

export const B314_HEAD='d7d6c8c33410e570918801973587ade90864ced0';
export function adaptHostedReport(report,{family=null,synthetic=false}={}){
 check(report?.schema==='scout-radar-observation/2'&&report.activate===false,'Unsupported hosted report or activation flag');
 const mode=synthetic?'synthetic':'imported-hosted-v2-report';
 const noData=['inactive','unavailable','unauthorized','invalid_request','method_denied','not_found'];
 if(report.state!==undefined){
  check(noData.includes(report.state),'Unknown response state');
  return {version:'scout-performance-view/1',mode,empty:true,reportState:report.state,availableFamilies:[],rows:[],
   limitation:'No report received. No results or zero counts inferred. Do not enter service tokens in the browser.'};
 }
 const h=report.health,p=report.performance;
 check(h&&['inactive','stopped','missed_runs','uncertain','degraded','observing'].includes(h.state)&&count(h.asOf)&&h.asOf>0,'Invalid monitoring health');
 check(['inactive','enabled'].includes(report.workerGate)&&p?.genuineEdgeEstablished===false&&p.versions&&typeof p.versions==='object','Invalid V2 evidence scope');
 for(const k of ['missedRuns','spentRequests','uncertainRequests','failedRequests','maturedObservations','missingObservations','observedOutcomes','pendingObservations','tokensObserved','signalsGenerated','purgedEntries'])check(count(h[k]),'Invalid health counter');
 check(h.lastSuccessfulScan===null||count(h.lastSuccessfulScan)&&h.lastSuccessfulScan>0&&h.lastSuccessfulScan<=h.asOf,'Invalid scan clock');
 const families=Object.keys(p.versions);check(families.length<=2&&families.every(x=>FAMILY.includes(x)),'Unknown family');
 const monitoring={hosted:'INACTIVE_IN_THIS_PROTOTYPE',reportedState:h.state,workerGate:report.workerGate,lastScan:h.lastSuccessfulScan,asOf:h.asOf,
  reason:'Imported snapshot of worker health; not a live connection or permission to activate.',missedRuns:h.missedRuns,failedRequests:h.failedRequests,uncertainRequests:h.uncertainRequests};
 if(!families.length)return {version:'scout-performance-view/1',mode,empty:true,reportState:'no_cohorts',availableFamilies:[],monitoring,rows:[],limitation:'No retained cohorts in this supplied report. Hosted monitoring remains inactive in this prototype.'};
 const selected=family??families[0];check(families.includes(selected),'Requested family unavailable');
 const selectedVersion=p.versions[selected],rows=[];
 function score(x){
  check(x&&[x.total,x.matured,x.observed,x.missing,x.pending,x.awaitingWithinGrace].every(count),'Invalid V2 denominator');
  check(x.total===x.matured+x.pending&&x.matured===x.observed+x.missing+x.awaitingWithinGrace,'Contradictory V2 denominator');
  check(x.observed===0?x.medianPct===null:validPct(x.medianPct),'Invalid V2 median');
  check(x.executionReturns===null,'Execution returns outside this display contract');
  return {total:x.total,matured:x.matured,observed:x.observed,missed:x.missing,pending:x.pending,awaitingWithinGrace:x.awaitingWithinGrace,medianPct:x.medianPct};
 }
 let signals=null,controls=null;
 for(const horizon of Object.keys(HORIZONS)){
  const x=selectedVersion.horizons?.[horizon];check(x,'Missing V2 horizon');
  const s=score(x.signal),c=score(x.control);score(x.near);score(x.eligible);
  signals??=s.total;controls??=c.total;check(s.total===signals&&c.total===controls,'Cross-horizon cohort mismatch');
  const m=x.matched;check(m&&[m.signals,m.matched,m.unmatched,m.jointlyObserved,m.missingPairOutcome].every(count),'Invalid matched counts');
  check(m.signals===signals&&m.matched===controls&&m.unmatched===signals-controls&&m.jointlyObserved<=Math.min(s.observed,c.observed)&&m.missingPairOutcome===m.matched-m.jointlyObserved,'Invalid matched denominator');
  check(m.jointlyObserved===0?m.medianSpreadPoints===null:finite(m.medianSpreadPoints),'Invalid paired spread');
  rows.push({h:horizon,signals:s,controls:c,paired:m.jointlyObserved,spread:m.medianSpreadPoints});
 }
 return {version:'scout-performance-view/1',mode,family:selected,availableFamilies:families,asOf:h.asOf,signals,rows,bestWorst:{},monitoring,
  limitation:'Imported B V2 snapshot; not independently authenticated. Spot returns before costs, missing and grace outcomes, overlapping cohorts and selection bias. No genuine edge established. Best/worst token identities are not supplied by this compact contract.'};
}
