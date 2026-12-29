import {isMint} from '../lib/contract.mjs';

export function selectProfile(rows,mint,now=Date.now()){
 const token=rows.find(t=>t?.id===mint);
 if(!token)return null;
 const created=typeof token.createdAt==='string'?Date.parse(token.createdAt):NaN;
 const count=token.holderCount;
 const trades=token.stats5m;
 const usd=x=>Number.isFinite(x)&&x>=0?x:null;
 return {mint,fetched:now,
   traders:Number.isSafeInteger(trades?.numTraders)&&trades.numTraders>=0?trades.numTraders:null,
   buyUSD:usd(trades?.buyVolume),sellUSD:usd(trades?.sellVolume),
   createdAt:created>=Date.UTC(2020,0,1)&&created<=now?created:null,
   holders:Number.isSafeInteger(count)&&count>=0?count:null};
}
export default async function profile(req,res){
 res.setHeader('Cache-Control','private, no-store');
 res.setHeader('Content-Type','application/json');
 const send=(code,data)=>{res.statusCode=code;res.end(JSON.stringify(data))};
 if(process.env.VERCEL_ENV!=='preview'||req.method!=='GET'||req.headers['x-scout']!=='inspect')return send(403,{});
 const keys=new URL(req.url,'https://localhost').searchParams.getAll('mint');
 const [mint]=keys;
 if(keys.length!==1||!isMint(mint))return send(400,{});
 try{
   const r=await fetch('https://lite-api.jup.ag/tokens/v2/search?query='+mint,
     {redirect:'error',cache:'no-store',signal:AbortSignal.timeout(8000)});
   if(!r.ok)throw Error();
   const data=selectProfile(await r.json(),mint);
   return send(data?200:404,data||{mint});
 }catch{return send(503,{mint})}
}
