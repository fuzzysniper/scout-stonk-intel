import {isMint} from '../lib/contract.mjs';
const amount=x=>Number.isFinite(x)&&x>=0?x:null;
const clean=(s,n)=>typeof s==='string'?s.normalize('NFC').replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g,'').trim().slice(0,n):'';
const positive=x=>Number.isFinite(x)&&x>0?x:null;
export function selectMarket(pairs,mint){
 const rows=pairs.filter(p=>p?.chainId==='solana'&&p.baseToken?.address===mint&&isMint(p.pairAddress));
 const rank=p=>positive(p.liquidity?.usd)??0;
 const pair=rows.sort((a,b)=>rank(b)-rank(a))[0];
 if(!pair)return null;
 const image=pair.info?.imageUrl?.match?.(/^https:\/\/cdn\.dexscreener\.com\/cms\/images\/([\w-]{1,128})(?:\?|$)/);
 return {mint,name:clean(pair.baseToken.name,80),symbol:clean(pair.baseToken.symbol,32),
   pair:pair.pairAddress,logo:image?'https://cdn.dexscreener.com/cms/images/'+image[1]+'?width=128&height=128&quality=90&format=auto':null,
   marketCap:positive(pair.marketCap),liquidity:amount(pair.liquidity?.usd),volume24h:amount(pair.volume?.h24),fetched:Date.now()};
}
export default async function market(req,res){
 res.setHeader('Cache-Control','private, no-store');
 res.setHeader('Content-Type','application/json');
 const send=(status,data)=>{res.statusCode=status;res.end(JSON.stringify(data))};
 if(process.env.VERCEL_ENV!=='preview'||req.method!=='GET'||req.headers['x-scout']!=='inspect')return send(403,{});
 const keys=new URL(req.url,'https://localhost').searchParams.getAll('mint');
 const [mint]=keys;
 if(keys.length!==1||!isMint(mint))return send(400,{});
 try{
   const r=await fetch('https://api.dexscreener.com/tokens/v1/solana/'+mint,{redirect:'error',cache:'no-store',signal:AbortSignal.timeout(6500)});
   if(!r.ok)throw Error();
   const data=selectMarket(await r.json(),mint);
   return send(data?200:404,data||{mint});
 }catch{return send(503,{mint})}
}
