import {isMint,clean,fresh,count,finite} from './model.mjs';
export const WAVE_STATES=['INSUFFICIENT EVIDENCE','DORMANT','RESET','ACCUMULATING','REAWAKENING','EXPANDING','DISTRIBUTING'];
export const TOPICS=['drawdown','repeatAccumulators','sellPressureChange','creatorSales','earlyWhaleExits','retainedAccumulators','walletConvergence','rewards'];
export const unknownWave=(mint,reason='Wave evidence has not been collected.')=>({mint,state:'INSUFFICIENT EVIDENCE',lastState:null,asOf:null,status:'UNKNOWN',summary:reason,findings:[],risks:[],unknowns:['Selling direction, retention and wallet independence are unestablished.'],invalidation:[],evidence:[],coverage:null});
const need=(ok,message)=>{if(!ok)throw Error(message);};
export function validateSnapshot(s,mint,now){
 need(s?.version==='wave-v1'&&s.mint===mint&&isMint(mint),'Unsupported wave snapshot');
 need(s.pool===null||isMint(s.pool),'Invalid pool identity');
 need(s.quoteMint===null||isMint(s.quoteMint),'Invalid quote identity');
 need(count(s.asOf)&&s.asOf>0&&s.asOf<=now+15000,'Invalid source clock');
 need(s.coverage&&typeof s.coverage==='object'&&!Array.isArray(s.coverage),'Missing wave coverage');
 for(const [k,max] of [['trades',1000],['wallets',250],['evidence',128]])need(Array.isArray(s[k])&&s[k].length<=max,'Unbounded '+k);
 return s;
}
const signature=s=>typeof s==='string'&&/^[1-9A-HJ-NP-Za-km-z]{64,88}$/.test(s);
function receipt(r,now,synthetic){
 if(!r||typeof r.id!=='string'||!r.id.length||r.id.length>80||!['transaction','account','provider'].includes(r.kind)||
 !count(r.observedAt)||r.observedAt===0||r.observedAt>now+15000||!clean(r.source)||!clean(r.scope,300))return null;
 if(!synthetic&&(r.synthetic===true||r.sourceType==='synthetic'))return null;
 const out={id:r.id,kind:r.kind,source:clean(r.source),scope:clean(r.scope,300),observedAt:r.observedAt,
 slot:count(r.slot)?r.slot:null,sha256:typeof r.sha256==='string'&&/^[a-f0-9]{64}$/.test(r.sha256)?r.sha256:null,
 signature:signature(r.signature)?r.signature:null,address:isMint(r.address)?r.address:null,synthetic};
 // A human-readable source name alone is not a receipt.
 if(!synthetic&&!out.sha256&&!out.signature&&!out.address)return null;
 return out;
}
export function projectWave(packet,mint,now,{synthetic=false}={}){
 const out=unknownWave(mint);
 try{
  need(packet?.version==='scout-wave-response/1'&&packet.mint===mint,'Wave response identity mismatch');
  need(synthetic?packet.mode==='synthetic':packet.mode==='public','Synthetic/live separation');
  const s=validateSnapshot(packet.snapshot,mint,now),e=packet.evaluation;
  need(e?.version==='wave-v1'&&e.mint===mint&&e.asOf===s.asOf&&WAVE_STATES.includes(e.state),'Scorer contract unavailable');
  need(Array.isArray(e.findings)&&e.findings.length<=32,'Missing scorer findings');
  const seen=new Set(),receipts=[];
  for(const raw of s.evidence){const r=receipt(raw,now,synthetic);if(r){need(!seen.has(r.id),'Conflicting receipt identity');seen.add(r.id);receipts.push(r);}}
  const refs=new Map(receipts.map(r=>[r.id,r]));
  const links=ids=>Array.isArray(ids)&&ids.length>0&&ids.length<=32&&ids.every(x=>refs.has(x));
  const current=ids=>links(ids)&&ids.every(x=>fresh(refs.get(x).observedAt,now));
  const unique=new Set();
  const findings=e.findings.filter(x=>TOPICS.includes(x?.id)).map(x=>{
   need(!unique.has(x.id),'Duplicate finding');unique.add(x.id);
   const proof=links(x.evidenceIds),validValue=typeof x.value==='string'?x.value.length<=160:finite(x.value);
   let status=['OBSERVED','REPORTED','UNKNOWN'].includes(x.status)?x.status:'UNKNOWN';
   if(!proof||!validValue||x.value===null)status='UNKNOWN';
   if(['repeatAccumulators','retainedAccumulators','earlyWhaleExits','walletConvergence'].includes(x.id)&&!count(x.value))status='UNKNOWN';
   if(x.id==='drawdown'&&(!finite(x.value)||x.value>0||x.value< -100)||x.id==='sellPressureChange'&&(!finite(x.value)||x.value< -100))status='UNKNOWN';
   if(status!=='UNKNOWN'&&(!fresh(s.asOf,now)||!current(x.evidenceIds)))status='STALE';
   if(status==='OBSERVED'&&x.evidenceIds.some(id=>refs.get(id)?.kind==='provider'))status='REPORTED';
   return {id:x.id,value:status==='UNKNOWN'?null:x.value,unit:clean(x.unit,30),status,
    summary:clean(x.summary,200),scope:clean(x.scope,300),evidenceIds:proof?[...x.evidenceIds]:[]};
  });
  const stale=!fresh(s.asOf,now)||!current(e.stateEvidenceIds),eligible=links(e.stateEvidenceIds)&&!!s.pool&&!!s.quoteMint;
  const texts=(x,max=6)=>Array.isArray(x)?x.slice(0,max).map(t=>clean(t,220)).filter(Boolean):[];
  const state=eligible&&!stale?e.state:'INSUFFICIENT EVIDENCE';
  return {...out,state,lastState:eligible?e.state:null,asOf:s.asOf,status:!eligible?'UNKNOWN':stale?'STALE':e.stateEvidenceIds.some(id=>refs.get(id)?.kind==='provider')?'REPORTED':'OBSERVED',
   summary:state==='INSUFFICIENT EVIDENCE'?(stale&&eligible?'Last observation is stale. Current direction is unknown.':'Not enough linked evidence to establish a wave.'):clean(e.summary,220)||'Read the linked observations; no cause is inferred.',
   findings,risks:texts(e.risks),unknowns:[...texts(e.unknowns),'Addresses do not establish independent people or common control.'],
   invalidation:texts(e.invalidation),evidence:receipts,coverage:s.coverage,pool:s.pool,quoteMint:s.quoteMint};
 }catch(error){return {...out,summary:error.message};}
}
export function finding(w,id){const x=w?.findings?.find(x=>x.id===id);return x&&['OBSERVED','REPORTED'].includes(x.status)?x:null;}
export function rankWaves(rows,views,now){
 const order=['REAWAKENING','ACCUMULATING','RESET','DORMANT','EXPANDING','DISTRIBUTING','INSUFFICIENT EVIDENCE'];
 return [...rows].sort((a,b)=>{
  const wa=views[a.mint],wb=views[b.mint],sa=wa&&fresh(wa.asOf,now)?wa.state:'INSUFFICIENT EVIDENCE',sb=wb&&fresh(wb.asOf,now)?wb.state:'INSUFFICIENT EVIDENCE';
  return order.indexOf(sa)-order.indexOf(sb)||(b.observedAt??0)-(a.observedAt??0)||a.mint.localeCompare(b.mint);
 });
}

export function uniqueCandidates(rows){
 const byMint=new Map();
 for(const row of rows){const old=byMint.get(row.mint);if(!old||row.observedAt>old.observedAt)byMint.set(row.mint,row);}
 return [...byMint.values()];
}
