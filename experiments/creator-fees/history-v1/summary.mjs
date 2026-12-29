import {integer,key} from './codec.mjs';
export const HISTORY_VERSION='scout-distributions/1';
const money=rows=>{
 const totals={};for(const r of rows)totals[r.asset]=(BigInt(totals[r.asset]||'0')+integer(r.exactAmountBaseUnits)).toString();
 return totals;
};
export function summarize({mint,parsed,coverage,nowUTC,sourceType='public-rpc'}){
 if(!key(mint)||!Number.isFinite(Date.parse(nowUTC)))throw Error('Mint and explicit clock required');
 const missing=parsed.flatMap(x=>x.missingEvidence);
 const ledger=[],seen=new Map();let conflict=false;
 for(const r of parsed.flatMap(x=>x.entries)){
  const id=r.transactionSignature+':'+r.movementIndex;
  const identity=JSON.stringify([r.sourceAccount,r.destinationAccount,r.asset,r.exactAmountBaseUnits,r.economicKind,r.attributionScope,r.mint]);
  if(seen.has(id)){if(seen.get(id)!==identity){conflict=true;missing.push({reason:'Conflicting duplicate movement',signature:r.transactionSignature});}continue;}
  seen.set(id,identity);ledger.push(r);
 }
 const allowed=sourceType==='synthetic'?'SYNTHETIC':'VERIFIED_RPC_FINALIZED';
 const payouts=conflict?[]:ledger.filter(r=>r.mint===mint&&r.economicKind==='recipient-payout'&&r.verificationStatus===allowed);
 const allMissing=[...missing,...(coverage.missingEvidence||[])];
 const hasEvidence=coverage.transactionsParsed>0;
 const known=hasEvidence&&!conflict&&(payouts.length>0||allMissing.length===0);
 const groups=new Map();
 for(const row of payouts){
  const id=row.transactionSignature+':'+row.instructionIndex;
  if(!groups.has(id))groups.set(id,{signature:row.transactionSignature,instruction:row.instructionIndex,slot:row.finalizedSlot,time:row.blockTimeUTC,rows:[]});
  groups.get(id).rows.push(row);
 }
 const distributions=[...groups.values()].map(g=>({...g,amounts:money(g.rows)})).sort((a,b)=>b.slot-a.slot);
 const lastSlot=distributions[0]?.slot,latest=distributions.filter(x=>x.slot===lastSlot);
 const firstSlot=distributions.at(-1)?.slot,first=distributions.filter(x=>x.slot===firstSlot);
 const recipients=new Map();
 for(const r of payouts){
  const k=r.destinationAccount+':'+r.asset;
  if(!recipients.has(k))recipients.set(k,{address:r.destinationAccount,classification:r.recipientClassification,asset:r.asset,amountBaseUnits:'0',observedAllocationsBps:[],identity:'Unknown; no wallet owner/charity identity inferred'});
  const x=recipients.get(k);x.amountBaseUnits=(BigInt(x.amountBaseUnits)+BigInt(r.exactAmountBaseUnits)).toString();
  if(r.allocationBpsAtEvent!==null&&!x.observedAllocationsBps.includes(r.allocationBpsAtEvent))x.observedAllocationsBps.push(r.allocationBpsAtEvent);
 }
 const window=days=>{
  const start=Date.parse(nowUTC)-days*86400000;
  const rows=payouts.filter(r=>r.blockTimeUTC!==null&&Date.parse(r.blockTimeUTC)>=start&&Date.parse(r.blockTimeUTC)<=Date.parse(nowUTC));
  return {amounts:known?money(rows):null,scope:'verified-observed-subset',complete:false,from:new Date(start).toISOString(),to:nowUTC,
   unknownTimeMovements:payouts.filter(r=>r.blockTimeUTC===null).length};
 };
 const times=[...new Set(distributions.map(d=>d.time).filter(Boolean))].map(Date.parse).sort((a,b)=>a-b);
 const gaps=times.slice(1).map((t,i)=>(t-times[i])/1000);
 return {
  version:HISTORY_VERSION,mint,sourceType,generatedAt:nowUTC,
  state:!hasEvidence?'unavailable':allMissing.length||!coverage.allAddressesExhausted?'partial':'observed-window',
  ledger:conflict?[]:ledger,totalVerifiedDistributions:known?money(payouts):null,
  distributions24h:window(1),distributions7d:window(7),
  distributionCount:known?groups.size:null,lastDistribution:latest.length===1?latest[0]:null,
  lastDistributionAmount:latest.length===1?latest[0].amounts:null,
  lastDistributionOrdering:latest.length>1?'unknown-within-same-slot':'slot-ordered',
  firstObservedDistribution:first.length===1?first[0]:null,
  frequency:{observedDistributionTransactions:groups.size,distinctTimedObservations:times.length,
   averageObservedGapSeconds:gaps.length?gaps.reduce((a,b)=>a+b,0)/gaps.length:null,
   scope:'Observed gaps only, not an inferred payout schedule.'},
  recipientBreakdown:[...recipients.values()],
  historicalAllocationChanges:parsed.flatMap(p=>p.routing),
  movements:{creatorWide:ledger.filter(r=>r.attributionScope==='creator-wide-unallocated'),
   relay:ledger.filter(r=>r.economicKind==='donation-relay'),internal:parsed.flatMap(p=>p.observations).filter(o=>/sweep/.test(o.type))},
  observations:parsed.flatMap(p=>p.observations),
  historyCoverage:{...coverage,lifetimeComplete:false,description:'Bounded retained evidence only. Historical creators/configurations may be missing.'},
  missingEvidence:allMissing,
  beneficiaryReceipt:{status:'UNKNOWN',reason:'Neither an on-chain relay movement nor processor settlement proves final beneficiary bank receipt.'},
  interruptionAssessment:{status:'INSUFFICIENT_EVIDENCE',reason:'Pending collection/distribution, relay inactivity, processor delay and redirection need independent observations. No interruption diagnosis from missing history.'}
 };
}
export function attachDistribution(snapshot,history){
 if(snapshot?.mint!==history?.mint||history?.version!==HISTORY_VERSION)throw Error('Distribution contract mismatch');
 return {...snapshot,distributionHistory:history};
}
