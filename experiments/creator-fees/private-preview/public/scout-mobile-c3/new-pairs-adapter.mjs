
import {VERSION,RULE_HASH,HORIZONS,STATES,POLICY,validate,classify} from './new-pairs-contract.mjs';
import {stats,sampled} from './new-pairs-metrics.mjs';
import {fresh,isMint,finite} from '../scout-forensics/model.mjs';
const need=(ok,msg)=>{if(!ok)throw Error(msg);};
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const instant=x=>Number.isSafeInteger(x)&&x>0;
const near=(a,b)=>finite(a)&&Math.abs(a-b)<=Math.max(1e-7,Math.abs(b)*1e-9);
export const NEW_PAIRS_UI='scout-new-pairs-ui/1';
export const newLabel=s=>({'IGNORE':'Outside this screen','WATCH':'Worth a closer look','QUICK FLIP CANDIDATE':'Early buying activity','INSUFFICIENT EVIDENCE':'Not enough evidence yet'})[s]||'Not enough evidence yet';
export function readNewPairsReport(r,now){
 need(r&&JSON.stringify(r).length<=2000000&&r.version===VERSION&&r.ruleHash===RULE_HASH,'Unsupported New Pairs report');
 need(['synthetic','public-research'].includes(r.mode)&&r.active===false&&r.sourceGo===false&&instant(r.asOf)&&r.asOf<=now+15000,'Report source or clock mismatch');
 need(Array.isArray(r.rows)&&r.rows.length<=2500,'Report exceeds display bound');
 const seen=new Set();
 for(const d of r.rows){
  need(isMint(d.mint)&&d.mint===d.row?.mint&&!seen.has(d.mint),'Duplicate or mismatched mint');seen.add(d.mint);
  need(instant(d.at)&&d.at<=r.asOf&&d.receiptAt===d.row.receivedAt&&Number.isSafeInteger(d.alternatives)&&d.alternatives>=1,'Decision clock or identity mismatch');
  validate(d.row,d.at,r.mode);
  const expected=classify(d.row,d.at);
  need(d.ruleHash===RULE_HASH&&d.ruleVersion===VERSION&&d.recommendation===false&&d.conviction==='withheld'&&d.eligibility===expected.eligibility,'Unknown decision rule');
  need(d.state===(d.alternatives>1?'INSUFFICIENT EVIDENCE':expected.state),'Decision conflicts with frozen evidence');
  const baseline=d.alternatives===1&&d.row.priceUsd>0&&d.at-d.row.receivedAt<=30000&&(d.row.source.sourceAt===null||d.at-d.row.source.sourceAt<=180000)?d.row.priceUsd:null;
  need(d.baselineUsd===baseline,'Baseline conflict');
  need(d.outcomes&&Object.keys(d.outcomes).every(h=>Object.hasOwn(HORIZONS,h)),'Unexpected outcome horizon');
  for(const [h,o] of Object.entries(d.outcomes)){
   const due=d.at+HORIZONS[h];
   need(o.due===due&&due<=r.asOf&&['observed','missing','unpriced','conflict'].includes(o.state),'Invalid outcome state or clock');
   if(o.state==='observed'){
    need(baseline!==null&&instant(o.receiptAt)&&o.receiptAt>=due&&o.receiptAt<=due+POLICY.graceMs&&o.receiptAt<=r.asOf,'Late or unbound outcome');
    need(o.sourceAt===null||instant(o.sourceAt)&&o.sourceAt>=due&&o.sourceAt<=o.receiptAt,'Invalid source clock');
    need(finite(o.priceUsd)&&o.priceUsd>0&&near(o.pct,100*(o.priceUsd/baseline-1))&&/^[a-f0-9]{64}$/.test(o.responseHash)&&o.executionNetPct===null,'Outcome amount conflict');
    need(o.liquidityUsd===null||finite(o.liquidityUsd)&&o.liquidityUsd>=0,'Invalid liquidity');
   }else if(o.state==='missing')need(r.asOf>due+POLICY.graceMs,'Premature missing outcome');
  }
  need(same(d.sampled,sampled(d)),'Sampled extrema conflict');
 }
 for(const state of STATES)for(const h of Object.keys(HORIZONS))need(same(r.performance?.[state]?.[h],stats(r.rows.filter(d=>d.state===state),h,r.asOf)),'Performance denominator or value mismatch');
 const total=r.rows.length,eligible=r.rows.filter(x=>x.eligibility==='eligible').length,candidates=r.rows.filter(x=>x.state==='QUICK FLIP CANDIDATE').length;
 need(r.genuineSampleCount===(r.mode==='public-research'?total:0)&&r.syntheticSampleCount===(r.mode==='synthetic'?total:0)&&r.genuineEligibleCount===(r.mode==='public-research'?eligible:0)&&r.genuineCandidateCount===(r.mode==='public-research'?candidates:0),'Population separation mismatch');
 need(r.health&&typeof r.health.stopped==='boolean'&&['scans','requests','uncertain','rejectedRows'].every(k=>Number.isSafeInteger(r.health[k])&&r.health[k]>=0)&&(r.health.lastScan===null||instant(r.health.lastScan)&&r.health.lastScan<=r.asOf),'Invalid collection health');
 const c=r.matchedControls;
 need(c&&Number.isSafeInteger(c.pairs)&&c.pairs>=0&&c.pairs<=candidates&&c.unmatched===candidates-c.pairs,'Control counts mismatch');
 for(const h of Object.keys(HORIZONS)){
  const x=c.horizons?.[h];need(x&&x.pairs===c.pairs&&Number.isSafeInteger(x.observed)&&x.observed>=0&&x.observed<=x.pairs&&x.missing===x.pairs-x.observed&&(x.observed===0?x.medianSpreadPoints===null:finite(x.medianSpreadPoints)),'Control outcome mismatch');
 }
 return {...r,uiVersion:NEW_PAIRS_UI,stale:!fresh(r.asOf,now),health:{...r.health,background:'unconfirmed'},authenticated:false};
}
export function newPairItem(d,report){
 const row=d.row;
 return {mint:d.mint,newPair:d,reportAt:report.asOf,origin:'new',errors:{},
 row:{mint:d.mint,pair:row.pool,symbol:d.mint.slice(0,5)+'…'+d.mint.slice(-5),name:'Token name unavailable',logo:null,marketCap:row.marketCapUsd,liquidity:row.liquidityUsd,volume5m:row.volume5mUsd,observedAt:row.receivedAt},
 market:{mint:d.mint,pair:row.pool,marketCap:row.marketCapUsd,liquidity:row.liquidityUsd,volume5m:row.volume5mUsd,fetched:row.receivedAt},
 profile:{mint:d.mint,createdAt:row.launchAt,fetched:row.receivedAt}};
}
export function newPairsReason(d){
 if(d.state==='IGNORE')return 'Outside the age or size range for this screen.';
 if(d.state==='INSUFFICIENT EVIDENCE')return 'Launch timing or market evidence is incomplete.';
 if(d.row.warnings.length)return 'An unresolved warning needs attention.';
 return d.state==='QUICK FLIP CANDIDATE'?'More buys than sells in the first observed window.':'Inside the research window; stronger evidence is needed.';
}
