import {isMint} from '../lib/contract.mjs';

const MINUTE=60_000;
const endpoint='https://api.geckoterminal.com/api/v2/networks/solana/pools/';

// GeckoTerminal rows are [opening second, O, H, L, C, USD volume].
// Only the source may report zero. Never impute absent minutes.
export function selectCandles(payload,mint,pair,requestedAt=Date.now(),fetched=requestedAt){
 const meta=payload?.meta, attrs=payload?.data?.attributes, rows=attrs?.ohlcv_list;
 if(meta?.base?.address!==mint||!Array.isArray(rows)||rows.length>61)return null;
 // The standard response has a request UUID in data.id, not a pool address.
 for(const address of [meta.pool?.address,meta.pool_address,attrs.pool_address,attrs.pool?.address]){
   if(address!==undefined&&address!==pair)return null;
 }
 const cutoff=Math.floor(requestedAt/MINUTE)*MINUTE;
 const bars=new Map();
 for(const row of rows){
   if(!Array.isArray(row)||row.length!==6)return null;
   const [seconds,open,high,low,close,usd]=row;
   if(!Number.isSafeInteger(seconds)||seconds<=0||seconds%60!==0||seconds>cutoff/1000)return null;
   const t=seconds*1000;
   if(t===cutoff)continue;
   if(bars.has(t)||![open,high,low,close,usd].every(x=>Number.isFinite(x)&&x>=0))return null;
   bars.set(t,usd);
 }
 const asOf=bars.size?Math.max(...bars.keys())+MINUTE:null;
 const volume={m1:null,m5:null,m15:null,h1:null};
 const result={mint,pair,source:'GeckoTerminal',fetched,asOf,volume,pace:null,paceReason:'incomplete'};
 if(!asOf)return result;
 // Keep recent closed windows separate and explicitly delayed. Never derive live pace from them.
 const stale=fetched-asOf>=2*MINUTE;
 if(stale){
  result.paceReason='stale';
  if(fetched-asOf>=10*MINUTE)return result;
  result.delayedVolume={...volume};
 }
 const windows=stale?result.delayedVolume:volume;
 let total=0,prior=0,active=0;
 for(let i=1;i<=60;i++){
   const value=bars.get(asOf-i*MINUTE);
   if(value===undefined)return result;
   total+=value;
   if(!Number.isFinite(total))return null;
   if(i>5){prior+=value;if(value>0)active++}
   if(i===1)windows.m1=total;
   if(i===5)windows.m5=total;
   if(i===15)windows.m15=total;
 }
 windows.h1=total;
 if(stale)return result;
 // Product guard against tiny denominators, not a predictive threshold.
 if(active<10||prior<100)return {...result,paceReason:'thin'};
 const pace=11*(volume.m5/prior);
 return Number.isFinite(pace)?{...result,pace,paceReason:null}:null;
}

export default async function candles(req,res){
 res.setHeader('Cache-Control','private, no-store');
 res.setHeader('Content-Type','application/json');
 const send=(code,data)=>{res.statusCode=code;res.end(JSON.stringify(data))};
 if(process.env.VERCEL_ENV!=='preview'||req.method!=='GET'||req.headers['x-scout']!=='inspect')return send(403,{});
 const params=new URL(req.url,'https://localhost').searchParams;
 const mint=params.get('mint'),pair=params.get('pair');
 if(params.size!==2||!isMint(mint)||!isMint(pair))return send(400,{});
 const start=Date.now(),before=Math.floor(start/MINUTE)*60-1;
 try{
   const url=endpoint+pair+'/ohlcv/minute?aggregate=1&limit=60&currency=usd&include_empty_intervals=true&before_timestamp='+before;
   const r=await fetch(url,{redirect:'error',cache:'no-store',signal:AbortSignal.timeout(9500)});
   if(!r.ok)throw Error();
   const data=selectCandles(await r.json(),mint,pair,start,Date.now());
   return send(data?200:404,data||{mint,pair});
 }catch{return send(503,{mint,pair})}
}
