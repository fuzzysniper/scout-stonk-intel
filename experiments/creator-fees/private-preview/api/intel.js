import {createHash} from 'node:crypto';
import {isMint} from '../lib/contract.mjs';
import {selectIntel,supported,decodeHoldings} from '../lib/live/intel.mjs';

const pending=new Map();
async function read(url,init,trace,label){
 const r=await fetch(url,{...init,cache:'no-store',redirect:'error',signal:AbortSignal.timeout(8000)});
 if(!r.ok)throw Error('Provider unavailable');
 const chunks=[];
 let bytes=0;
 for await(const chunk of r.body){
  bytes+=chunk.length;
  if(bytes>262144)throw Error('Payload over limit');
  chunks.push(chunk);
 }
 const body=Buffer.concat(chunks);
 trace[label]={utc:new Date().toISOString(),sha256:createHash('sha256').update(body).digest('hex')};
 return JSON.parse(body.toString());
}

async function inspect(mint){
 const trace={};
 const rows=await read('https://lite-api.jup.ag/tokens/v2/search?query='+mint,{},trace,'jupiter');
 const data=selectIntel(rows,mint);
 if(!data)return null;
 data.trace=trace;
 const token=rows.find(t=>t?.id===mint);
 if(!data.dev||!supported(token))return data;
 try{
  const params=[data.dev,{mint},{encoding:'base64',commitment:'finalized'}];
  const j=await read('https://api.mainnet-beta.solana.com',{method:'POST',headers:{'Content-Type':'application/json'},
   body:JSON.stringify({id:1,jsonrpc:'2.0',method:'getTokenAccountsByOwner',params})},trace,'solana');
  if(j.id===1&&j.jsonrpc==='2.0'&&!j.error)data.holdings=decodeHoldings(j.result,token);
 }catch{/* Keep independent metadata available if holdings could not be checked. */}
 return data;
}

export default async function intel(req,res){
 res.setHeader('Cache-Control','private, no-store');
 res.setHeader('Content-Type','application/json');
 const send=(code,data)=>{res.statusCode=code;res.end(JSON.stringify(data))};
 if(process.env.VERCEL_ENV!=='preview'||req.method!=='GET'||req.headers['x-scout']!=='inspect')return send(403,{});
 const query=new URL(req.url,'https://localhost').searchParams;
 const mint=query.get('mint');
 if(query.size!==1||!isMint(mint))return send(400,{});
 if(!pending.has(mint)&&pending.size>=2)return send(429,{mint});
 try{
  if(!pending.has(mint))pending.set(mint,inspect(mint).finally(()=>pending.delete(mint)));
  const data=await pending.get(mint);
  return send(data?200:404,data||{mint});
 }catch{return send(503,{mint})}
}
