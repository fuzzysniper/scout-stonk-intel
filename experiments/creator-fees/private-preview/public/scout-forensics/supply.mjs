import {isMint,clean,count,fresh} from './model.mjs';
export const SUPPLY_VERSION='scout-supply-display/1';
export const SUPPLY_TOPICS=['launchAcquisition','lpInventory','fundingLinked','retention','selling','accumulation','distributionTrend','invalidation'];
export const WOFL_MINT='EhxwYnkgFB5aJcU7xeR9toJk9tk8PGKSSzpA96UgiFhX';
export const unknownSupply=(mint,reason='Supply evidence is not connected.')=>({mint,status:'UNKNOWN',state:'SUPPLY UNKNOWN',summary:reason,asOf:null,claims:[],evidence:[],inventory:null,limitations:['Wallet relationships do not establish common control.','A transfer is not a confirmed sale.'],historical:false});
const need=(ok,message)=>{if(!ok)throw Error(message);};
const signature=x=>typeof x==='string'&&/^[1-9A-HJ-NP-Za-km-z]{64,88}$/.test(x);
const text=x=>typeof x==='string'&&x.length>0&&x.length<=300;
export function projectSupply(packet,mint,now,{synthetic=false}={}){
 const out=unknownSupply(mint);
 if(packet==null)return out;
 try{
  need(packet.version===SUPPLY_VERSION&&packet.mint===mint&&isMint(mint),'Unsupported supply identity or version.');
  need(packet.mode===(synthetic?'synthetic':'public'),'Supply example / public mode mismatch.');
  need(count(packet.asOf)&&packet.asOf>0&&packet.asOf<=now+15000,'Supply source clock unavailable.');
  need(Array.isArray(packet.evidence)&&packet.evidence.length<=64&&Array.isArray(packet.claims)&&packet.claims.length<=16,'Unbounded supply evidence.');
  const evidence=[],ids=new Set();
  for(const r of packet.evidence){
   need(r&&typeof r.id==='string'&&/^[A-Za-z0-9][A-Za-z0-9_.:-]{0,79}$/.test(r.id)&&!ids.has(r.id)&&['transaction','account','provider'].includes(r.kind),'Conflicting supply receipt.');
   need(count(r.observedAt)&&r.observedAt>0&&r.observedAt<=packet.asOf&&text(r.source)&&text(r.scope),'Supply receipt clock or scope unavailable.');
   need(synthetic||r.synthetic!==true&&r.sourceType!=='synthetic','Synthetic receipt in public evidence.');
   need(synthetic||signature(r.signature)||isMint(r.address),'Supply original evidence unavailable.');
   ids.add(r.id);evidence.push({id:r.id,kind:r.kind,source:clean(r.source),scope:clean(r.scope,300),observedAt:r.observedAt,
    slot:count(r.slot)?r.slot:null,signature:signature(r.signature)?r.signature:null,address:isMint(r.address)?r.address:null,synthetic});
  }
  const map=new Map(evidence.map(x=>[x.id,x])),topics=new Set();
  const claims=packet.claims.map(x=>{
   need(SUPPLY_TOPICS.includes(x?.id)&&!topics.has(x.id),'Unknown or duplicate supply claim.');topics.add(x.id);
   need(['VERIFIED','REPORTED','CONTRADICTED','UNKNOWN'].includes(x.status)&&text(x.label)&&text(x.scope),'Invalid supply claim.');
   const refs=Array.isArray(x.evidenceIds)&&x.evidenceIds.length>0&&x.evidenceIds.length<=16&&x.evidenceIds.every(id=>map.has(id))?x.evidenceIds:[];
   let status=refs.length&&text(x.value)?x.status:'UNKNOWN';
   if(status!=='UNKNOWN'&&(!fresh(packet.asOf,now)||refs.some(id=>!fresh(map.get(id).observedAt,now))))status='STALE';
   if(status==='VERIFIED'&&refs.some(id=>map.get(id).kind==='provider'))status='REPORTED';
   return {id:x.id,label:clean(x.label),value:status==='UNKNOWN'?null:clean(x.value,300),status,scope:clean(x.scope,300),evidenceIds:refs};
  });
  const refs=Array.isArray(packet.stateEvidenceIds)?packet.stateEvidenceIds:[];
  const supported=refs.length>0&&refs.length<=16&&refs.every(id=>map.has(id)&&fresh(map.get(id).observedAt,now));
  const stale=!fresh(packet.asOf,now);
  const states=['ACTIVE DISTRIBUTION','ACCUMULATION OBSERVED','MIXED EVIDENCE','SUPPLY UNKNOWN'];
  need(states.includes(packet.state),'Unsupported supply state.');
  return {...out,asOf:packet.asOf,status:stale?'STALE':supported?'REPORTED':'UNKNOWN',
   state:!stale&&supported?packet.state:'SUPPLY UNKNOWN',
   summary:stale?'Evidence is stale. Current supply direction is unknown.':supported?clean(packet.summary,220):'No linked evidence establishes current supply direction.',
   claims,evidence,limitations:[...out.limitations,...(Array.isArray(packet.limitations)?packet.limitations.slice(0,6).map(x=>clean(x,300)):[])]};
 }catch(e){return unknownSupply(mint,e.message);}
}
// Supplied historical illustration. Deliberately no invented timestamp, signature, receipt or inferred inventory.
export function woflReference(){
 return {...unknownSupply(WOFL_MINT),status:'SUPPLIED HISTORICAL',historical:true,state:'ACTIVE DISTRIBUTION',
  summary:'Buyers are absorbing supply while a launch-linked wallet continues selling.',
  marketCap:175000,liquidity:28000,name:'WOFL',symbol:'WOFL',
  claims:[
   ['launchAcquisition','Launch acquisition','79.31%'],
   ['lpInventory','Controlled LP inventory','20.78%'],
   ['fundingLinked','Funding-linked wallets','4.54%'],
   ['retention','Later whale retention','Mixed'],
   ['distributionTrend','Distribution trend','Measuring']
  ].map(([id,label,value])=>({id,label,value,status:'SUPPLIED HISTORICAL',scope:'Assignment-supplied illustration. Denominator, overlap, source clock and original receipts were not supplied.',evidenceIds:[]})),
  limitations:['Historical illustration only; no independently verified current result.','The percentages have unestablished overlap and denominators. Do not sum them.','Remaining inventory, verified sales and unknown movements are unestablished.','Funding links do not establish common control.']};
}
