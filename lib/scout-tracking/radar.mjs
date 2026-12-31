import {mint} from '../../radar-ops/new-pairs/contract.mjs';
import {receipt} from './pins/receipt326.mjs';
import {need} from './crypto.mjs';
export const A_HEAD='24342e906a0a158804823179cf09439a88d9c6b4';
export function aReceipt({tx,mint:m,pool,source,implementationSha,finality}){
 need(implementationSha===A_HEAD&&finality==='finalized'&&mint(m)&&mint(pool));
 need(source&&Number.isSafeInteger(source.receivedAt)&&/^[a-f0-9]{64}$/.test(source.responseHash));
 const result=receipt(tx,m,pool);return result.state==='net receipt'?{adapter:'scout-a326/1',sourceCommit:A_HEAD,meaning:'net token receipt, not purchase or ownership',receipt:result,source}:null;
}
/** Read-only projection of B's genuine independent journal. No Second Wave filter/rank import. */
export function newPairsView(r,now=Date.now()){
 need(r.version==='new-pairs/1'&&r.mode==='public-research'&&Array.isArray(r.rows)&&r.rows.length<=2500&&r.asOf<=now);
 const population=r.rows.filter(x=>x.at>=now-3600000); // observation freshness, not a 60m minimum age
 const shortlist=population.filter(x=>x.eligibility!=='outside'&&(x.ageMs===null||x.ageMs+now-x.at<=3600000)).sort((a,b)=>a.at-b.at||a.mint.localeCompare(b.mint)).slice(0,20).map(x=>({
  mint:x.mint,pool:x.row.pool,quoteMint:x.row.quoteMint,name:null,symbol:null,ageMs:x.ageMs===null?null:x.ageMs+now-x.at,ageAtFirstSeenMs:x.ageMs,marketAsOf:x.receiptAt,ageBasis:x.row.launchBasis,
  marketCapUsd:x.row.marketCapUsd,liquidityUsd:x.row.liquidityUsd,
  activity:{m1:null,m5:{buys:x.row.buys5m,sells:x.row.sells5m,buyUsd:null,sellUsd:null,netBuyingUsd:null,organicBuyUsd:null,organicSellUsd:null,source:{...x.row.source,receivedAt:x.receiptAt}}},
  supply:null,walletEvidence:null,sources:[{...x.row.source,receivedAt:x.receiptAt}],warnings:x.row.warnings,
  firstSeenAt:x.at,classification:x.state,eligibility:x.eligibility,reasons:x.reasons,ruleVersion:'new-pairs/1',freshness:now-x.receiptAt<=180000?'recent_receipt':'stale_receipt',sourceClockKnown:x.row.source.sourceAt!==null}));
 return {version:'scout-new-pairs-api/1',status:'available',asOf:now,lastScanAt:r.health.lastScan,coverage:'partial',ranked:false,comparisonCount:r.rows.length,matchedPairs:r.matchedControls.pairs,shortlist,
  report:r,performance:r.performance,matchedControls:r.matchedControls,limitations:r.limitations};
}
