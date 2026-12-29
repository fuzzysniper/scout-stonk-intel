import {lookup} from '../lib/live/lookup.mjs';
import {isMint} from '../lib/contract.mjs';
const pending=new Map(), cache=new Map();
export default async function handler(req,res){
 res.setHeader('Cache-Control','private, no-store');
 const end=(code,data)=>{res.statusCode=code;res.setHeader('Content-Type','application/json');res.end(JSON.stringify(data))};
 if(process.env.VERCEL_ENV!=='preview'||req.method!=='GET'||req.headers['x-scout']!=='inspect')return end(403,{error:'Private preview only.'});
 const mints=new URL(req.url,'https://localhost').searchParams.getAll('mint');
 const [mint]=mints;
 if(mints.length!==1||!isMint(mint))return end(400,{error:'Paste a complete Solana mint address.'});
 const hit=cache.get(mint);
 if(hit&&Date.now()-Date.parse(hit.fetched)<15000)return end(200,hit);
 if(!pending.has(mint)&&pending.size>=3)return end(429,{error:'Busy checking other coins. Retry in a few seconds.'});
 try{
   if(!pending.has(mint))pending.set(mint,lookup(mint).finally(()=>pending.delete(mint)));
   const data=await pending.get(mint);
   cache.delete(mint);
   if(cache.size>=32)cache.delete(cache.keys().next().value);
   cache.set(mint,data);
   return end(200,data);
 }catch{return end(503,{error:'Public data unavailable or inconsistent. Retry shortly.'})}
}
