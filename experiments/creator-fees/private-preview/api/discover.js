import {VERSION,assess,candidates,extract} from '../lib/radar-v2.mjs';

const jupiter='https://lite-api.jup.ag/tokens/v2/';
const dex='https://api.dexscreener.com/';
const feeds=[
 ['recent',jupiter+'recent?limit=30'],
 ['profiles',dex+'token-profiles/latest/v1'],
 ['newPools','https://api.geckoterminal.com/api/v2/networks/solana/new_pools?page=1']
];
async function read(url,nested=false){
 try{
  const r=await fetch(url,{redirect:'error',cache:'no-store',signal:AbortSignal.timeout(9000)});
  if(!r.ok)return null;
  const body=await r.json(),rows=nested?body?.data:body;
  return Array.isArray(rows)?rows:null;
 }catch{return null}
}

// Independent discovery, followed by up to four batches per data provider.
export async function discover(){
 const sources=await Promise.all(feeds.map(async ([source,url])=>{
  const rows=await read(url,source==='newPools');
  return {source,rows,count:extract(source,rows??[]).length,failed:rows===null,at:Date.now()};
 }));
 if(sources.every(s=>s.failed))throw Error('Discovery unavailable');
 const discovered=candidates(sources),keys=[...discovered.keys()],jobs=[];
 for(let i=0;i<keys.length;i+=25){
  const batch=keys.slice(i,i+25);
  jobs.push(Promise.all([read(jupiter+'search?query='+batch.join(',')),read(dex+'tokens/v1/solana/'+batch.join(','))])
   .then(([tokens,pairs])=>({batch,tokens,pairs,at:Date.now()})));
 }
 const batches=await Promise.all(jobs);
 if(batches.length&&batches.every(b=>!b.tokens||!b.pairs))throw Error('Enrichment unavailable');
 const tokens=[],pairs=[];
 for(const batch of batches){
  for(const t of batch.tokens??[])if(batch.batch.includes(t?.id))tokens.push(t);
  for(const p of batch.pairs??[])if(batch.batch.includes(p?.baseToken?.address))pairs.push(p);
 }
 const asOf=Date.now();
 return {version:VERSION,asOf,feeds:sources.map(({source,count,failed,at})=>({source,count,failed,at})),
  failedBatches:batches.filter(b=>!b.tokens||!b.pairs).length,
  ...assess(discovered,tokens,pairs,asOf,null)};
}

export default async function handler(req,res){
 res.setHeader('Cache-Control','private, no-store');
 res.setHeader('Content-Type','application/json');
 const send=(code,body)=>{res.statusCode=code;res.end(JSON.stringify(body))};
 if(process.env.VERCEL_ENV!=='preview'||req.method!=='GET'||req.headers['x-scout']!=='inspect')return send(403,{});
 if(new URL(req.url,'https://localhost').searchParams.size)return send(400,{});
 try{return send(200,await discover())}
 catch{return send(503,{error:'Discovery unavailable. Retry shortly.'})}
}
