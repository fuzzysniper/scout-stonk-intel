import {validateAdapterEvidence,validateVenueRecords} from './genesis-bridge.mjs';
import {isMint} from '../scout-forensics/model.mjs';
import {uuid} from './genesis-transport.mjs';
export const GENESIS_HORIZONS=Object.freeze({'15s':15000,'30s':30000,'60s':60000,'3m':180000,'5m':300000,'15m':900000,'1h':3600000,'6h':21600000,'24h':86400000});
export const GENESIS_DIGEST='b2a1822938aacd76ac1fcd29da09a33703797173e804b2ff5730035488e61e38';
const states=['pending','leased','done','failed','missing','uncertain'],phases=['PRE_BOND','MIGRATING','POST_BOND','UNKNOWN'];
const n=x=>Number.isSafeInteger(x)&&x>=0&&x<=253402300799999;
const finite=x=>typeof x==='number'&&Number.isFinite(x);
const text=x=>typeof x==='string'&&x.length<=200;
const hash=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
function need(x){if(!x)throw Error('Incompatible GENESIS evidence.');}
function envelope(x,version){need(x?.version===version&&n(x.asOf)&&x.sourceGo===false);}
function identity(r){need(uuid(r.id)&&(r.mint===null||isMint(r.mint))&&n(r.acceptedAt)&&typeof r.primary==='boolean'&&typeof r.purged==='boolean'&&(r.mint!==null||r.purged));}
export function readGenesisIndex(x){
 envelope(x,'genesis-index/1');need(n(x.total)&&typeof x.truncated==='boolean'&&Array.isArray(x.rows)&&x.rows.length<=500&&x.total>=x.rows.length&&x.truncated===(x.total>x.rows.length));
 const ids=new Set();for(const r of x.rows){identity(r);need(!ids.has(r.id)&&r.acceptedAt<=x.asOf);ids.add(r.id);need(r.states&&typeof r.states==='object'&&!Array.isArray(r.states));let count=0;for(const [k,v] of Object.entries(r.states)){need(states.includes(k)&&n(v)&&v<=20);count+=v;}need(count<=20);}
 return x;
}
function evidence(e,mint,asOf){
 if(e===null)return;
 need(e?.version==='genesis-normalized/1'&&e.mint===mint&&typeof e.synthetic==='boolean'&&phases.includes(e.stage)&&['observed','failed_launch','disappeared','unavailable','unsupported'].includes(e.state));
 need(n(e.receivedAt)&&e.receivedAt<=asOf&&(e.sourceAt===null||(n(e.sourceAt)&&e.sourceAt<=e.receivedAt)));
 for(const k of ['priceUsd','liquidityUsd'])need(e[k]===null||(finite(e[k])&&e[k]>=0));
 need(e.ageMs===null||n(e.ageMs));need(typeof e.priceVerified==='boolean'&&(e.pool===null||isMint(e.pool))&&(e.quoteMint===null||isMint(e.quoteMint)));
 need(['PASS','WATCH','MOMENTUM','INSUFFICIENT EVIDENCE'].includes(e.classification)&&text(e.ruleVersion)&&Array.isArray(e.sources)&&e.sources.length>0&&e.sources.length<=8&&Array.isArray(e.quotes)&&e.quotes.length<=6);
 for(const s of e.sources)need(/^[a-z0-9_-]{1,40}$/.test(s.id)&&hash(s.responseHash)&&n(s.receivedAt)&&s.receivedAt<=e.receivedAt&&s.rights===(e.synthetic?'synthetic':'private-research-approved'));
 validateAdapterEvidence(e);
 if(e.graduation!==null){const g=e.graduation;need(g&&e.stage==='POST_BOND'&&g.mint===mint&&isMint(g.fromPool)&&g.fromPool!==g.toPool&&g.toPool===e.pool&&g.identityVerified===true&&n(g.occurredAt)&&g.occurredAt<=e.receivedAt&&hash(g.responseHash)&&e.sources.some(s=>s.responseHash===g.responseHash));}
}
export function readGenesisDetail(x,{id,mint=null}={}){
 envelope(x,'genesis-tracking/1');need(x.protocolDigest===GENESIS_DIGEST&&x.retentionDays===7&&Array.isArray(x.rows)&&x.rows.length===1&&n(x.total)&&typeof x.truncated==='boolean');
 const r=x.rows[0];identity(r);need(r.id===id&&(mint===null||r.mint===mint||r.purged)&&r.acceptedAt<=x.asOf);evidence(r.initial,r.mint,x.asOf);
 need(Array.isArray(r.episodes)&&r.episodes.length>=1&&r.episodes.length<=2&&Array.isArray(r.checkpoints)&&r.checkpoints.length>=10&&r.checkpoints.length<=20);
 const eps=new Set();for(const ep of r.episodes){need([0,1].includes(ep.episode)&&!eps.has(ep.episode)&&n(ep.observedAt)&&ep.observedAt>=r.acceptedAt&&ep.observedAt<=x.asOf&&phases.includes(ep.stage)&&['priced','unavailable'].includes(ep.baselineState)&&ep.independentMint===false);eps.add(ep.episode);evidence(ep.baseline,r.mint,x.asOf);if(ep.baseline)need(ep.stage===ep.baseline.stage);}
 need(eps.has(0));
 const kinds=new Set();for(const c of r.checkpoints){
  need(/^e[01]\/(initial|event|15s|30s|60s|3m|5m|15m|1h|6h|24h)$/.test(c.kind)&&!kinds.has(c.kind)&&states.includes(c.state)&&n(c.dueAt)&&n(c.deadline)&&c.dueAt>=r.acceptedAt&&c.deadline>=c.dueAt&&c.deadline-c.dueAt<=60000&&(c.reason===null||text(c.reason)));kinds.add(c.kind);
  need(['fresh-at-receipt','stale-at-receipt','unknown','unavailable'].includes(c.freshness));evidence(c.evidence,r.mint,x.asOf);
  if(c.evidence)need(c.state==='done'&&c.evidence.receivedAt>=c.dueAt&&c.evidence.receivedAt<=c.deadline);
  need(Array.isArray(c.economics)&&c.economics.length===3);const sizes=new Set();for(const e of c.economics){need([5,25,100].includes(e.sizeUsd)&&!sizes.has(e.sizeUsd)&&['paper_exit','observed_exit_failure','unavailable'].includes(e.state)&&(e.netReturn===null||finite(e.netReturn)));sizes.add(e.sizeUsd);need(e.state==='paper_exit'?finite(e.netReturn):e.netReturn===null);}
 }
 need(kinds.has('e0/initial'));for(const ep of eps)for(const h of Object.keys(GENESIS_HORIZONS))need(kinds.has('e'+ep+'/'+h));
 validateVenueRecords(r);
 return {row:r,asOf:x.asOf};
}
export function readGenesisHealth(x){
 envelope(x,'genesis-health/1');need(['inactive','stopped','blocked','delayed','healthy','unavailable'].includes(x.status));
 for(const k of ['lastTick','lastSource','nextDue'])need(x[k]===undefined||x[k]===null||(typeof x[k]==='string'&&x[k].length<=40&&Number.isFinite(Date.parse(x[k]))));
 for(const k of ['overdue','missing','uncertain','reservedCalls','dailyLimit','reservedToday'])need(x[k]===undefined||n(x[k]));
 return x;
}
export function genesisWorkerActive(x,now){
 const t=Date.parse(x?.lastTick);return x?.status==='healthy'&&(x.uncertain??0)===0&&n(now)&&now>=x.asOf&&now-x.asOf<=120000&&Number.isFinite(t)&&t<=now&&now-t<=120000;
}
export function readGenesisPerformance(x){
 envelope(x,'genesis-performance/1');need(x.result==='INSUFFICIENT EVIDENCE'&&n(x.primaryChecks)&&n(x.repeatedChecksExcluded)&&n(x.genuinePrimaryCount)&&x.genuinePrimaryCount<=x.primaryChecks&&typeof x.truncated==='boolean');
 for(const h of Object.keys(GENESIS_HORIZONS)){const a=x.byHorizon?.[h];need(Array.isArray(a)&&a.length===3);for(const [i,r] of a.entries()){need(r.sizeUsd===[5,25,100][i]&&r.denominator===x.primaryChecks);for(const k of ['executable','observedExitFailures','unavailable'])need(n(r[k]));need(r.executable+r.observedExitFailures+r.unavailable===r.denominator);for(const k of ['medianNetReturn','meanNetReturn','coverage','fullLossMissingScenarioMean'])need(r[k]===null||finite(r[k]));}}
 need(x.graduation?.probability===null);for(const k of ['preBond','verifiedGraduations','complete24h'])need(n(x.graduation[k]));return x;
}
export function latestGenesis(r){return [r.initial,...r.checkpoints.map(c=>c.evidence)].filter(Boolean).sort((a,b)=>b.receivedAt-a.receivedAt)[0]||null;}
export function phaseLabel(stage){return ({PRE_BOND:'Pre-bond',MIGRATING:'Migrating',POST_BOND:'Post-bond',UNKNOWN:'Phase unknown'})[stage]||'Phase unknown';}
export function genesisSummary(r,now){
 const e=latestGenesis(r),current=e&&e.sourceAt!==null&&e.sourceAt<=now&&now-e.sourceAt<=3000;
 const unknownClock=e&&(e.sourceAt===null||e.sourceAt>now);
 const label=!e?'WAITING FOR EVIDENCE':unknownClock?'INSUFFICIENT DATA':!current?'STALE EVIDENCE':e.state!=='observed'?'INSUFFICIENT DATA':e.classification==='INSUFFICIENT EVIDENCE'?'INSUFFICIENT DATA':e.classification;
 const reason=!e?'The server accepted this check; the first observation is not available.':unknownClock?'The source clock is unavailable or ahead of this device; freshness is unknown.':!current?'This is the last observed evidence. Refresh before reassessing.':e.state==='failed_launch'?'The source reports a failed launch.':e.state==='disappeared'?'The token disappeared from the returned source; the cause is unknown.':e.state!=='observed'?'The source could not establish current token evidence.':e.classification==='PASS'?'The server’s evidence supports caution; inspect the source receipts.':e.classification==='MOMENTUM'?'The server reports momentum in this observation, not a prediction.':e.classification==='WATCH'?'The available evidence warrants a closer look.':'There is not enough evidence to assess this token.';
 const pending=r.checkpoints.filter(c=>['pending','leased'].includes(c.state)),future=pending.filter(c=>c.deadline>=now).sort((a,b)=>a.dueAt-b.dueAt);
 return {e,current,label,reason,phase:phaseLabel(e?.stage),lastObserved:e?.receivedAt??null,nextDue:future[0]?.dueAt??null,missed:r.checkpoints.filter(c=>c.state==='missing').length,overdue:pending.filter(c=>c.deadline<now).length};
}

