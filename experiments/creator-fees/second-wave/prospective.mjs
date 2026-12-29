// Offline replay only: no acquisition, SQL, automatic scheduling or activation.
import {createHash} from 'node:crypto';
import {evaluateWave,canonical} from '../private-preview/lib/wave-score.mjs';
import {POLICY,VERSION} from '../private-preview/lib/wave-policy.mjs';
import {isMint,WSOL} from '../private-preview/lib/contract.mjs';
import {executionScenario,uncertainty} from '../radar-worker/hosted/performance.mjs';
export const CASES=Object.freeze({ST:'D69K7CpWYCd3WxPsygBPBP9HoNdssAiEb2SRTWARfpcV',CIV:'C1VDzq69QYzNvzbDipsA4ofCeFbenXarbnT6thgW7siP',Nemotron:'Dq6yzGfuSub6K3adMhRB375AzFgyRZo31U95b3uiPtJ3',Freenet:'4fLuSiBTiMsJRmYqnY5sGuVsaDR7UwRt3cZTur4npump'});
export const FOLLOWUP=Object.freeze({version:'wave-followup/1',horizons:{'15m':900000,'1h':3600000,'6h':21600000,'24h':86400000},graceMs:180000,receiptLagMs:60000,maxEvents:10000,maxCandidates:200,maxMarketAgeMs:300000,maxMatchDrawdown:.1,maxMatchLiquidityMultiple:2,maxMatchLookbackMultiple:2,eligibleStates:['ACCUMULATING','REAWAKENING'],sizes:[100,500,1000]});
export const digest=x=>createHash('sha256').update(canonical(x)).digest('hex');
export const PROTOCOL_DIGEST=digest({VERSION,POLICY,FOLLOWUP});
export const EMPTY_HEAD='0'.repeat(64);
const need=(x,reason)=>{if(!x)throw Error(reason)};
const finite=x=>Number.isFinite(x)&&Math.abs(x)<=1e15;
const time=x=>Number.isSafeInteger(x)&&x>0;
const hash=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const same=(a,b)=>a.mint===b.mint&&a.pool===b.pool&&a.quoteMint===b.quoteMint;
const mean=x=>x.length?x.reduce((a,b)=>a+b,0)/x.length:null;
const median=x=>{const s=[...x].sort((a,b)=>a-b);return s.length?(s[(s.length-1)>>1]+s[s.length>>1])/2:null};
const clone=x=>JSON.parse(JSON.stringify(x));
const matches=(a,b)=>Math.abs(a.drawdown-b.drawdown)<=FOLLOWUP.maxMatchDrawdown&&Math.max(a.liquidity/b.liquidity,b.liquidity/a.liquidity)<=FOLLOWUP.maxMatchLiquidityMultiple&&Math.max(a.lookback/b.lookback,b.lookback/a.lookback)<=FOLLOWUP.maxMatchLookbackMultiple;
const matchDistance=(a,b)=>Math.abs(a.drawdown-b.drawdown)+Math.abs(Math.log(a.liquidity/b.liquidity))+Math.abs(Math.log(a.lookback/b.lookback));
export function appendEvent(records,event){
 need(Array.isArray(records)&&records.length<FOLLOWUP.maxEvents,'event_limit');replay(records);
 const body=clone(event);need(JSON.stringify(body).length<=8000000,'event_size');
 const envelope={sequence:records.length+1,previous:records.at(-1)?.hash??EMPTY_HEAD,protocol:PROTOCOL_DIGEST,event:body};envelope.hash=digest(envelope);
 const next=[...records,envelope];replay(next);return next;
}
// expectedHead must come from an independently retained local receipt to detect truncation.
export function replay(records,{expectedHead=null}={}){
 need(Array.isArray(records)&&records.length<=FOLLOWUP.maxEvents,'event_limit');let head=EMPTY_HEAD,now=0;
 const decisions=[],entries=[],observations=[],failures=[],scans=[],seen=new Set(),firstEligible=new Map();
 for(let n=0;n<records.length;n++){
  const record=records[n],{hash:recordHash,...unsigned}=record;
  need(record.sequence===n+1&&record.previous===head&&record.protocol===PROTOCOL_DIGEST&&recordHash===digest(unsigned),'journal_integrity');head=recordHash;
  const e=record.event;need(time(e.at)&&e.at>=now&&e.activate===false&&typeof e.synthetic==='boolean','event_clock_or_gate');now=e.at;
  need(['scan','observation','failure','tick'].includes(e.kind),'event_kind');
  if(e.kind==='tick')continue;
  if(e.kind==='failure'){need(typeof e.code==='string'&&/^[A-Z_]{1,60}$/.test(e.code),'failure_code');failures.push({at:e.at,code:e.code,mint:isMint(e.mint)?e.mint:null});continue}
  if(e.kind==='scan'){
   need(Array.isArray(e.candidates)&&e.candidates.length<=FOLLOWUP.maxCandidates,'candidate_limit');
   need(e.universe&&typeof e.universe.complete==='boolean'&&Number.isSafeInteger(e.universe.expected)&&e.universe.expected>=e.candidates.length&&typeof e.universe.scope==='string'&&e.universe.scope.length<=160,'universe');
   need(!e.universe.complete||e.universe.expected===e.candidates.length,'universe_denominator');
   const ids=new Set(),current=[],priorMints=new Set(entries.map(x=>x.mint));
   for(const candidate of e.candidates){
    need(isMint(candidate.mint)&&isMint(candidate.pool)&&candidate.quoteMint===WSOL&&!ids.has(candidate.mint),'candidate_identity_or_duplicate_mint');ids.add(candidate.mint);
    const previous=[...decisions].reverse().find(d=>d.mint===candidate.mint&&d.pool===candidate.pool&&d.result?.coverage?.valid)?.result;
    const h=candidate.history?{...candidate.history}:null;
    // The caller cannot supply a replacement previous state: reconstruct it from the frozen journal.
    if(h) {delete h.previous;if(previous&&previous.asOf<e.at)h.previous={version:VERSION,mint:previous.mint,pool:previous.pool,quoteMint:previous.quoteMint,asOf:previous.asOf,state:previous.state};}
    const identity=candidate.snapshot&&same(candidate,candidate.snapshot)&&same(candidate,h??{})&&candidate.snapshot.asOf===e.at&&h.synthetic===e.synthetic;
    const result=identity?evaluateWave(candidate.snapshot,h):null;
    const valid=result?.coverage?.valid&&result.coverage.gaps.length===0;
    const d={at:e.at,mint:candidate.mint,pool:candidate.pool,quoteMint:candidate.quoteMint,result,inputSha256:digest(candidate),synthetic:e.synthetic,caseStudy:Object.values(CASES).includes(candidate.mint),valid:Boolean(valid)};
    decisions.push(d);seen.add(d.mint);
    if(!valid){failures.push({at:e.at,mint:d.mint,code:'INVALID_OR_MISSING_DECISION'});continue}
    const market=h.market.at(-1),reset=result.signals.initialReset.metrics;
    const row={...d,id:`${VERSION}:${d.mint}`,version:VERSION,role:'eligible',parent:null,priceUsd:market.priceUsd,marketAt:market.ts,liquidity:market.liquidityUsd,priorObservedPeak:reset.priorObservedPeak,features:{drawdown:reset.drawdownFraction,liquidity:market.liquidityUsd,lookback:e.at-h.start},execution:candidate.execution??null};
    if(FOLLOWUP.eligibleStates.includes(result.state)&&!firstEligible.has(d.mint))firstEligible.set(d.mint,row);
    // First decision enrollment is immutable. An earlier control stays a control if it later triggers.
    if(!priorMints.has(d.mint)&&finite(row.features.drawdown)&&row.features.liquidity>0){row.role=FOLLOWUP.eligibleStates.includes(result.state)?'signal':'eligible';current.push(row)}
   }
   const signals=current.filter(x=>x.role==='signal').sort((a,b)=>a.mint.localeCompare(b.mint));
   const available=current.filter(x=>x.role==='eligible'&&['RESET','DORMANT'].includes(x.result.state));
   for(const signal of signals){const control=available.filter(c=>!c.parent&&c.synthetic===signal.synthetic&&c.caseStudy===signal.caseStudy&&matches(signal.features,c.features)).sort((a,b)=>matchDistance(signal.features,a.features)-matchDistance(signal.features,b.features)||a.mint.localeCompare(b.mint))[0];if(control){control.role='control';control.parent=signal.id}}
   entries.push(...current.filter(x=>x.role!=='eligible'));scans.push({at:e.at,scope:e.universe.scope,complete:e.universe.complete,expected:e.universe.expected,observed:e.candidates.length,missing:e.universe.expected-e.candidates.length});
  } else {
   need(isMint(e.mint)&&isMint(e.pool)&&e.quoteMint===WSOL,'observation_identity');
   // Malformed first receipts remain in history and consume that horizon's first-attempt slot.
   const valid=['observed','not_listed','source_error','confirmed_pool_removed'].includes(e.status)&&(e.sourceAt===null&&e.status!=='observed'||time(e.sourceAt)&&e.sourceAt<=e.at&&e.at-e.sourceAt<=FOLLOWUP.receiptLagMs)&&(hash(e.responseSha256)||e.status==='source_error'&&e.responseSha256===null)&&typeof e.source==='string'&&e.source.length>0&&e.source.length<=120&&(e.status!=='observed'||finite(e.priceUsd)&&e.priceUsd>0&&finite(e.liquidityUsd)&&e.liquidityUsd>=0)&&(e.status!=='confirmed_pool_removed'||hash(e.removalEvidenceSha256));
   observations.push({...e,valid:Boolean(valid),recordHash});
  }
 }
 need(expectedHead===null||expectedHead===head,'independent_anchor_mismatch');
 return {head,anchored:expectedHead!==null,now,decisions,entries,firstEligible:[...firstEligible.values()],observations,failures,scans,activate:false};
}
function outcome(view,entry,name){
 const due=entry.at+FOLLOWUP.horizons[name],deadline=due+FOLLOWUP.graceMs;
 const candidates=view.observations.filter(o=>o.mint===entry.mint&&o.at>=due&&o.at<=deadline);
 const o=candidates[0];
 if(!o)return {state:view.now>deadline?'missing':view.now>=due?'awaiting':'pending',returnPct:null,due,deadline};
 if(!o.valid||!same(o,entry)||o.synthetic!==entry.synthetic)return {state:'invalid_first_receipt',returnPct:null,due,deadline};
 if(o.status!=='observed')return {state:o.status,returnPct:null,due,deadline,receiptHash:o.recordHash};
 if(o.sourceAt<due)return {state:'invalid_first_receipt',returnPct:null,due,deadline};
 const pct=(o.priceUsd/entry.priceUsd-1)*100;
 if(!finite(pct))return {state:'invalid_first_receipt',returnPct:null,due,deadline};
 const executable=Object.fromEntries(FOLLOWUP.sizes.map(size=>{
  const a=entry.execution?.[size],b=o.execution?.[size];
  const bound=(q,side,at)=>q?.mint===entry.mint&&q?.pair===entry.pool&&q?.quoteMint===entry.quoteMint&&q?.side===side&&q?.synthetic===entry.synthetic&&q?.observedAt===at&&q?.expiresAt>=at;
  return [size,bound(a,'buy',entry.at)&&bound(b,'sell',o.sourceAt)?executionScenario(a,b,size):{state:'unavailable',estimatedNetReturnPct:null}];
 }));
 return {state:'observed',returnPct:pct,due,deadline,sourceAt:o.sourceAt,receivedAt:o.at,receiptHash:o.recordHash,liquidityChangePct:entry.liquidity>0?(o.liquidityUsd/entry.liquidity-1)*100:null,previousHighReclaimed:entry.priorObservedPeak!==null?o.priceUsd>=entry.priorObservedPeak:null,execution:executable};
}
export function researchReport(records,options={}){
 const view=replay(records,options),rows=view.entries.map(e=>({...e,outcomes:Object.fromEntries(Object.keys(FOLLOWUP.horizons).map(h=>[h,outcome(view,e,h)]))}));
 const cohorts={};
 for(const cohort of ['synthetic','exploratory','prospective_unverified']){
  const group=rows.filter(e=>(e.synthetic?'synthetic':e.caseStudy?'exploratory':'prospective_unverified')===cohort),horizons={};
  for(const h of Object.keys(FOLLOWUP.horizons)){
   const stats=role=>{const r=group.filter(e=>e.role===role),measured=r.filter(e=>e.outcomes[h].state==='observed'),values=measured.map(e=>e.outcomes[h].returnPct),due=r.filter(e=>e.outcomes[h].due<=view.now).length,missing=r.filter(e=>!['observed','pending','awaiting'].includes(e.outcomes[h].state)).length;
    return {enrolled:r.length,matured:due,observed:values.length,missing,pending:r.length-due,awaiting:due-values.length-missing,meanPriceReturnPct:mean(values),medianPriceReturnPct:median(values),positiveObserved:values.filter(x=>x>0).length,positiveRateObserved:values.length?values.filter(x=>x>0).length/values.length:null,plus50:values.filter(x=>x>=50).length,plus100:values.filter(x=>x>=100).length,previousHighReclaims:measured.filter(e=>e.outcomes[h].previousHighReclaimed).length,missingAsFullLossMeanPct:due? (values.reduce((s,x)=>s+x,0)-100*(due-values.length))/due:null,uncertainty:uncertainty(measured.map(e=>({at:e.at,value:e.outcomes[h].returnPct}))),statuses:Object.fromEntries([...new Set(r.map(e=>e.outcomes[h].state))].sort().map(state=>[state,r.filter(e=>e.outcomes[h].state===state).length]))};};
   const signals=group.filter(e=>e.role==='signal'),controls=group.filter(e=>e.role==='control'),pairs=controls.map(c=>({s:signals.find(s=>s.id===c.parent),c})),joint=pairs.filter(x=>x.s?.outcomes[h].state==='observed'&&x.c.outcomes[h].state==='observed'),spreads=joint.map(x=>x.s.outcomes[h].returnPct-x.c.outcomes[h].returnPct);
   horizons[h]={signal:stats('signal'),control:stats('control'),eligible:stats('eligible'),matched:{signals:signals.length,matched:controls.length,unmatched:signals.length-controls.length,jointlyObserved:joint.length,missingPairs:controls.length-joint.length,meanPriceSpreadPoints:mean(spreads),medianPriceSpreadPoints:median(spreads)}};
  }
  cohorts[cohort]={count:group.length,horizons};
 }
 const paths=rows.map(e=>{const sample=Object.values(e.outcomes).filter(o=>o.state==='observed');return {id:e.id,mint:e.mint,pool:e.pool,role:e.role,caseStudy:e.caseStudy,synthetic:e.synthetic,at:e.at,outcomes:e.outcomes,sampledMaxPct:sample.length?Math.max(0,...sample.map(o=>o.returnPct)):null,sampledAdversePct:sample.length?Math.min(0,...sample.map(o=>o.returnPct)):null,completeIntraperiodExtrema:false};});
 return {version:'wave-research-report/1',asOf:view.now,protocolDigest:PROTOCOL_DIGEST,head:view.head,anchored:view.anchored,activate:false,genuineProspectiveSamples:0,conclusion:'INSUFFICIENT EVIDENCE',integration:'Actual A contract and independent source authentication pending',coverage:{scans:view.scans,decisions:view.decisions.length,invalidDecisions:view.decisions.filter(x=>!x.valid).length,failures:view.failures,firstEligible:view.firstEligible.map(x=>({mint:x.mint,pool:x.pool,at:x.at,state:x.result.state})),firstSeenCandidates:new Set(view.decisions.map(x=>x.mint)).size},cohorts,paths,firstEligibleOutcomes:view.firstEligible.map(e=>({mint:e.mint,at:e.at,primaryAlreadyControl:rows.some(r=>r.mint===e.mint&&r.role==='control'),outcomes:Object.fromEntries(Object.keys(FOLLOWUP.horizons).map(h=>[h,outcome(view,e,h)]))})),limitations:['Primary first-eligible cohort excludes previously enrolled controls. Their later first eligibility and outcomes are shown separately, never rewrites controls or pooled into primary results.','Point-in-time matching uses drawdown, liquidity and covered lookback, not unobserved age or market cap. No future survival filter.','Spot-price returns are before costs. Missing-as-full-loss is a sensitivity scenario, not a measured loss or rigorous economic bound.','Not listed is not confirmed death. Confirmed pool removal is not proof of loss across all routes.','Exact-size quote estimates are not executed fills. No liquidity haircut fabricated from aggregate USD liquidity.','Sampled excursions miss intraperiod extremes. No claim of alpha, independent wallet ownership or complete universe coverage.']};
}
