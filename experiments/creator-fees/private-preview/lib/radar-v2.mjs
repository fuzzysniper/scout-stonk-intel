import {isMint} from './contract.mjs';
import {selectMarket,rollingPace} from '../api/market.js';

export const VERSION='radar-discovery-2';
const minute=60_000;
const valid=(x,min=0,max=1e15)=>Number.isFinite(x)&&x>=min&&x<=max;
const timestamp=x=>typeof x==='string'?Date.parse(x):NaN;
const inBounds=(cap,liq)=>valid(cap,20_000,5_000_000)&&valid(liq,10_000);
const fresh=(t,now)=>valid(now-timestamp(t.updatedAt),-15_000,180_000);

export function extract(source,rows){
 const ids=new Set();
 for(const row of rows.slice(0,source==='newPools'?20:30)){
  let mint;
  if(source==='recent')mint=row?.id;
  if(source==='profiles'&&row?.chainId==='solana')mint=row.tokenAddress;
  if(source==='newPools'){
   const token=row?.relationships?.base_token?.data;
   if(token?.type==='token'&&typeof token.id==='string'&&token.id.startsWith('solana_'))mint=token.id.slice(7);
  }
  if(isMint(mint))ids.add(mint);
 }
 return [...ids];
}

export function candidates(sources){
 const result=new Map();
 for(const {source,rows} of sources){
  for(const mint of extract(source,rows??[])){
   if(!result.has(mint))result.set(mint,[]);
   result.get(mint).push(source);
  }
 }
 return result;
}

// Every row is an experimental observation. Never promote it to the V1 sample.
export function evaluateDiscovery(t,pairs,observedAt,sources,inV1=null){
 if(!isMint(t?.id)||!fresh(t,observedAt)||!inBounds(t.mcap,t.liquidity))return null;
 const jupiterAt=timestamp(t.updatedAt),created=timestamp(t.createdAt);
 const ageMs=observedAt-created;
 const market=selectMarket(pairs.filter(Boolean),t.id);
 if(!market||!inBounds(market.marketCap,market.liquidity)||!valid(ageMs,5*minute)||created<=0)return null;
 const pair=pairs.find(p=>p?.chainId==='solana'&&p.baseToken?.address===t.id&&p.pairAddress===market.pair);
 const pairAgeMs=observedAt-pair.pairCreatedAt;
 if(!Number.isSafeInteger(pair.pairCreatedAt)||pair.pairCreatedAt<=0||!valid(pairAgeMs,5*minute))return null;
 const priceUsd=Number(pair.priceUsd),s=t.stats5m;
 if(!['string','number'].includes(typeof pair.priceUsd)||!Number.isFinite(priceUsd)||priceUsd<=0||
    !Number.isSafeInteger(s?.numTraders)||s.numTraders<0||!valid(s.buyVolume)||!valid(s.sellVolume)||
    !valid(market.volume5m)||!valid(market.change5m,-100)||market.buys===null||market.sells===null)return null;
 const early=ageMs<60*minute;
 // A migrated old mint with a new pair cannot use the new-token exception.
 if(early&&pairAgeMs>=60*minute)return null;
 const pace=early?null:rollingPace(pair,observedAt);
 const change1h=early?null:pair.priceChange?.h1;
 if(!early&&(pace===null||!valid(change1h,-100)))return null;
 const net=s.buyVolume-s.sellVolume,change5m=market.change5m;
 if(change5m< -8||change1h< -25)return null;
 const mode=change5m>20||change1h>50?'Extended':
  early||change5m>8||change1h>25?'Ignition':'Accumulation';
 const misses=[];
 if(!early&&pace<2)misses.push('Below 2× pace');
 if(market.volume5m<500)misses.push('Under $500 volume');
 if(s.numTraders<10)misses.push('Under 10 traders');
 if(net<=0)misses.push('No net buying');
 if(early&&change5m<=0)misses.push('No 5m price increase');
 return {version:VERSION,baselineEligible:false,mode,early,ageMs,pairAgeMs,sources,inV1,
   mint:t.id,pair:market.pair,observedAt,priceUsd,jupiterAt,
   name:market.name,symbol:market.symbol,logo:market.logo,venue:market.venue,
   marketCap:market.marketCap,liquidity:market.liquidity,volume5m:market.volume5m,
   volume1h:early?null:market.volume1h,pace,change5m,change1h,
   traders:s.numTraders,net,buyVolume:s.buyVolume,sellVolume:s.sellVolume,
   buys:market.buys,sells:market.sells,misses};
}

export function rankDiscovery(rows){
 const order=(a,b)=>b.traders-a.traders||b.volume5m-a.volume5m||a.mint.localeCompare(b.mint);
 const signals=rows.filter(r=>r.mode!=='Extended');
 const passed=signals.filter(r=>!r.misses.length).sort(order);
 return {passed:passed.length,matches:passed.slice(0,8),
  near:signals.filter(r=>r.misses.length===1).sort(order).slice(0,4),
  extended:rows.filter(r=>r.mode==='Extended').sort(order).slice(0,4)};
}

export function assess(discovered,records,pairs,now,prior){
 const latest=new Map(),rows=[];
 for(const t of records){
  if(!discovered.has(t?.id))continue;
  const previous=latest.get(t.id);
  if(!previous||!fresh(previous,now)||fresh(t,now)&&timestamp(t.updatedAt)>timestamp(previous.updatedAt))latest.set(t.id,t);
 }
 let stale=0,screened=0,overlap=prior?0:null;
 for(const [id,sources] of discovered){
  const inV1=prior?prior.has(id):null;
  if(inV1)overlap++;
  const t=latest.get(id);
  if(!t)continue;
  if(!fresh(t,now)){stale++;continue}
  if(!inBounds(t.mcap,t.liquidity))continue;
  screened++;
  const row=evaluateDiscovery(t,pairs,now,sources,inV1);
  if(row)rows.push(row);
 }
 return {universe:discovered.size,overlap,missing:discovered.size-latest.size,stale,screened,
  checked:rows.length,excluded:discovered.size-rows.length,...rankDiscovery(rows)};
}
