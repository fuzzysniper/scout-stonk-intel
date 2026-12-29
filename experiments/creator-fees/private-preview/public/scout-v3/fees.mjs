
import {isMint,count,finite,fresh,units} from './model.mjs';
export function feeView(d,mint,history=null,now=Date.now()){
 if(!d)return {state:'UNAVAILABLE',recipients:[],unknown:'Fee allocation and accrued fees unavailable.',history:null};
 if(d.mint!==mint||!isMint(mint))throw Error('Fee mint mismatch');
 const refs=Object.entries(d.trace||{}).map(([source,r])=>({source,...r}));
 const base={state:fresh(d.fetched,now)?'REPORTED':'STALE',recipients:[],refs,slot:d.slot,fetched:d.fetched,history:null,
  unknown:'Ultimate beneficiary receipt and official endorsement are unknown.'};
 if(d.kind==='split'){
  const rows=d.recipients;
  if(!Array.isArray(rows)||!rows.length||rows.length>10||rows.some(r=>!isMint(r.address)||!count(r.bps)||r.bps<=0)||new Set(rows.map(r=>r.address)).size!==rows.length||rows.reduce((s,r)=>s+r.bps,0)!==10000)throw Error('Allocation invalid');
  base.recipients=rows.map(r=>({...r,identity:'Wallet / program address; beneficial identity unverified'}));
  base.admin=d.adminRevoked===true?'Creator administration revoked':d.adminRevoked===false?'Creator administration remains editable':'Creator administration unknown';
  // Preserve Agent A decimals without recomputing claimability or summing unlike counters.
  const decimal=v=>typeof v==='string'&&/^(0|[1-9]\d{0,30})(\.\d{1,18})?$/.test(v)?v:null;
  base.accrued={SOL:decimal(d.sol),WSOL:decimal(d.wrapped)};
  if(d.beneficiary)base.processor={name:String(d.beneficiary.name||'Processor-reported beneficiary').slice(0,100),netUSD:decimal(d.beneficiary.net),relaySOL:decimal(d.beneficiary.total),last:d.beneficiary.last,
   scope:'Linked donation relay counter / processor-reported settlement. Neither is an independently verified charity bank receipt or complete distribution ledger.'};
 }else if(d.kind==='creator')base.admin='Direct creator routing reported; collection history unavailable';
 else base.unknown=String(d.reason||'Routing unsupported or unavailable').slice(0,240);
 if(history){
  if(history.version!=='scout-distributions/1'||history.mint!==mint||history.sourceType!=='public-rpc'||history.historyCoverage?.lifetimeComplete!==false)throw Error('History incompatible');
  const rows=history.ledger;if(!Array.isArray(rows)||rows.length>200||rows.some(r=>r.verificationStatus!=='VERIFIED_RPC_FINALIZED'||r.requestedMint!==mint))throw Error('History provenance incompatible');
  base.history={total:history.totalVerifiedDistributions,rows:rows.filter(r=>r.mint===mint&&r.economicKind==='recipient-payout'),last:history.lastDistribution,
   scope:'Verified observed subset only; partial history, not lifetime earnings.',generatedAt:history.generatedAt,missing:history.missingEvidence||[]};
 }
 return base;
}
