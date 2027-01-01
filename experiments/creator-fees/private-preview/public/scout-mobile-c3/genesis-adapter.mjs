import {fresh} from '../scout-forensics/model.mjs';
import {short} from '../scout-forensics/view.mjs';
import {composeCheck} from './quick-adapter.mjs';
export const GENESIS_UI_VERSION='scout-genesis-ui/1';
export function privateItem(d){
 const e=d.evidence,at=e?.sources?.length?Math.min(...e.sources.map(s=>s.sourceAt??s.receivedAt)):null;
 const flow=e?.activity?.m5,volume=flow&&flow.buyUsd!==null&&flow.sellUsd!==null?flow.buyUsd+flow.sellUsd:null;
 return {mint:d.mint,row:{mint:d.mint,symbol:e?.symbol||short(d.mint),name:e?.name||'Identity unavailable',marketCap:e?.marketCapUsd??null,liquidity:e?.liquidityUsd??null,observedAt:at},
  market:{mint:d.mint,pair:e?.pool,marketCap:e?.marketCapUsd??null,liquidity:e?.liquidityUsd??null,volume5m:volume,fetched:at},
  profile:{mint:d.mint,createdAt:e?.ageMs!==null&&e?.ageMs!==undefined&&d.decisionAt?d.decisionAt-e.ageMs:null,fetched:at},
  quickDecision:d.quickDecision||{version:'quick/1',state:'unknown',reason:'unavailable'},quickMint:d.mint,serverObservation:d,errors:{},stage:null};
}
export function genesisDecision(item,now,{synthetic=false}={}){
 const v=composeCheck(item,now,{synthetic}),m=item.market||item.row,current=fresh(m.fetched??item.row?.observedAt,now);
 let state='INSUFFICIENT DATA';
 if(current){
  if(item.newPair)state=item.newPair.state==='QUICK FLIP CANDIDATE'?'EARLY':item.newPair.state==='WATCH'?'WATCH':'INSUFFICIENT DATA';
  else state=v.state==='momentum'?'MOMENTUM':v.state==='watch'?'WATCH':v.state==='pass'?(v.decision?.reason==='net selling or flat'?(v.decision.sells>v.decision.buys?'DISTRIBUTING':'WATCH'):'HIGH RISK'):'INSUFFICIENT DATA';
 }
 const row=item.newPair?.row,stage=fresh(row?.receivedAt,now)?({'pre-graduation':'Pre-bond · reported',migrated:'Post-bond · reported'})[row.stage]||'Bond stage unknown':'Bond stage unknown';
 return {...v,stateLabel:state,current,stage,progress:null,roundTrip:null};
}
