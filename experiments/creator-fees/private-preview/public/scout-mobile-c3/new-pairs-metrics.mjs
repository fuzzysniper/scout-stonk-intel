import {HORIZONS,POLICY} from './new-pairs-contract.mjs';
const median=a=>{if(!a.length)return null;const b=[...a].sort((x,y)=>x-y);return (b[(b.length-1)>>1]+b[b.length>>1])/2;};
export function stats(rows,h,now){
  const mature=rows.filter(r=>now>r.at+HORIZONS[h]+POLICY.graceMs||r.outcomes[h]);
  const seen=mature.filter(r=>r.outcomes[h]?.state==='observed');
  const values=seen.map(r=>r.outcomes[h].pct);
  return {total:rows.length,matured:mature.length,observed:seen.length,missing:mature.length-seen.length,pending:rows.length-mature.length,
    medianPct:median(values),meanPct:values.length?values.reduce((a,b)=>a+b,0)/values.length:null,worstObservedPct:values.length?Math.min(...values):null,
    frequency:Object.fromEntries([25,50,100,200].map(n=>{const hits=values.filter(x=>x>=n).length;return [n,{hits,observedDenominator:seen.length,maturedDenominator:mature.length,
      observedFraction:seen.length?hits/seen.length:null,allMaturedBounds:mature.length?[hits/mature.length,(hits+mature.length-seen.length)/mature.length]:null}];})),
    missingPolicy:'Unknown; not zero return, not proven failed exit. Bounds are sensitivity, not estimated probabilities.'};
}
export function sampled(r){
  if(!r.baselineUsd)return null;
  const points=Object.values(r.outcomes).filter(o=>o.state==='observed').sort((a,b)=>a.receiptAt-b.receiptAt);
  if(!points.length)return null;
  let high=r.baselineUsd,dd=0,peakAt=r.at,low=0;
  for(const p of points){if(p.priceUsd>high){high=p.priceUsd;peakAt=p.receiptAt;}dd=Math.min(dd,100*(p.priceUsd/high-1));low=Math.min(low,p.pct);}
  return {points:points.length,maxGainPct:100*(high/r.baselineUsd-1),adverseFromEntryPct:low,peakToTroughPct:dd,
    timeToSampledPeakMs:peakAt-r.at,liquidityChangePct:r.row.liquidityUsd>0&&points.at(-1).liquidityUsd!==null?100*(points.at(-1).liquidityUsd/r.row.liquidityUsd-1):null,
    discoveryPrecededSampled25:points.some(p=>p.pct>=25)?true:null,
    discoveryPrecededActualMove:'unknown; pre-discovery and between-sample paths unavailable',completeIntraperiodHigh:false};
}
