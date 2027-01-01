
import {classify} from './quick-classifier.mjs';
import {isMint,fresh,finite} from '../scout-forensics/model.mjs';
export const QUICK_UI_VERSION='scout-quick-ui/1';
const pct=n=>finite(n)&&n>=0&&n<=100;
const need=(yes,why)=>{if(!yes)throw Error(why);};
export function poolFlow(value,mint,pair,now){
 const unknown={status:'UNKNOWN',line:'Wallet flow unavailable',trades:[],reason:'No current, compatible pool receipt.'};
 try{
  const f=value;
  need(f&&f.source==='GeckoTerminal'&&f.mint===mint&&f.pair===pair&&isMint(mint)&&isMint(pair),'Pool identity mismatch');
  need(fresh(f.now,now)&&f.start===f.now-300000&&Number.isSafeInteger(f.latest)&&f.latest>=f.now-180000&&f.latest<=f.now,'Pool receipt stale or incomplete');
  need(/^[a-f0-9]{64}$/.test(f.hash)&&Array.isArray(f.trades)&&f.trades.length>0&&f.trades.length<=500,'Pool provenance unavailable');
  const ids=new Set(),wallets=new Map();
  for(const e of f.trades){
   need(typeof e.id==='string'&&e.id.length<=160&&!ids.has(e.id)&&isMint(e.w)&&Number.isSafeInteger(e.t)&&e.t>=f.start&&e.t<=f.now&&finite(e.usd)&&e.usd!==0&&typeof e.tx==='string'&&e.tx.length<=128,'Invalid swap receipt');
   ids.add(e.id);wallets.set(e.w,(wallets.get(e.w)||0)+e.usd);
  }
  const total=[...wallets.values()].reduce((s,v)=>s+v,0),largest=Math.max(0,...wallets.values());
  const near=(a,b)=>finite(a)&&Math.abs(a-b)<=Math.max(1e-7,Math.abs(b)*1e-9);
  need(near(f.net,total)&&near(f.without,total-largest)&&f.count===wallets.size&&f.buyers===[...wallets.values()].filter(x=>x>0).length,'Flow amounts conflict');
  need(largest===0?f.top===null:isMint(f.top)&&near(wallets.get(f.top),largest),'Largest buyer mismatch');
  need(Math.max(...f.trades.map(x=>x.t))===f.latest,'Receipt clock conflict');
  return {...f,status:'PRELIMINARY',line:f.net<=0?'More selling than buying in the sampled pool':f.without<=0?'Net buying depends on one reported address':'Net buying remains without the largest indexed address',reason:'Indexer-reported swaps grouped by from-address in one pool. Token recipients are unverified; these addresses do not prove independent buyers or common ownership.'};
 }catch(e){return {...unknown,reason:e.message};}
}
// Explicit projection of fields actually returned by A's existing protected endpoints.
// Authority, bot-held supply, bundle inventory and launch-minute swap history are NOT exported.
export function fromExistingA(item,now){
 const mint=item.mint,i=item.intel,m=item.market,profile=item.profile;
 if(!isMint(mint)||i?.mint!==mint||i.source!=='Jupiter'||i.stale===true||!fresh(i.fetched,now)||!fresh(i.updatedAt,now)||m?.mint!==mint||!fresh(m.fetched,now))return {version:'quick/1',state:'unknown',reason:'unavailable'};
 const w=i.windows?.m5??{};
 return classify({id:mint,dev:i.dev,updatedAt:i.updatedAt,createdAt:profile?.mint===mint&&fresh(profile.fetched,now)&&Number.isSafeInteger(profile.createdAt)?new Date(profile.createdAt).toISOString():null,
  liquidity:m.liquidity,mcap:m.marketCap,audit:{topHoldersPercentage:i.topHoldersPct},
  stats5m:{buyVolume:w.buyUSD,sellVolume:w.sellUSD,buyOrganicVolume:w.organicBuyUSD,sellOrganicVolume:w.organicSellUSD}},null,now);
}
export function decisionView(d,{now,mode='provider',mint,boundMint=mint}){
 const unknown=why=>({version:QUICK_UI_VERSION,state:'unknown',label:'Not enough evidence yet',status:'UNKNOWN',reasons:[why],creator:'Unknown',bot:'Unknown',bundle:'Unknown',sourceAt:Number.isSafeInteger(d?.sourceAt)&&d.sourceAt>0?d.sourceAt:null,decision:null});
 try{
  need(isMint(mint)&&mint===boundMint,'Token identity does not match.');
  need(d?.version==='quick/1'&&['unknown','pass','watch','momentum'].includes(d.state),'Quick Check is unavailable.');
  if(d.state==='unknown')return unknown(d.reason==='stale'?'The source observation has expired.':'Some supply evidence is missing.');
  need(fresh(d.sourceAt,now)&&d.sourceAt<=now,'The source observation has expired.');
  need(['active authority','bot share','liquidity','net selling or flat','supply or demand needs review','positive flow'].includes(d.reason),'Classification reason is unsupported.');
  need(d.state==='pass'?['active authority','bot share','liquidity','net selling or flat'].includes(d.reason):d.state==='watch'?d.reason==='supply or demand needs review':d.reason==='positive flow','Classification and reason conflict.');
  for(const n of [d.bot,d.bundle,d.top])need(n==null||pct(n),'Supply percentage is invalid.');
  for(const n of [d.liquidity,d.cap,d.buys,d.sells,d.organicBuys,d.organicSells])need(n==null||finite(n)&&n>=0,'Reported amount is invalid.');
  need(d.state!=='momentum'||d.reason==='positive flow'&&d.mintOff===true&&d.freezeOff===true&&pct(d.bot)&&d.bot<40&&pct(d.bundle)&&d.bundle<5&&pct(d.top)&&d.top<30&&d.exit==='not observed'&&d.liquidity>=5000&&d.buys>d.sells&&d.organicBuys>d.organicSells,'Momentum evidence is inconsistent.');
  const labels={pass:'Skip for now',watch:'Needs a closer look',momentum:'Momentum to investigate'};
  const reasons={
   'active authority':'A mint or freeze authority is still enabled.',
   'bot share':'Bot activity is elevated in the provider estimate.',
   liquidity:'Reported liquidity is below $5,000.',
   'net selling or flat':'Selling is matching or exceeding buying.',
   'supply or demand needs review':d.bot>=40?'Bot activity is elevated in the provider estimate.':d.bundle>=5?'Provider reports '+d.bundle+'% of supply in bundles.':d.top>=30?'Large holders have a concentrated share of supply.':'Demand or supply evidence is still incomplete.',
   'positive flow':'Buying is outweighing selling in this window.'
  };
  const extra=d.exit==='fast'?'The listed creator sold early in the returned swaps.':d.exit==='not observed'?'No fast creator exit in the swaps returned.':'Creator selling is not established.';
  return {version:QUICK_UI_VERSION,state:d.state,label:labels[d.state],status:mode==='synthetic'?'SYNTHETIC':'PRELIMINARY',sourceAt:d.sourceAt,decision:d,reasons:[reasons[d.reason],extra],
   creator:d.exit==='fast'?'Fast sale reported':d.exit==='not observed'?'Not seen in returned swaps':'Unknown',
   bot:pct(d.bot)?d.bot+'% reported':'Unknown',bundle:pct(d.bundle)?d.bundle+'% reported':'Unknown'};
 }catch(e){return unknown(e.message);}
}
export function composeCheck(item,now,{synthetic=false}={}){
 const market=item.market,flow=poolFlow(market?.walletFlow,item.mint,market?.pair,now);
 // Parent integrations may provide the exact B decision plus its request-bound mint.
 const supplied=item.quickDecision;
 const decision=supplied??fromExistingA(item,now);
 const view=decisionView(decision,{mint:item.mint,boundMint:supplied?item.quickMint:item.mint,now,mode:synthetic?'synthetic':'provider'});
 if(view.state==='unknown'){
  view.reasons=[flow.status==='PRELIMINARY'?flow.line:view.reasons[0],'Creator exit is not established.','Bot and bundled holdings are still unknown.'].slice(0,3);
 }
 return {...view,flow,synthetic};
}
export function eligibleCheck(item,now){
 return isMint(item?.mint)&&item.market?.mint===item.mint&&isMint(item.market.pair)&&fresh(item.market.fetched,now)&&finite(item.market.marketCap)&&item.market.marketCap>0&&finite(item.market.liquidity)&&item.market.liquidity>=0;
}
export function ageLabel(created,now){
 if(!Number.isSafeInteger(created)||created<=0||created>now)return 'Unknown';
 const min=Math.floor((now-created)/60000);return min<60?min+'m':min<1440?Math.floor(min/60)+'h':Math.floor(min/1440)+'d';
}
