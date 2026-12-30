
import {adaptIntelligence} from '../scout-forensics/intelligence.mjs';
import {isMint,fresh,clean,count,finite,units} from '../scout-forensics/model.mjs';
export const ADAPTER_VERSION='scout-mobile-consumer/1';
export const B320_HEAD='3e84e9dcf859fec39d146a328c5df4501ec8f8cb';
export const B319_HEAD='10502e3a5168be5f6408235b49024c31933f634d';
const need=(ok,reason)=>{if(!ok)throw Error(reason);};
const raw=x=>typeof x==='string'&&/^(0|[1-9]\d{0,79})$/.test(x);
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const blank=reason=>({version:ADAPTER_VERSION,status:'UNKNOWN',at:null,change:'What changed is not established.',caution:'Who controls the supply is not verified.',selling:'Unknown',buying:'Unknown',slowing:'Unknown',inventory:'Unknown',market:'Unknown',receipts:[],limitations:[reason],sample:0});
export function adaptConsumer(packet,mint,now,{synthetic=false}={}){
 const out=blank('No compatible evidence is available.');
 try{
  need(isMint(mint),'Invalid mint');
  need(packet&&JSON.stringify(packet).length<=1000000,'Missing or oversized report');
  let context=null,layers=null,parent=packet;
  if(packet.version==='wave-wallet-context-b/1'){
   context=packet;
   need(context.activate===false&&context.changesParentClassification===false&&context.predictiveScore===null&&context.genuineValidatedPositions===0,'Context safety mismatch');
   need(Array.isArray(context.wallets)&&context.wallets.length<=20,'Context shape mismatch');
   layers=context.layers;
  }else if(packet.version==='wave-layers-b/1')layers=packet;
  else if(packet.version!=='wave-intelligence/2'&&packet.intelligence?.version==='wave-intelligence/2')parent=packet.intelligence;
  if(layers){need(layers.version==='wave-layers-b/1','Layer version mismatch');parent=layers.parent;}
  const b=adaptIntelligence(parent,mint,now,{synthetic});
  Object.assign(out,{status:b.status,at:b.at,receipts:b.receipts,limitations:b.gaps});
  need(b.status!=='UNKNOWN','Invalid parent evidence');
  need(Number.isInteger(parent.baseDecimals)&&parent.baseDecimals>=0&&parent.baseDecimals<=18,'Unknown base precision');
  if(layers){
   need(layers.activate===false&&layers.genuineValidatedCases===0,'Layer safety mismatch');
   need(layers.mint===mint&&layers.pool===parent.pool&&layers.quoteMint===parent.quoteMint&&layers.observedAt===parent.observedAt&&layers.synthetic===synthetic,'Layer identity or cutoff mismatch');
   need(layers.sourceConfidence===parent.evidenceConfidence.state,'Layer source mismatch');
   need(same(layers.independentAccumulation,parent.independentAccumulation),'Accumulation conflict');
   need(Array.isArray(layers.largeHolderExits)&&layers.largeHolderExits.length<=1000&&Array.isArray(layers.conflicts)&&layers.conflicts.length<=30&&typeof layers.mixedEvidence==='boolean','Layer shape mismatch');
   const refs=new Set(b.receipts.map(r=>r.id));
   for(const x of layers.largeHolderExits){
    need(isMint(x.wallet)&&['openingRaw','endingRaw','confirmedSoldRaw','transferredOutRaw'].every(k=>raw(x[k]))&&Array.isArray(x.evidenceIds)&&x.evidenceIds.length>0&&x.evidenceIds.every(id=>refs.has(id)),'Exit receipt mismatch');
    need(['OBSERVED_SELLING_AND_INVENTORY_REDUCTION','SELLING_WITH_REPLENISHMENT_OR_BUYING','TRANSFER_ONLY_NOT_SALE'].includes(x.state),'Exit state mismatch');
    need((x.state==='TRANSFER_ONLY_NOT_SALE')===(x.confirmedSoldRaw==='0'),'Transfer is not sale');
   }
   const launch=layers.launchLinkedDistribution,market=layers.overallMarketSellers;
   need(launch&&launch.exhaustionProven===false&&same(launch.remainingInventory,parent.remainingInventory)&&launch.slowing===(parent.distributionTrend?.slowing??null),'Launch conflict');
   const w=parent.distributionVelocity?.['15m'];
   const expected=!w||w.state!=='observed'?'UNKNOWN':w.grossSoldRaw==='0'?'INACTIVE_IN_COVERED_WINDOW':'OBSERVED_SELLING';
   need(launch.state===expected,'Launch state conflict');
   need(market&&market.fullMarketInventoryKnown===false&&market.exhaustionProven===false&&Array.isArray(market.windows)&&market.windows.length===3,'Market shape mismatch');
   const states=['UNKNOWN','POSSIBLE_SELL_PRESSURE_EXHAUSTION','SELL_VOLUME_DECLINING','ACTIVE_MARKET_SELLING','NO_SELLS_IN_COVERED_WINDOW'];
   need(states.includes(market.state)&&typeof market.rawDecline==='boolean'&&typeof market.breadthDecline==='boolean'&&typeof market.usdDecline==='boolean','Market state mismatch');
   for(const [i,w] of market.windows.entries()){
    need(w.end===parent.observedAt-(2-i)*900000&&w.start===w.end-900000&&typeof w.complete==='boolean','Market window mismatch');
    need(['soldRaw','boughtRaw'].every(k=>w[k]===null||raw(w[k]))&&['sellerWallets','buyerWallets'].every(k=>w[k]===null||count(w[k])),'Market quantities invalid');
    need(!w.complete||['soldRaw','boughtRaw','sellerWallets','buyerWallets'].every(k=>w[k]!==null),'Missing complete window');
    need(w.complete||['soldRaw','boughtRaw','sellerWallets','buyerWallets'].every(k=>w[k]===null),'Incomplete window promoted');
   }
   need(market.windows.every(w=>w.complete)||market.state==='UNKNOWN','Market coverage mismatch');
   if(context){
    need(context.observedAt===parent.observedAt&&Array.isArray(context.expectedWallets)&&context.expectedWallets.length<=20,'Context cutoff mismatch');
    const seen=new Set();
    for(const w of context.wallets){
     need(isMint(w.wallet)&&context.expectedWallets.includes(w.wallet)&&!seen.has(w.wallet),'Context wallet mismatch');seen.add(w.wallet);
     if(w.report&&w.report.state!=='INSUFFICIENT EVIDENCE')need(w.report.version==='wallet-intelligence-b/1'&&w.report.wallet===w.wallet&&w.report.observedAt===parent.observedAt&&w.report.synthetic===synthetic&&w.report.activate===false&&w.report.genuineValidatedPositions===0&&w.report.quality?.genuineValidatedPositions===0,'Context report mismatch');
    }
   }
  }
  // Exact B releases explicitly retain source authentication HOLD for all genuine input.
  if(b.status!=='SYNTHETIC'||!synthetic||!fresh(b.at,now)){
   out.change=b.status==='STALE'?'This observation has expired.':'What changed is not established.';
   out.caution=b.status==='STALE'?'Current selling and inventory are unknown.':'Who controls the supply is not verified.';
   return out;
  }
  out.selling=b.distributor.startsWith('No attributed sales')?'No launch-linked sales in the covered 15 minutes.':b.distributor.startsWith('Attributed selling observed')?'Launch-linked wallet sold in the covered 15 minutes.':'Unknown';
  out.buying=b.accumulatingCount===null?'Unknown':b.accumulatingCount+' repeat-buying wallets retained tokens in this sample.';
  out.slowing=b.trend;
  out.inventory=b.inventory===null?'Unknown':(units(b.inventory,b.decimals)??b.inventory+' base units')+' tokens in tracked sellable accounts';
  out.change=b.accumulatingCount>0?'Repeat buyers retained tokens.':'A supplied observation is available.';
  out.caution=b.distributor.includes('selling observed')?'A tracked wallet sold in this 15m window.':'Unobserved supply may still be sold.';
  if(layers){
   const m=layers.overallMarketSellers;
   out.market=({UNKNOWN:'Unknown',POSSIBLE_SELL_PRESSURE_EXHAUSTION:'Selling eased across the observed pool; exhaustion is unproven.',SELL_VOLUME_DECLINING:'Less selling in three completed 15-minute windows.',ACTIVE_MARKET_SELLING:'Market selling continues in the covered 15 minutes.',NO_SELLS_IN_COVERED_WINDOW:'No sells in the covered pool window; other venues unknown.'})[m.state];
   out.selling=layers.launchLinkedDistribution.state==='INACTIVE_IN_COVERED_WINDOW'?'No launch-linked sales in the covered 15 minutes.':layers.launchLinkedDistribution.state==='OBSERVED_SELLING'?'Launch-linked wallet sold in the covered 15 minutes.':'Unknown';
   out.slowing=m.state==='UNKNOWN'?'Unknown':m.rawDecline?'Less sold across three completed 15-minute windows.':'A sustained slowdown is not established.';
   if(m.rawDecline&&b.accumulatingCount>0)out.change='Buyers stayed as 15m selling eased.';
   const exits=layers.largeHolderExits.filter(x=>x.confirmedSoldRaw!=='0'&&x.classification!=='launch_linked');
   if(exits.length){out.selling+=' '+exits.length+' other tracked holder'+(exits.length===1?' sold.':'s sold.');out.caution='Other large holders are still selling.';}
   if(layers.conflicts.includes('ACCUMULATION_WITH_LIQUIDITY_DETERIORATION'))out.caution='Liquidity fell despite accumulation.';
   if(layers.conflicts.includes('SELLING_DECLINE_WITH_DEMAND_COLLAPSE')){out.change='Both buying and selling weakened.';out.caution='Less selling may reflect lost demand.';}
   out.limitations.push('Selected pool only; complete market inventory is unknown.');
  }
  return out;
 }catch(e){return blank(e.message);}
}
export function pressure(market,mint,now){
 if(market?.mint!==mint||!isMint(market.pair)||!fresh(market.fetched,now)||!count(market.buys)||!count(market.sells))return {text:'5m buy / sell pressure unknown',at:null,scope:'No current same-pair transaction counts.'};
 return {text:market.buys+' buys · '+market.sells+' sells / 5m',at:market.fetched,scope:'Provider-reported transaction counts in the selected pair, not volume, unique people or order-book pressure.'};
}
export function marketRow(m,mint){
 need(m?.mint===mint&&isMint(mint),'Market mint mismatch');
 const n=x=>finite(x)&&x>=0?x:null;
 return {mint,pair:isMint(m.pair)?m.pair:null,name:clean(m.name,80)||'Token',symbol:clean(m.symbol,24)||'TOKEN',marketCap:n(m.marketCap),liquidity:n(m.liquidity),volume5m:n(m.volume5m),change5m:finite(m.change5m)?m.change5m:null,observedAt:Number.isSafeInteger(m.fetched)?m.fetched:null,
 logo:typeof m.logo==='string'&&/^https:\/\/cdn\.dexscreener\.com\/cms\/images\/[\w-]{1,128}(?:\?width=128&height=128&quality=90&format=auto)?$/.test(m.logo)?m.logo:null};
}
export function shortlist(rows){return rows.filter((r,i,a)=>isMint(r.mint)&&a.findIndex(x=>x.mint===r.mint)===i).slice(0,5);}
