
import {fresh,clean,isMint,finite} from '../scout-forensics/model.mjs';
import {pressure} from './adapter.mjs';
import {ageLabel} from './quick-adapter.mjs';
import {genesisSummary} from './genesis-model.mjs';
export function genesisDisplay(item,now){
 const r=item.genesis.row,s=genesisSummary(r,now),e=s.e;
 const identity=item.row?.mint===r.mint?item.row:{},market=item.market?.mint===r.mint?item.market:null;
 const samePool=market&&(!e?.pool||market.pair===e.pool),flow=samePool?pressure(market,r.mint,now):{text:'Buying / selling unknown',at:null,scope:'No current same-pool activity receipt.'};
 const age=item.profile?.mint===r.mint&&fresh(item.profile.fetched,now)?ageLabel(item.profile.createdAt,now):e?.ageMs!=null?(e.ageMs<60000?Math.floor(e.ageMs/1000)+'s':Math.floor(e.ageMs/60000)+'m')+' observed':identity.ageMs!=null&&finite(identity.ageMs)&&identity.ageMs>=0?Math.floor(identity.ageMs/60000)+'m observed':'Unknown';
 const cap=finite(identity.marketCap)&&identity.marketCap>=0?identity.marketCap:null;
 const liquidity=e?.liquidityUsd??(samePool&&fresh(market.fetched,now)&&finite(market.liquidity)&&market.liquidity>=0?market.liquidity:null);
 let reason=s.reason;
 if(e?.adapterEvidence?.finality==='finalized'&&e.sourceAt===null)reason=flow.at?'The phase is verified; buying and selling counts are provider-reported.':({PRE_BOND:'A pre-bond curve was verified. Buying and selling remain unmeasured.',MIGRATING:'The curve has completed. A usable post-bond pool is not established.',POST_BOND:'A post-bond pool was verified. Buying and selling remain unmeasured.'})[e.stage]||s.reason;
 const sourceAge=e?.sourceAt!=null&&e.sourceAt<=now?Math.floor((now-e.sourceAt)/1000)+'s':'unknown';
 return {...s,reason,symbol:clean(identity.symbol,24),name:clean(identity.name,80),age,cap,capAt:identity.observedAt??null,liquidity,flow,sourceAge,receiptAge:e&&e.receivedAt<=now?Math.floor((now-e.receivedAt)/1000)+'s':null,hasMint:isMint(r.mint)};
}
