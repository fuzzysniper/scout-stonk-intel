import https from 'node:https';
import {createHash} from 'node:crypto';
import {mint,dexRows} from '../../radar-ops/new-pairs/contract.mjs';
import {need} from './crypto.mjs';
const number=x=>typeof x==='number'&&Number.isFinite(x)&&x>=0;
const sourceOk=(s,t)=>s&&['jupiter','dexscreener'].includes(s.provider)&&Number.isSafeInteger(s.receivedAt)&&s.receivedAt<=t&&t-s.receivedAt<=30000&&/^[a-f0-9]{64}$/.test(s.responseHash)&&s.sourceAt===null;
const count=x=>Number.isSafeInteger(x)&&x>=0;
export function sourceTarget(kind,key){
 if(kind==='profiles'){need(key===null);return new URL('https://api.dexscreener.com/token-profiles/latest/v1');}
 need(mint(key?.mint));
 if(kind==='asset')return new URL('https://datapi.jup.ag/v1/assets/search?query='+key.mint);
 if(kind==='creator'){need(mint(key.wallet));return new URL('https://datapi.jup.ag/v1/txs/'+key.mint+'?traderAddress='+key.wallet);}
 if(kind==='pools')return new URL('https://api.dexscreener.com/token-pairs/v1/solana/'+key.mint);
 if(kind==='quote'){need(mint(key.pool));return new URL('https://api.dexscreener.com/latest/dex/pairs/solana/'+key.pool);}
 throw Error('source_target');
}
// Native GET avoids Next fetch URL instrumentation; no cookies, credentials, raw errors or retries.
export function nativeRead(kind,key){
 const url=sourceTarget(kind,key);
 return new Promise(resolve=>{let done=false,size=0;const chunks=[];let timer;let req;
  const finish=r=>{if(done)return;done=true;clearTimeout(timer);req?.destroy();resolve(r);};
  try{req=https.request(url,{method:'GET',agent:false,rejectUnauthorized:true,minVersion:'TLSv1.2',maxHeaderSize:16384,headers:{Accept:'application/json','Accept-Encoding':'identity'}},res=>{
   if(res.statusCode!==200){res.resume();const h=res.headers['retry-after'];const seconds=/^\d+$/.test(h??'')?Number(h):(Date.parse(h)-Date.now())/1000;return finish({state:res.statusCode===429?'rate_limited':'unavailable',retryAfterSeconds:Number.isFinite(seconds)?Math.max(60,Math.min(86400,Math.ceil(seconds))):60});}
   if(res.headers['content-encoding']&&res.headers['content-encoding']!=='identity')return finish({state:'unavailable'});
   res.on('data',b=>{size+=b.length;if(size>1_200_000){res.destroy();finish({state:'unavailable'});}else chunks.push(b);});
   res.on('error',()=>finish({state:'unavailable'}));res.on('end',()=>{try{const raw=Buffer.concat(chunks);finish({state:'ok',data:JSON.parse(raw.toString('utf8')),source:{provider:kind==='asset'||kind==='creator'?'jupiter':'dexscreener',receivedAt:Date.now(),sourceAt:null,responseHash:createHash('sha256').update(raw).digest('hex')}});}catch{finish({state:'unavailable'});}});
  });timer=setTimeout(()=>finish({state:'unavailable'}),8000);req.on('error',()=>finish({state:'unavailable'}));req.end();}catch{finish({state:'unavailable'});}
 });
}
export function activity(s,source){
 if(!s)return null;
 return {buys:count(s.numBuys)?s.numBuys:null,sells:count(s.numSells)?s.numSells:null,
  buyUsd:number(s.buyVolume)?s.buyVolume:null,sellUsd:number(s.sellVolume)?s.sellVolume:null,
  netBuyingUsd:number(s.buyVolume)&&number(s.sellVolume)?s.buyVolume-s.sellVolume:null,
  organicBuyUsd:number(s.buyOrganicVolume)?s.buyOrganicVolume:null,organicSellUsd:number(s.sellOrganicVolume)?s.sellOrganicVolume:null,source};
}
export function sourceAdapter({read=nativeRead,clock=Date.now}={}){
 return Object.freeze({async check(m,authorize){
  need(mint(m));const warnings=[],sources=[];
  const get=async(k,arg)=>{await authorize();const r=await read(k,arg);if(r.state==='rate_limited')throw Object.assign(Error('provider_rate_limit'),{retryAfterSeconds:r.retryAfterSeconds??60});if(r.state!=='ok'||!sourceOk(r.source,clock())){warnings.push(k+' unavailable');return null;}sources.push(r.source);return r;};
  const a=await get('asset',{mint:m});let asset=null,creatorHistory=null;
  if(a&&Array.isArray(a.data)&&a.data.length<=100){const exact=a.data.filter(x=>x.id===m);if(exact.length===1){asset=exact[0];const t=Date.parse(asset.updatedAt);if(Number.isSafeInteger(t)&&t<=a.source.receivedAt)a.source.sourceAt=t;}}
  if(asset&&mint(asset.dev)){const c=await get('creator',{mint:m,wallet:asset.dev});creatorHistory=c?.data??null;}
  const p=await get('pools',{mint:m});let selected=null;
  if(p&&Array.isArray(p.data)&&p.data.length<=200){const candidates=dexRows(p.data,p.source.receivedAt,p.source.responseHash).filter(x=>x.mint===m);
   const unique=new Set(candidates.map(x=>x.pool));if(unique.size===candidates.length){candidates.sort((a,b)=>(b.liquidityUsd??-1)-(a.liquidityUsd??-1)||a.pool.localeCompare(b.pool));selected=candidates[0]??null;}}
  const created=Date.parse(asset?.createdAt),age=Number.isSafeInteger(created)&&created<=clock()?clock()-created:null;
  return {asset,creatorHistory,evidence:{mint:m,pool:selected?.pool??null,quoteMint:selected?.quoteMint??null,
   name:typeof asset?.name==='string'?asset.name.slice(0,100):null,symbol:typeof asset?.symbol==='string'?asset.symbol.slice(0,24):null,
   ageMs:age,ageBasis:age===null?null:'Jupiter reported creation; token-launch semantics unverified',marketCapUsd:selected?.marketCapUsd??(number(asset?.mcap)?asset.mcap:null),liquidityUsd:selected?.liquidityUsd??null,
   activity:{m1:activity(asset?.stats1m,a?.source),m5:activity(asset?.stats5m,a?.source)},supply:null,walletEvidence:null,sources,warnings}};
 },async quote(identity,authorize){need(mint(identity.mint)&&mint(identity.pool)&&mint(identity.quoteMint));await authorize();const r=await read('quote',identity);if(r.state==='rate_limited')throw Object.assign(Error('provider_rate_limit'),{retryAfterSeconds:r.retryAfterSeconds??60});need(r.state==='ok'&&sourceOk(r.source,clock())&&Array.isArray(r.data?.pairs)&&r.data.pairs.length<=25);
   const rows=dexRows(r.data.pairs,r.source.receivedAt,r.source.responseHash).filter(q=>q.mint===identity.mint&&q.pool===identity.pool&&q.quoteMint===identity.quoteMint);if(!rows.length)return {...identity,state:'unavailable',reason:'pair_not_reported',priceUsd:null,liquidityUsd:null,receivedAt:r.source.receivedAt,sourceAt:null,responseHash:r.source.responseHash};need(rows.length===1);
   const q=rows[0];return {...identity,state:q.priceUsd===null?'unpriced':'observed',reason:q.priceUsd===null?'price_unavailable':null,priceUsd:q.priceUsd,liquidityUsd:q.liquidityUsd,receivedAt:q.receivedAt,sourceAt:null,responseHash:q.source.responseHash};
 }});
}
