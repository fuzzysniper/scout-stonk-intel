import {flow} from '../lib/flow.mjs';
import {isMint} from '../lib/contract.mjs';
const amount=x=>Number.isFinite(x)&&x>=0?x:null;
const clean=(s,n)=>typeof s==='string'?s.normalize('NFC').replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g,'').trim().slice(0,n):'';
const positive=x=>Number.isFinite(x)&&x>0?x:null;
// Rolling same-pair comparison. Reject shallow or inconsistent denominators.
export function rollingPace(pair,now){
 const v=pair.volume,tx=pair.txns,age=pair.pairCreatedAt;
 if(!Number.isSafeInteger(age)||age<=0||now-age<3600000||
    amount(v?.m5)==null||amount(v?.h1)==null||v.h1-v.m5<100)return null;
 let prior=0;
 for(const side of ['buys','sells']){
  const h=tx?.h1?.[side],m=tx?.m5?.[side];
  if(!Number.isSafeInteger(h)||!Number.isSafeInteger(m)||m<0||h<m)return null;
  prior+=h-m;
 }
 const ratio=11*(v.m5/(v.h1-v.m5));
 return prior>=10&&Number.isFinite(ratio)?ratio:null;
}
export function selectMarket(pairs,mint){
 const rows=pairs.filter(p=>p?.chainId==='solana'&&p.baseToken?.address===mint&&isMint(p.pairAddress));
 const rank=p=>positive(p.liquidity?.usd)??0;
 const pair=rows.sort((a,b)=>rank(b)-rank(a))[0];
 if(!pair)return null;
 const image=pair.info?.imageUrl?.match?.(/^https:\/\/cdn\.dexscreener\.com\/cms\/images\/([\w-]{1,128})(?:\?|$)/);
 const count=x=>Number.isSafeInteger(x)&&x>=0?x:null;
 const tx=pair.txns?.m5;
 return {mint,rollingPace:rollingPace(pair,Date.now()),venue:clean(pair.dexId,36),quote:isMint(pair.quoteToken?.address)?pair.quoteToken.address:null,
   quoteSymbol:clean(pair.quoteToken?.symbol,24),volume5m:amount(pair.volume?.m5),volume1h:amount(pair.volume?.h1),
   volume6h:amount(pair.volume?.h6),buys:count(tx?.buys),sells:count(tx?.sells),
   change5m:Number.isFinite(pair.priceChange?.m5)?pair.priceChange.m5:null,name:clean(pair.baseToken.name,80),symbol:clean(pair.baseToken.symbol,32),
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
   if(data) data.walletFlow=await flow(mint,data.pair).catch(()=>null);
   return send(data?200:404,data||{mint});
 }catch{return send(503,{mint})}
}
