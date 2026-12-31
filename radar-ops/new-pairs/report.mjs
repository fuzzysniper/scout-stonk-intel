import {VERSION,HORIZONS,STATES,POLICY,RULE_HASH} from './contract.mjs';
import {stopped} from './journal.mjs';
const median=a=>{if(!a.length)return null;const b=[...a].sort((x,y)=>x-y);return (b[(b.length-1)>>1]+b[b.length>>1])/2;};
function stats(rows,h,now){
  const mature=rows.filter(r=>now>r.at+HORIZONS[h]+POLICY.graceMs||r.outcomes[h]);
  const seen=mature.filter(r=>r.outcomes[h]?.state==='observed');
  const values=seen.map(r=>r.outcomes[h].pct);
  return {total:rows.length,matured:mature.length,observed:seen.length,missing:mature.length-seen.length,pending:rows.length-mature.length,
    medianPct:median(values),meanPct:values.length?values.reduce((a,b)=>a+b,0)/values.length:null,worstObservedPct:values.length?Math.min(...values):null,
    frequency:Object.fromEntries([25,50,100,200].map(n=>{const hits=values.filter(x=>x>=n).length;return [n,{hits,observedDenominator:seen.length,maturedDenominator:mature.length,
      observedFraction:seen.length?hits/seen.length:null,allMaturedBounds:mature.length?[hits/mature.length,(hits+mature.length-seen.length)/mature.length]:null}];})),
    missingPolicy:'Unknown; not zero return, not proven failed exit. Bounds are sensitivity, not estimated probabilities.'};
}
function sampled(r){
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
export function report(db,now=Date.now()){
  const rows=db.prepare('SELECT raw,mint FROM decisions ORDER BY at,mint').all().map(d=>({...JSON.parse(d.raw),mint:d.mint,outcomes:{}}));
  const index=new Map(rows.map(r=>[r.mint,r]));
  for(const o of db.prepare('SELECT * FROM outcomes ORDER BY due').all())index.get(o.mint).outcomes[o.h]={state:o.state,due:o.due,...JSON.parse(o.raw)};
  for(const r of rows)r.sampled=sampled(r);
  const pairs=db.prepare('SELECT * FROM controls').all();
  const mode=db.prepare('SELECT mode FROM config').get().mode;
  return {version:VERSION,ruleHash:RULE_HASH,asOf:now,mode,active:false,sourceGo:false,
    genuineSampleCount:mode==='public-research'?rows.length:0,syntheticSampleCount:mode==='synthetic'?rows.length:0,
    genuineEligibleCount:mode==='public-research'?rows.filter(r=>r.eligibility==='eligible').length:0,
    genuineCandidateCount:mode==='public-research'?rows.filter(r=>r.state==='QUICK FLIP CANDIDATE').length:0,
    coverage:'Partial candidate feed; not all Solana launches. Pool creation does not establish token launch.',
    health:{stopped:stopped(db),lastScan:db.prepare('SELECT max(at) at FROM scans').get().at,scans:db.prepare('SELECT count(*) n FROM scans').get().n,
      requests:db.prepare('SELECT count(*) n FROM claims').get().n,uncertain:db.prepare('SELECT count(*) n FROM claims c LEFT JOIN finishes f ON c.id=f.id WHERE f.id IS NULL').get().n,
      rejectedRows:db.prepare('SELECT raw FROM scans').all().reduce((n,s)=>n+JSON.parse(s.raw).rejected,0)},
    performance:Object.fromEntries(STATES.map(s=>[s,Object.fromEntries(Object.keys(HORIZONS).map(h=>[h,stats(rows.filter(r=>r.state===s),h,now)]))])),
    matchedControls:{method:'Same first-scan, quote and stage; nearest pre-outcome age/log-cap/log-liquidity; without replacement. Controls never excluded for later outcomes.',
      pairs:pairs.length,unmatched:rows.filter(r=>r.state==='QUICK FLIP CANDIDATE').length-pairs.length,
      horizons:Object.fromEntries(Object.keys(HORIZONS).map(h=>{const spreads=pairs.filter(p=>index.get(p.signal).outcomes[h]?.state==='observed'&&index.get(p.control).outcomes[h]?.state==='observed').map(p=>index.get(p.signal).outcomes[h].pct-index.get(p.control).outcomes[h].pct);return [h,{pairs:pairs.length,observed:spreads.length,missing:pairs.length-spreads.length,medianSpreadPoints:median(spreads)}];}))},
    execution:{state:'unavailable',reason:'Reported spot prices are not executable fills. No exact-size two-sided quote, verified fee schedule or failure evidence.',netReturns:null},
    limitations:['Experimental classifications, not recommendations or demonstrated edge','Missing, unpriced and conflict outcomes retained; disappearance is not an observed zero','Sampled extrema only; six checkpoints can miss a pump and reversal','Exact mint never re-enrolled after migration or later price movement','No conviction classification without a separately reviewed adequate-evidence rule'],rows};
}
