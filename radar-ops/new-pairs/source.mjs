import {createHash} from 'node:crypto';
import {check,mint,dexRows} from './contract.mjs';
export const LIMITS=Object.freeze({timeoutMs:8000,maxBytes:1_200_000,maxMintBatch:30,maxPairBatch:25,minIntervalMs:2000,maxRequestsPerDay:120});
export function endpoint(kind,ids=[]){
  check(['profiles','tokens','pairs'].includes(kind),'fixed endpoint');
  check(Array.isArray(ids)&&new Set(ids).size===ids.length&&ids.every(mint),'exact source identities');
  if(kind==='profiles'){check(!ids.length,'profiles parameters');return 'https://api.dexscreener.com/token-profiles/latest/v1';}
  check(ids.length>0&&ids.length<=(kind==='tokens'?30:25),'batch bound');
  return 'https://api.dexscreener.com/'+(kind==='tokens'?'tokens/v1/solana/':'latest/dex/pairs/solana/')+ids.join(',');
}
export async function read(kind,ids,{fetcher=fetch,clock=Date.now}={}){
  const url=endpoint(kind,ids);const abort=new AbortController();const timer=setTimeout(()=>abort.abort(),LIMITS.timeoutMs);
  try{
    const r=await fetcher(url,{method:'GET',redirect:'error',cache:'no-store',signal:abort.signal});
    if(r.status===429){const h=r.headers.get('retry-after');let ms=/^\d+$/.test(h??'')?Number(h)*1000:Date.parse(h)-clock();return {state:'rate-limited',retryAfterMs:Number.isFinite(ms)?Math.max(60_000,Math.min(86_400_000,ms)):60_000};}
    if(!r.ok)return {state:'unavailable',reason:'http'};
    const reader=r.body?.getReader();check(reader,'body');let size=0;const chunks=[];
    try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;check(size<=LIMITS.maxBytes,'body bound');chunks.push(value);}}catch(e){await reader.cancel().catch(()=>{});throw e;}
    const bytes=Buffer.concat(chunks),hash=createHash('sha256').update(bytes).digest('hex'),data=JSON.parse(bytes.toString('utf8')),at=clock();
    if(kind==='profiles'){
      check(Array.isArray(data)&&data.length<=200,'profiles contract');
      const ids=[...new Set(data.filter(x=>x?.chainId==='solana'&&mint(x.tokenAddress)).map(x=>x.tokenAddress))].slice(0,30);
      return {state:'ok',rows:[],ids,at,responseHash:hash,coverage:'partial; latest profiles, not launch census'};
    }
    const pairs=kind==='tokens'?data:data.pairs;const rows=dexRows(pairs,at,hash);
    check(rows.every(r=>ids.includes(kind==='tokens'?r.mint:r.pool)),'unsolicited identity');
    return {state:'ok',rows,at,responseHash:hash,rejected:pairs.length-rows.length};
  }catch{return {state:'unavailable',reason:'transport-or-contract'};}finally{clearTimeout(timer);}
}
