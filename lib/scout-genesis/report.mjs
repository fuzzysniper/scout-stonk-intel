import {entries,exitOutcome,sampled} from './economics.mjs';
import {HORIZONS,SIZES,PROTOCOL_DIGEST,mint,integer,finite,freshAtReceipt} from './protocol.mjs';
import {need} from './crypto.mjs';
import {venueRecords} from './bridge/evidence.mjs';
const median=a=>{const b=[...a].sort((x,y)=>x-y);return b.length?(b[Math.floor((b.length-1)/2)]+b[Math.floor(b.length/2)])/2:null;};
export function indexView(raw,owner,codec){
 need(raw.status==='available'&&Array.isArray(raw.rows),'genesis_index');
 return {version:'genesis-index/1',asOf:Date.parse(raw.at),total:raw.total,truncated:raw.total>raw.rows.length,sourceGo:false,rows:raw.rows.map(r=>{
  need(r.owner===owner);const input=r.sealed?codec.open(owner,r.id,'input',r.sealed):null;
  return {id:r.id,mint:input?.mint??null,acceptedAt:Date.parse(r.accepted_at),primary:r.primary_sample,purged:r.purged,states:r.states};
 })};
}
export function tracking(raw,owner,codec){
 need(raw.status==='available'&&Array.isArray(raw.rows),'genesis_view');
 const rows=raw.rows.map(r=>{
  need(r.owner===owner);
  const values=Object.fromEntries(r.payloads.map(p=>[p.kind,codec.open(owner,r.id,p.kind,p.sealed)]));
  const initial=values['e0/initial']??null,at=Date.parse(r.accepted_at),positions=entries(initial,at);
  const episodes=r.episodes.map(ep=>{
   const baseline=values[ep.baseline_kind]??null;
   return {episode:ep.episode,observedAt:Date.parse(ep.at),stage:baseline?.stage??'UNKNOWN',baselineState:baseline?.priceVerified&&baseline.priceUsd>0&&freshAtReceipt(baseline)?'priced':'unavailable',baseline,independentMint:false};
  });
  const graduation=Object.values(values).filter(e=>e?.graduation).sort((a,b)=>a.receivedAt-b.receivedAt).at(0)?.graduation??null;
  const checkpoints=r.jobs.map(j=>{
   const e=values[j.kind]??null;
   const baseline=episodes.find(ep=>ep.episode===Number(j.kind[1]))?.baseline;
   const comparable=e&&baseline&&e.pool===baseline.pool&&e.quoteMint===baseline.quoteMint&&e.priceVerified===true&&baseline.priceVerified===true&&freshAtReceipt(e)&&freshAtReceipt(baseline);
   return {kind:j.kind,dueAt:Date.parse(j.due),deadline:Date.parse(j.deadline),state:j.state,reason:j.reason,evidence:e,freshness:e?(e.sourceAt===null?'unknown':freshAtReceipt(e)?'fresh-at-receipt':'stale-at-receipt'):'unavailable',
    priceReturn:comparable&&baseline.priceUsd>0&&e.priceUsd!==null?e.priceUsd/baseline.priceUsd-1:null,
    liquidityChange:comparable&&baseline.liquidityUsd>0&&e.liquidityUsd!==null?e.liquidityUsd/baseline.liquidityUsd-1:null,
    economics:SIZES.map((sizeUsd,i)=>({sizeUsd,...exitOutcome(positions[i],e,graduation)}))};
  });
  return {id:r.id,mint:values.input?.mint??null,acceptedAt:at,primary:r.primary_sample,purged:r.purged,initial,positions,episodes,checkpoints,
   ...(checkpoints.some(j=>j.evidence?.adapterEvidence)?{venueRecords:venueRecords({checkpoints})}:{}),
   excursions:SIZES.map((sizeUsd,i)=>({sizeUsd,...sampled(checkpoints.filter(j=>j.kind.startsWith('e0/')&&!['e0/initial','e0/event'].includes(j.kind)).map(j=>j.economics[i]),positions[i].position?.enteredAt??at)}))};
 });
 return {version:'genesis-tracking/1',asOf:Date.parse(raw.at),protocolDigest:PROTOCOL_DIGEST,sourceGo:false,rows,total:raw.total,truncated:raw.total>rows.length,retentionDays:7,genuinePrimaryCount:rows.filter(r=>r.primary&&r.initial?.synthetic===false).length,unverifiedOrMissing:rows.filter(r=>!r.initial).length};
}
export function performance(view){
 const primary=view.rows.filter(r=>r.primary),byHorizon={};
 for(const h of Object.keys(HORIZONS))byHorizon[h]=SIZES.map(sizeUsd=>{
  const results=primary.map(r=>r.checkpoints.find(j=>j.kind==='e0/'+h)?.economics.find(x=>x.sizeUsd===sizeUsd)??exitOutcome(r.positions.find(x=>x.sizeUsd===sizeUsd),null));
  const xs=results.filter(x=>x?.state==='paper_exit').map(x=>x.netReturn),failed=results.filter(x=>x?.state==='observed_exit_failure').length;
  const missing=results.length-xs.length-failed;
  return {sizeUsd,denominator:primary.length,executable:xs.length,observedExitFailures:failed,unavailable:missing,entryUnavailable:results.filter(x=>x.reason==='entry_unavailable').length,medianNetReturn:median(xs),meanNetReturn:xs.length?xs.reduce((a,b)=>a+b,0)/xs.length:null,
   positiveRateAmongExecutable:xs.length?xs.filter(x=>x>0).length/xs.length:null,coverage:primary.length?xs.length/primary.length:null,
   fullLossMissingScenarioMean:primary.length&&results.every(x=>Number.isFinite(x.state==='paper_exit'?x.netReturn:x.lossSensitivity?.fullLossNetReturn))?results.reduce((sum,x)=>sum+(x.state==='paper_exit'?x.netReturn:x.lossSensitivity.fullLossNetReturn),0)/primary.length:null,
   interpretation:'conditional paper quotes; full-loss missing scenario is sensitivity, not imputed observation'};
 });
 const pre=primary.filter(r=>r.initial?.stage==='PRE_BOND'),mature=pre.filter(r=>r.checkpoints.find(j=>j.kind==='e0/24h')?.state==='done'),graduated=pre.filter(r=>r.episodes.length>1);
 const comparisons=primary.filter(r=>r.initial?.comparison).map(r=>{
  const frozen=r.initial.comparison;
  const controls=view.rows.filter(c=>c.primary&&c.initial?.scanId===frozen.scanId&&c.initial.receivedAt<=frozen.frozenAt&&c.acceptedAt<=frozen.frozenAt);
  return {id:r.id,selected:frozen.selection.matched.length,unmatched:frozen.selection.unmatched,byHorizon:Object.fromEntries(Object.keys(HORIZONS).map(h=>[h,SIZES.map(sizeUsd=>{
   const outcome=r.checkpoints.find(j=>j.kind==='e0/'+h)?.economics.find(x=>x.sizeUsd===sizeUsd)??{state:'unavailable',netReturn:null};
   return {sizeUsd,...compareMatched(frozen,{...outcome,horizon:h,sizeUsd},controls.map(c=>({mint:c.mint,scanId:c.initial.scanId,horizon:h,sizeUsd,...(c.checkpoints.find(j=>j.kind==='e0/'+h)?.economics.find(x=>x.sizeUsd===sizeUsd)??{state:'unavailable',netReturn:null})})))};
  })]))};
 });
 const comparisonSummary=Object.fromEntries(Object.keys(HORIZONS).map(h=>[h,SIZES.map(sizeUsd=>{
  const xs=comparisons.map(c=>c.byHorizon[h].find(x=>x.sizeUsd===sizeUsd)),complete=xs.filter(x=>Number.isFinite(x.excessReturn));
  return {sizeUsd,selectedSignals:xs.length,completeComparisons:complete.length,unmatched:xs.filter(x=>x.unmatched).length,incomplete:xs.length-complete.length,medianExcessReturn:median(complete.map(x=>x.excessReturn)),meanExcessReturn:complete.length?complete.reduce((n,x)=>n+x.excessReturn,0)/complete.length:null};
 })]));
 return {version:'genesis-performance/1',sourceGo:false,asOf:view.asOf,primaryChecks:primary.length,repeatedChecksExcluded:view.rows.length-primary.length,truncated:view.truncated,genuinePrimaryCount:view.genuinePrimaryCount,comparisons:comparisons.slice(0,10),comparisonsTotal:comparisons.length,comparisonsTruncated:comparisons.length>10,comparisonSummary,
  graduation:{preBond:pre.length,verifiedGraduations:graduated.length,complete24h:mature.length,observedFraction:pre.length?graduated.length/pre.length:null,probability:null,reason:'interval sampling/censoring; observed fraction is not a population probability'},
  byHorizon,result:'INSUFFICIENT EVIDENCE',limits:['Synthetic rows never establish genuine N.','Missing, purged and failed entries retained in denominators.','Episode returns never added to primary mint returns.','Quoted execution is not actual trading.']};
}
/** Frozen point-in-time match selection, without using outcomes or future eligibility.
 * Universe must be the recorded SAME scan, not a retrospectively selected survivor list. */
