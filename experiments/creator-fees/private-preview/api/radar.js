import {isMint} from '../lib/contract.mjs';
import {selectMarket,rollingPace} from './market.js';

const dex='https://api.dexscreener.com/';
const screens=['toptrending/5m','toptraded/1h'];
const inRange=(x,a,b)=>Number.isFinite(x)&&x>=a&&x<=b;
const count=x=>Number.isSafeInteger(x)&&x>=0;
export const VERSION='radar-pilot-1';
export function population(feeds,now){
 const seen=new Set(),latest=new Map();
 for(const rows of feeds){
  for(const t of rows){
   if(!isMint(t?.id))continue;
   seen.add(t.id);
   const time=Date.parse(t.updatedAt);
   if(!inRange(now-time,-15000,180000))continue;
   if(!latest.has(t.id)||time>latest.get(t.id).time)latest.set(t.id,{time,t});
  }
 }
 const qualified=[...latest.values()].map(x=>x.t).filter(t=>inRange(t.mcap,20000,5000000)&&t.liquidity>=10000&&Number.isFinite(t.liquidity));
 return {universe:seen.size,stale:seen.size-latest.size,qualified};
}

export function evaluate(t,pairs,observedAt){
 const market=selectMarket(pairs,t.id);
 if(!market)return null;
 const pair=pairs.find(p=>p.chainId==='solana'&&p.baseToken?.address===t.id&&p.pairAddress===market.pair);
 const s=t.stats5m;
 const pace=rollingPace(pair,observedAt);
 const priceUsd=Number(pair.priceUsd);
 if(!s||!count(s.numTraders)||!inRange(s.buyVolume,0,1e15)||!inRange(s.sellVolume,0,1e15)||
    !inRange(market.marketCap,20000,5000000)||market.liquidity<10000||market.liquidity==null||
    !Number.isFinite(priceUsd)||priceUsd<=0||pace===null||!Number.isFinite(market.change5m)||
    !Number.isFinite(pair.priceChange?.h1)||!inRange(observedAt-Date.parse(t.updatedAt),-15000,180000))return null;
 const net=s.buyVolume-s.sellVolume;
 const misses=[];
 if(pace<2)misses.push('Below 2× pace');
 if(market.volume5m<500)misses.push('Under $500 volume');
 if(s.numTraders<10)misses.push('Under 10 traders');
 if(net<=0)misses.push('No net buying');
 if(Math.abs(market.change5m)>8)misses.push('5m outside ±8%');
 if(Math.abs(pair.priceChange.h1)>25)misses.push('1h outside ±25%');
 return {version:VERSION,mint:t.id,pair:market.pair,observedAt,priceUsd,
  name:market.name,symbol:market.symbol,logo:market.logo,venue:market.venue,marketCap:market.marketCap,
  liquidity:market.liquidity,volume5m:market.volume5m,volume1h:market.volume1h,pace,
  change5m:market.change5m,change1h:pair.priceChange.h1,traders:s.numTraders,net,
  jupiterAt:Date.parse(t.updatedAt),misses};
}
async function get(url){
 const r=await fetch(url,{redirect:'error',cache:'no-store',signal:AbortSignal.timeout(12000)});
 if(!r.ok)throw Error('Feed unavailable');
 const data=await r.json();
 return {data,at:Date.now()};
}
export function rank(rows){
 const order=(x,y)=>y.pace-x.pace||y.traders-x.traders||x.mint.localeCompare(y.mint);
 const passed=rows.filter(x=>!x.misses.length).sort(order);
 return {passed:passed.length,matches:passed.slice(0,5),near:rows.filter(x=>x.misses.length===1).sort(order).slice(0,4)};
}
export async function scan({includeRows=false}={}){
 const feeds=await Promise.all(screens.map(async screen=>{
  try{const {data}=await get('https://lite-api.jup.ag/tokens/v2/'+screen+'?limit=100');
   return Array.isArray(data)?data.slice(0,100):[]}catch{return []}
 }));
 if(!feeds.some(rows=>rows.length))throw Error('No discovery data');
 const {universe,stale,qualified}=population(feeds,Date.now());
 const chunks=[];
 for(let i=0;i<qualified.length;i+=25)chunks.push(qualified.slice(i,i+25));
 const batches=await Promise.all(chunks.map(async tokens=>{
  try{
   const {data,at}=await get(dex+'tokens/v1/solana/'+tokens.map(t=>t.id).join(','));
   if(!Array.isArray(data))return null;
   return tokens.map(t=>evaluate(t,data,at)).filter(Boolean);
  }catch{return null}
 }));
 if(chunks.length&&batches.every(x=>!x))throw Error('No market data');
 const rows=batches.filter(Boolean).flat();
 return {version:VERSION,asOf:Date.now(),universe,stale,screened:qualified.length,checked:rows.length,
  feeds:feeds.map(x=>x.length),failedBatches:batches.filter(x=>!x).length,...rank(rows),...(includeRows?{rows}:{})};
}
export async function quotes(keys){
 const {data,at}=await get(dex+'latest/dex/pairs/solana/'+keys.join(','));
 if(!Array.isArray(data.pairs))throw Error('Quotes unavailable');
 return {asOf:at,quotes:data.pairs.filter(p=>p.chainId==='solana'&&keys.includes(p.pairAddress)&&isMint(p.baseToken?.address)
   &&Number.isFinite(Number(p.priceUsd))&&Number(p.priceUsd)>0)
  .map(p=>({mint:p.baseToken.address,pair:p.pairAddress,priceUsd:Number(p.priceUsd),observedAt:at}))};
}
export default async function handler(req,res){
 res.setHeader('Cache-Control','private, no-store');
 res.setHeader('Content-Type','application/json');
 const end=(status,data)=>{res.statusCode=status;res.end(JSON.stringify(data))};
 if(process.env.VERCEL_ENV!=='preview'||req.method!=='GET'||req.headers['x-scout']!=='inspect')return end(403,{});
 const q=new URL(req.url,'https://localhost').searchParams;
 const keys=q.get('pairs')?.split(',');
 if(q.size&&(!keys||q.size!==1||keys.length>25||new Set(keys).size!==keys.length||keys.some(k=>!isMint(k))))return end(400,{});
 try{return end(200,keys?await quotes(keys):await scan())}
 catch{return end(503,{error:'Feed unavailable. Retry shortly.'})}
}
