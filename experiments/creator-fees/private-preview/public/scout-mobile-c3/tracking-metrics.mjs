import {HORIZONS} from './new-pairs-contract.mjs';
const finite=x=>typeof x==='number'&&Number.isFinite(x);
const median=a=>{const b=[...a].sort((x,y)=>x-y),n=b.length;return n?b[(n-1)>>1]/2+b[n>>1]/2:null;};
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