export function matchControls(signal,universe){
 need(signal&&mint(signal.mint)&&typeof signal.scanId==='string'&&/^[a-zA-Z0-9_-]{1,80}$/.test(signal.scanId)&&integer(signal.observedAt)&&Array.isArray(universe)&&universe.length<=10000);
 const seen=new Set([signal.mint]),eligible=[];
 for(const c of universe){
  if(!c||!mint(c.mint)||seen.has(c.mint))continue;seen.add(c.mint);
  if(c.scanId!==signal.scanId||!integer(c.observedAt)||c.observedAt>signal.observedAt||c.stage!==signal.stage||!integer(c.ageMs)||!finite(c.liquidityUsd)||!['candidate','rejected','control'].includes(c.role))continue;
  if(!integer(signal.ageMs)||!finite(signal.liquidityUsd))continue;
  const distance=Math.abs(Math.log1p(c.ageMs)-Math.log1p(signal.ageMs))+Math.abs(Math.log1p(c.liquidityUsd)-Math.log1p(signal.liquidityUsd));
  if(distance<=1)eligible.push({mint:c.mint,role:c.role,distance,observedAt:c.observedAt});
 }
 return {version:'genesis-match/1',matched:eligible.sort((a,b)=>a.distance-b.distance||a.mint.localeCompare(b.mint)).slice(0,3),unmatched:eligible.length===0,limits:'matching is prospective only; no future survivor exclusions; overlapping mint exposures require clustered analysis'};
}

