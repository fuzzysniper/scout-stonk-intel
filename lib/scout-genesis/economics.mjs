import {SIZES,finite,integer,hash,mint,freshAtReceipt} from './protocol.mjs';
const raw=x=>typeof x==='string'&&/^[1-9][0-9]{0,19}$/.test(x)&&BigInt(x)<=18446744073709551615n;
const nullResult=reason=>({state:'unavailable',reason,netReturn:null,lossSensitivity:null});
/** Quotes need verified pool/quote conversion, route depth, fee + network cost and exact units.
 * Fee amounts are USD; grossUsd is BEFORE both fees and network cost. Impact is embedded in gross.
 * No treating a spot price or constant-product guess as executable evidence. */
export function quoteValid(q,e,side){
 return q&&q.side===side&&SIZES.includes(q.sizeUsd)&&raw(q.baseRaw)&&mint(e.pool)&&mint(e.quoteMint)&&q.mint===e.mint&&q.pool===e.pool&&q.quoteMint===e.quoteMint&&freshAtReceipt(e)&&q.observedAt===e.receivedAt&&integer(q.validUntil)&&q.validUntil>=q.observedAt&&q.validUntil-q.observedAt<=5000&&q.executable===true&&q.depthVerified===true&&q.conversionVerified===true&&q.feesComplete===true&&hash(q.responseHash)&&e.sources.some(s=>s.responseHash===q.responseHash)&&finite(q.grossUsd)&&finite(q.feesUsd)&&finite(q.networkUsd)&&finite(q.impactBps)&&q.impactBps<=10000;
}
export function entries(e,acceptedAt){
 return SIZES.map(sizeUsd=>{
  const candidates=e?.quotes?.filter(q=>q.side==='buy'&&q.sizeUsd===sizeUsd)??[];
  const q=candidates.length===1?candidates[0]:null;
  if(!e||e.state!=='observed'||e.receivedAt<acceptedAt+5000||e.receivedAt>acceptedAt+10000||!quoteValid(q,e,'buy')||q.grossUsd+q.feesUsd+q.networkUsd>sizeUsd||q.grossUsd+q.feesUsd+q.networkUsd<=0)return {sizeUsd,state:'entry_unavailable',position:null};
  return {sizeUsd,state:'paper_entered',position:{mint:e.mint,pool:e.pool,quoteMint:e.quoteMint,baseRaw:q.baseRaw,costUsd:q.grossUsd+q.feesUsd+q.networkUsd,unspentUsd:sizeUsd-(q.grossUsd+q.feesUsd+q.networkUsd),enteredAt:e.receivedAt,responseHash:q.responseHash}};
 });
}
export function exitOutcome(entry,e,graduation){
 if(!entry?.position)return nullResult('entry_unavailable');
 if(!e)return {...nullResult('observation_missing'),lossSensitivity:{fullLossNetReturn:-entry.position.costUsd/entry.sizeUsd}};
 const p=entry.position;
 if(e.mint!==p.mint)return nullResult('identity_mismatch');
 if(e.pool!==p.pool&&!(graduation?.mint===p.mint&&graduation.fromPool===p.pool&&graduation.toPool===e.pool&&graduation.identityVerified===true&&graduation.occurredAt>=p.enteredAt))return nullResult('unverified_pool_transition');
 const qs=e.quotes.filter(q=>q.side==='sell'&&q.sizeUsd===entry.sizeUsd&&q.baseRaw===p.baseRaw);
 const q=qs.length===1?qs[0]:null;
 if(q?.failure==='verified_no_route'&&freshAtReceipt(e)&&hash(q.responseHash)&&e.sources.some(s=>s.responseHash===q.responseHash)&&q.mint===p.mint&&q.pool===e.pool&&q.quoteMint===e.quoteMint&&q.observedAt===e.receivedAt)return {state:'observed_exit_failure',reason:'verified_no_route',netReturn:null,lossSensitivity:{fullLossNetReturn:-p.costUsd/entry.sizeUsd}};
 if(e.state!=='observed'||!quoteValid(q,e,'sell'))return {...nullResult('exact_units_or_fees_unavailable'),lossSensitivity:{fullLossNetReturn:-p.costUsd/entry.sizeUsd}};
 const proceeds=q.grossUsd-q.feesUsd-q.networkUsd;
 return {state:'paper_exit',netReturn:(proceeds-p.costUsd)/entry.sizeUsd,proceedsUsd:proceeds,reason:null,lossSensitivity:null,observedAt:e.receivedAt,responseHash:q.responseHash};
}
export function sampled(points,baselineAt){
 const observed=points.filter(p=>p?.state==='paper_exit'&&finite(p.observedAt)&&Number.isFinite(p.netReturn)).sort((a,b)=>a.observedAt-b.observedAt);
 const result={count:observed.length,sampledMfe:observed.length?Math.max(...observed.map(x=>x.netReturn)):null,sampledMae:observed.length?Math.min(...observed.map(x=>x.netReturn)):null,firstGainMs:{},firstLossMs:{},basis:'sampled executable paper exits; not continuous highs/lows'};
 for(const n of [0.25,0.5,1]){result.firstGainMs[n]=observed.find(x=>x.netReturn>=n)?.observedAt-baselineAt;result.firstLossMs[n]=observed.find(x=>x.netReturn<=-n)?.observedAt-baselineAt;for(const k of ['firstGainMs','firstLossMs'])if(!Number.isFinite(result[k][n]))result[k][n]=null;}
 return result;
}