export function genesisTrackingState({row=null,entry=null,health=null,error=null,online=true,now=Date.now()}={}){
 const saved=!!row||entry?.status==='confirmed',missed=row?.checkpoints?.filter(c=>c.state==='missing').length||0;
 const overdue=row?.checkpoints?.filter(c=>['pending','leased'].includes(c.state)&&c.deadline<now).length||0;
 const unavailable=row?.checkpoints?.filter(c=>['failed','uncertain'].includes(c.state)).length||0;
 const tail=(missed?' · '+missed+' missed':'')+(unavailable?' · '+unavailable+' unavailable':'');
 if(!saved)return {state:entry?.status==='saving'?'saving':'unavailable',label:entry?.status==='saving'?'Saving…':'Tracking unavailable — retry',missed};
 if(!online)return {state:'unavailable',label:'Saved · offline'+tail,missed};
 const freshHealth=health&&health.asOf<=now&&now-health.asOf<=120000;
 if(freshHealth&&health.status==='stopped')return {state:'stopped',label:'Saved · collection stopped'+tail,missed};
 if(freshHealth&&health.status==='blocked')return {state:'unavailable',label:'Saved · collection blocked'+tail,missed};
 if(overdue||freshHealth&&health.status==='delayed')return {state:'delayed',label:'Delayed'+(overdue?' · '+overdue+' overdue':'')+tail,missed};
 if(error)return {state:'unavailable',label:'Saved · status unavailable'+tail,missed};
 const pending=row?.checkpoints?.some(c=>['pending','leased'].includes(c.state));
 if(genesisWorkerActive(health,now)&&pending)return {state:'active',label:'Actively tracking'+tail,missed};
 if(unavailable)return {state:'unavailable',label:'Saved · '+unavailable+' checkpoints unavailable'+(missed?' · '+missed+' missed':''),missed};
 if(missed)return {state:'missed',label:'Saved · '+missed+' missed checks',missed};
 if(Array.isArray(row?.checkpoints)&&!pending)return {state:'saved',label:'Saved · checks complete',missed};
 return {state:'saved',label:'Saved · tracking unconfirmed',missed};
}