/** Caller persists this with the first decision BEFORE any horizon. The source universe is retained,
 * not reconstructed from successful exits. No control is silently enrolled or acquired by this helper. */
export function freezeComparison(signal,universe,frozenAt){
 need(Number.isSafeInteger(frozenAt)&&frozenAt>=signal.observedAt&&frozenAt<=signal.observedAt+3000,'genesis_match_clock');
 return {version:'genesis-comparison/1',signal:structuredClone(signal),signalMint:signal.mint,signalAt:signal.observedAt,frozenAt,scanId:signal.scanId,selection:matchControls(signal,universe),universe:structuredClone(universe)};
}
export function verifyFrozenComparison(c,e,now){
 const exact=(o,names)=>o&&Object.keys(o).sort().join()===names.sort().join();
 need(exact(c,['version','signal','signalMint','signalAt','frozenAt','scanId','selection','universe'])&&c.signalMint===e.mint&&c.signalAt===e.receivedAt&&c.scanId===e.scanId&&c.frozenAt<=now,'genesis_comparison_identity');
 const signal={mint:e.mint,scanId:e.scanId,observedAt:e.receivedAt,ageMs:e.ageMs,liquidityUsd:e.liquidityUsd,stage:e.stage};
 need(exact(c.signal,Object.keys(signal))&&Object.keys(signal).every(k=>c.signal[k]===signal[k])&&Array.isArray(c.universe)&&c.universe.length<=100,'genesis_comparison_features');
 for(const x of c.universe)need(exact(x,['mint','scanId','observedAt','ageMs','liquidityUsd','stage','role']),'genesis_comparison_fields');
 const expected=freezeComparison(signal,c.universe,c.frozenAt);
 need(JSON.stringify(c.selection)===JSON.stringify(expected.selection),'genesis_comparison_selection');return c;
}
export function compareMatched(frozen,signalOutcome,controls){
 need(frozen?.version==='genesis-comparison/1'&&frozen.frozenAt<=frozen.signalAt+3000&&Array.isArray(controls));
 const matched=frozen.selection.matched.map(c=>{
  const rows=controls.filter(x=>x.mint===c.mint&&x.scanId===frozen.scanId&&x.horizon===signalOutcome.horizon&&x.sizeUsd===signalOutcome.sizeUsd);
  const x=rows.length===1?rows[0]:null;
  return {mint:c.mint,role:c.role,state:x?.state??'unavailable',netReturn:x?.state==='paper_exit'?x.netReturn:null};
 });
 const valid=matched.filter(x=>x.state==='paper_exit'&&Number.isFinite(x.netReturn));
 return {version:'genesis-comparison-result/1',matchedCount:matched.length,executableCount:valid.length,missingCount:matched.length-valid.length,unmatched:frozen.selection.unmatched,
  excessReturn:signalOutcome.state==='paper_exit'&&Number.isFinite(signalOutcome.netReturn)&&valid.length===matched.length&&valid.length>0?signalOutcome.netReturn-valid.reduce((n,x)=>n+x.netReturn,0)/valid.length:null,
  controls:matched,warning:'matched observational comparison; not randomized or proven causal'};
}
