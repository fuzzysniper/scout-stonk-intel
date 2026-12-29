import {isMint} from '../../private-preview/lib/contract.mjs';
import {HORIZONS,positive,need} from './contract.mjs';
const mean=v=>v.length?v.reduce((a,b)=>a+b,0)/v.length:null;
export function median(v){if(!v.length)return null;const s=[...v].sort((a,b)=>a-b);return (s[(s.length-1)>>1]+s[s.length>>1])/2}
const percentile=(v,p)=>{const s=[...v].sort((a,b)=>a-b);return s[Math.floor((s.length-1)*p)]??null};
// Fixed day-block resampling, not independent-coin confidence. Small/regime-concentrated data withheld.
export function uncertainty(records){
 const blocks=new Map();for(const r of records){const key=Math.floor(r.at/86400000);if(!blocks.has(key))blocks.set(key,[]);blocks.get(key).push(r.value)}
 if(records.length<100||blocks.size<20)return {state:'insufficient',days:blocks.size,method:'UTC-day cluster bootstrap',mean95:null,median95:null};
 const days=[...blocks.values()],means=[],medians=[];let seed=20261229;
 const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 for(let b=0;b<500;b++){const values=[];for(let i=0;i<days.length;i++)values.push(...days[Math.floor(random()*days.length)]);means.push(mean(values));medians.push(median(values))}
 return {state:'descriptive_interval',days:days.length,method:'UTC-day cluster bootstrap; 500 replicates; fixed seed20261229',mean95:[percentile(means,.025),percentile(means,.975)],median95:[percentile(medians,.025),percentile(medians,.975)],limitation:'day clustering does not remove multiday regime dependence, selection or heavy-tail instability'};
}
export function performance(view,now,{includePaths=false}={}){
 const outcomes=new Map(view.outcomes.map(o=>[o.entry+':'+o.h,o])),versions={};
 const ret=(e,h)=>{const q=outcomes.get(e.id+':'+h);if(q?.state!=='observed'||!Number.isSafeInteger(Number(q.seen))||Number(q.seen)<Number(e.at)+HORIZONS[h]*60000||Number(q.seen)>Number(e.at)+HORIZONS[h]*60000+180000||Number(q.seen)>now||!positive(q.payload?.priceUsd)||!positive(e.payload?.priceUsd))return null;const r=(q.payload.priceUsd/e.payload.priceUsd-1)*100;return Number.isFinite(r)?r:null};
 function stats(group,h){const measured=group.map(e=>({e,value:ret(e,h)})).filter(x=>x.value!==null),values=measured.map(x=>x.value);
  const due=group.filter(e=>Number(e.at)+HORIZONS[h]*60000<=now).length;
  const missing=group.filter(e=>ret(e,h)===null&&(outcomes.get(e.id+':'+h)?.state==='missing'||now>Number(e.at)+HORIZONS[h]*60000+180000)).length;
  const positiveCount=values.filter(x=>x>0).length;const gains=[...values].filter(x=>x>0).sort((a,b)=>b-a);
  return {total:group.length,matured:due,observed:values.length,missing,pending:group.length-due,awaitingWithinGrace:due-values.length-missing,
   meanPct:mean(values),medianPct:median(values),positiveCount,positiveRateObserved:values.length?positiveCount/values.length:null,
   positiveRateMaturedBounds:due?[positiveCount/due,(positiveCount+due-values.length)/due]:null,
   thresholdCounts:Object.fromEntries([25,50,100,200].map(t=>[t,values.filter(x=>x>=t).length])),p05:percentile(values,.05),worstPct:values.length?Math.min(...values):null,
   largestWinnerShareOfPositiveReturns:gains.length?gains[0]/gains.reduce((a,b)=>a+b,0):null,
   uncertainty:uncertainty(measured.map(x=>({at:Number(x.e.at),value:x.value}))),executionReturns:null};
 }
 for(const version of [...new Set(view.entries.map(e=>e.version))].sort()){
  const entries=view.entries.filter(e=>e.version===version),signals=entries.filter(e=>e.role==='signal'),controls=entries.filter(e=>e.role==='control'),index=new Map(signals.map(e=>[e.id,e]));
  const horizons={};for(const h of Object.keys(HORIZONS)){
   const pairs=controls.map(c=>({c,s:index.get(c.parent)})).filter(x=>x.s);const spreads=pairs.filter(x=>ret(x.c,h)!==null&&ret(x.s,h)!==null).map(x=>({at:Number(x.s.at),value:ret(x.s,h)-ret(x.c,h)}));
   horizons[h]={...Object.fromEntries(['signal','control','near','eligible'].map(role=>[role,stats(entries.filter(e=>e.role===role),h)])),
    matched:{signals:signals.length,matched:controls.length,unmatched:signals.length-controls.length,jointlyObserved:spreads.length,missingPairOutcome:controls.length-spreads.length,meanSpreadPoints:mean(spreads.map(x=>x.value)),medianSpreadPoints:median(spreads.map(x=>x.value)),outperformRate:spreads.length?spreads.filter(x=>x.value>0).length/spreads.length:null,uncertainty:uncertainty(spreads)}};
  }
  const paths=entries.map(e=>{const values=[{h:'entry',value:0,elapsed:0,liquidity:e.payload.liquidity}];for(const h of Object.keys(HORIZONS)){const value=ret(e,h);if(value!==null)values.push({h,value,elapsed:Number(outcomes.get(e.id+':'+h).seen)-Number(e.at),liquidity:outcomes.get(e.id+':'+h).payload.liquidity})}
   const gain=values.map(x=>x.value),liq=values.map(x=>x.liquidity).filter(x=>Number.isFinite(x)&&x>=0);
   return {entry:e.id,role:e.role,points:values.length-1,sampledMaxPct:Math.max(...gain),sampledAdversePct:Math.min(...gain),firstObservedExpansion:Object.fromEntries([25,50,100,200].map(t=>[t,values.find(x=>x.value>=t)?.h??null])),firstObservedExpansionMs:Object.fromEntries([25,50,100,200].map(t=>[t,values.find(x=>x.value>=t)?.elapsed??null])),liquidityDeteriorationPct:positive(e.payload.liquidity)&&liq.length>1?(Math.min(...liq)/e.payload.liquidity-1)*100:null};});
  const sampled=Object.fromEntries(['signal','control','near','eligible'].map(role=>{const x=paths.filter(p=>p.role===role&&p.points>0);return [role,{withAnyCheckpoint:x.length,meanSampledMaxPct:mean(x.map(p=>p.sampledMaxPct)),medianTimeToObservedExpansionMs:Object.fromEntries([25,50,100,200].map(t=>[t,median(x.map(p=>p.firstObservedExpansionMs[t]).filter(v=>v!==null))])),medianSampledAdversePct:median(x.map(p=>p.sampledAdversePct)),meanLiquidityDeteriorationPct:mean(x.map(p=>p.liquidityDeteriorationPct).filter(v=>v!==null)),firstExpansionCounts:Object.fromEntries([25,50,100,200].map(t=>[t,Object.fromEntries(Object.keys(HORIZONS).map(h=>[h,x.filter(p=>p.firstObservedExpansion[t]===h).length]))]))}]}));
  versions[version]={horizons,sampled,...(includePaths?{sampledPaths:paths}:{}),warning:'Spot-price changes before costs. Sampled maxima/minima are not intraperiod highs/lows; absent pair is not confirmed token death. Cohorts overlap across roles/versions and time.'};
 }
 return {versions,genuineEdgeEstablished:false,observationBasis:'retrieved pair snapshots; source generation/fillability unknown',disappearedConfirmed:0};
}
// Requires independent exact-size executable evidence; market cap/liquidity/candle prices are insufficient.
export function executionScenario(entry,exit,size){
 need([100,500,1000].includes(size),'UNSUPPORTED_SIZE');
 const missing={state:'unavailable',positionUsd:size,estimatedNetReturnPct:null,reason:'exact-size execution evidence missing; no inference from spot/liquidity'};
 const valid=q=>typeof q?.synthetic==='boolean'&&isMint(q.mint)&&isMint(q.pair)&&typeof q.source==='string'&&q.source.length>0&&q.source.length<=100&&/^[a-f0-9]{64}$/.test(q.responseSha256??'')&&Number.isSafeInteger(q.observedAt)&&q.observedAt>0&&Number.isSafeInteger(q.expiresAt)&&q.observedAt<=q.expiresAt&&q.expiresAt-q.observedAt<=60000&&q.conversionEvidence==='same_quote_usd_at_receipt'&&q.evidence==='exact_size_quote'&&q.feesComplete===true&&q.slippageIncluded===true&&q.routeRestrictionsKnown===true&&Number.isFinite(q.transactionCostUsd)&&q.transactionCostUsd>=0;
 if(!valid(entry)||!valid(exit)||entry.mint!==exit.mint||entry.pair!==exit.pair||entry.side!=='buy'||exit.side!=='sell'||entry.inputUsd!==size||!positive(entry.outputTokens)||exit.inputTokens!==entry.outputTokens||!Number.isFinite(exit.outputUsd)||exit.outputUsd<0||exit.observedAt<=entry.observedAt||entry.failure!==false||exit.failure!==false)return missing;
 return {state:'estimated_not_executed',positionUsd:size,estimatedNetReturnPct:100*(exit.outputUsd-entry.transactionCostUsd-exit.transactionCostUsd-size)/size,
  scenarioFullExitLossPct:100*(-size-entry.transactionCostUsd-exit.transactionCostUsd)/size,warning:'Quote availability is not a fill; taxes, route, price movement, failure and opportunity costs can differ',synthetic:entry.synthetic||exit.synthetic};
}
export function health(view,now){const c=view.control,p=view.policy,last=Number(c.last_tick)||null;
 const overdue=Math.max(0,Math.floor((now-(last??p?.startsAt??now))/60000)-1);const recent=view.runs[0];
 const staleScan=!c.last_success||now-Number(c.last_success)>2*(p?.scanSeconds??300)*1000;
 const outcomes=new Map(view.outcomes.map(o=>[o.entry+':'+o.h,o]));let matured=0,missing=0,observed=0;for(const e of view.entries)for(const [h,m] of Object.entries(HORIZONS)){const due=Number(e.at)+m*60000;if(due<=now){matured++;const o=outcomes.get(e.id+':'+h);if(o?.state==='observed')observed++;else if(o?.state==='missing'||now>due+180000)missing++}}
 const state=c.stopped?'stopped':!c.enabled||!p||now<p.startsAt||now>=p.endsAt?'inactive':overdue>=2?'missed_runs':recent?.status==='uncertain'||recent?.status==='running'&&now>Number(c.lease_until)?'uncertain':recent?.summary?.errors?.length||staleScan?'degraded':'observing';
 return {state,asOf:now,lastSuccessfulScan:Number(c.last_success)||null,nextScheduledTick:state==='inactive'||state==='stopped'?null:(Math.floor(now/60000)+1)*60000,
  nextScheduledScan:p&&state!=='inactive'&&state!=='stopped'?(Math.floor(now/(p.scanSeconds*1000))+1)*p.scanSeconds*1000:null,
  missedRuns:Number(c.missed_runs)+overdue,spentRequests:Number(c.spent),uncertainRequests:Number(view.requests.uncertain),failedRequests:Number(view.requests.failed),
  maturedObservations:matured,missingObservations:missing,observedOutcomes:observed,pendingObservations:view.entries.length*9-matured,tokensObserved:new Set(view.entries.map(e=>e.mint)).size,signalsGenerated:view.entries.filter(e=>e.role==='signal').length,purgedEntries:Number(c.purged),
  coverage:{scans:view.coverage.length,complete:view.coverage.filter(x=>x.coverage?.complete===true).length,evaluatedRows:view.coverage.reduce((n,x)=>n+(x.coverage?.checked??0),0),recent:view.coverage.slice(-10)},denominators:{recentGapEvents:view.gaps.slice(0,10),retainedGapEventsReported:view.gaps.length},retention:'90-day detail; lifetime request/enrollment counters and permanent STOP retained'};
}
