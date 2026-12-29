import {createHash} from 'node:crypto';
import {strictJson} from '../../../consumer-mvp/evidence/strict-json.ts';
import {population,evaluate,rank,VERSION as V1} from '../../private-preview/api/radar.js';
import {candidates,evaluateDiscovery,rankDiscovery,assess,VERSION as V2} from '../../private-preview/lib/radar-v2.mjs';
import {isMint} from '../../private-preview/lib/contract.mjs';
import {hash,need,LIMITS,row,quote} from './contract.mjs';
const J='https://lite-api.jup.ag/tokens/v2/',D='https://api.dexscreener.com/',G='https://api.geckoterminal.com/api/v2/networks/solana/new_pools?page=1';
export function target(operation,keys=[]){
 need(Array.isArray(keys)&&keys.length<=25&&keys.every(isMint)&&new Set(keys).size===keys.length);
 const fixed={trending:['jupiter',J+'toptrending/5m?limit=100'],traded:['jupiter',J+'toptraded/1h?limit=100'],recent:['jupiter',J+'recent?limit=30'],profiles:['dexscreener',D+'token-profiles/latest/v1'],newPools:['gecko',G]};
 if(fixed[operation]){need(keys.length===0);return fixed[operation]}
 need(keys.length>0);if(operation==='tokens')return ['dexscreener',D+'tokens/v1/solana/'+keys.join(',')];
 if(operation==='search')return ['jupiter',J+'search?query='+keys.join(',')];
 need(operation==='pairs');return ['dexscreener',D+'latest/dex/pairs/solana/'+keys.join(',')];
}
export function transport({store,lease,fetchImpl=fetch,now=Date.now,signal}){
 let sequence=0;const receipts=[];
 return {receipts,async read(operation,keys=[]){
  const [provider,url]=target(operation,keys);need(!signal.aborted,'RUN_TIMEOUT');
  const id=hash([lease.slot,lease.fence,operation,keys,sequence++]);
  const reserved=await store.step('reserve',{...lease,id,provider});
  if(reserved.status!=='reserved')return {state:'failed',reason:reserved.status,rows:null,at:now()};
  // A debit with an uncertain acknowledgement never reaches fetch. No memory fallback.
  need(!signal.aborted&&now()<lease.leaseUntil,'RUN_TIMEOUT');
  const started=now(),controller=new AbortController(),abort=()=>controller.abort();signal.addEventListener('abort',abort,{once:true});
  let timer,reader,result;const receipt={provider,operation,keys:[...keys],state:'failed',reason:'unavailable',requestedAt:started,receivedAt:null,sourceAt:null,sha256:null,bytes:0,status:null,retryAfterMs:null};
  try{
   const timeout=new Promise((_,reject)=>{timer=setTimeout(()=>{controller.abort();reject(Error('timeout'))},LIMITS.timeoutMs);controller.signal.addEventListener('abort',()=>reject(Error('timeout')),{once:true});});
   result=await Promise.race([(async()=>{
    const r=await fetchImpl(url,{method:'GET',redirect:'error',cache:'no-store',credentials:'omit',signal:controller.signal});receipt.status=r.status;reader=r.body?.getReader();
    if(!r.ok){receipt.reason=r.status===429?'rate_limited':[401,403].includes(r.status)?'denied':'upstream';
     const h=r.headers.get('retry-after');receipt.retryAfterMs=h&&/^\d{1,6}$/.test(h)?Number(h)*1000:h&&Number.isFinite(Date.parse(h))?Math.max(0,Date.parse(h)-now()):null;throw Error('status');}
    need(/^application\/json(?:;|$)/i.test(r.headers.get('content-type')??'')&&reader,'MALFORMED');
    const chunks=[];let bytes=0;while(true){const part=await reader.read();if(part.done)break;bytes+=part.value.length;need(bytes<=LIMITS.maxBody,'TOO_LARGE');chunks.push(part.value)}
    const body=Buffer.concat(chunks);receipt.bytes=bytes;receipt.sha256=createHash('sha256').update(body).digest('hex');
    const data=strictJson(new TextDecoder('utf-8',{fatal:true}).decode(body));const rows=operation==='newPools'?data?.data:operation==='pairs'?data?.pairs:data;
    need(Array.isArray(rows)&&rows.length<=5000,'MALFORMED');receipt.state='received';receipt.reason=null;return rows;
   })(),timeout]);
  }catch(e){if(receipt.reason==='unavailable')receipt.reason=controller.signal.aborted?'timeout':['TOO_LARGE','MALFORMED'].includes(e.message)?'malformed':'unavailable';}
  finally{clearTimeout(timer);signal.removeEventListener('abort',abort);controller.abort();void reader?.cancel().catch(()=>{});receipt.receivedAt=now();}
  const saved=await store.step('receipt',{...lease,id,receipt});need(saved.status==='recorded','RECEIPT_UNCERTAIN');receipts.push(receipt);
  return {state:receipt.state,reason:receipt.reason,rows:receipt.state==='received'?result:null,at:receipt.receivedAt,evidence:{provider,sha256:receipt.sha256,requestedAt:started,receivedAt:receipt.receivedAt,sourceAt:null}};
 }};
}
export async function parallel(items,fn){const result=Array(items.length);let i=0,error;await Promise.all(Array.from({length:Math.min(4,items.length)},async()=>{while(!error&&i<items.length){const n=i++;try{result[n]=await fn(items[n],n)}catch(e){error=e}}}));if(error)throw error;return result}
const chunks=items=>Array.from({length:Math.ceil(items.length/25)},(_,i)=>items.slice(i*25,i*25+25));
export async function collectV1(io,now=Date.now){
 const feeds=await parallel(['trending','traded'],op=>io.read(op));const at=now();const p=population(feeds.map(f=>(f.rows??[]).slice(0,100)),at);
 const batches=await parallel(chunks(p.qualified),async ts=>{const r=await io.read('tokens',ts.map(t=>t.id));return {r,ts}});
 const raw=batches.flatMap(({r,ts})=>r.rows?ts.map(t=>evaluate(t,r.rows,r.at)).filter(Boolean):[]),asOf=now();
 return normalize(V1,raw,rank(raw),asOf,{universe:p.universe,stale:p.stale,screened:p.qualified.length,checked:raw.length,failedFeeds:feeds.filter(f=>f.state!=='received').length,failedBatches:batches.filter(b=>b.r.state!=='received').length,complete:feeds.every(f=>f.state==='received')&&batches.every(b=>b.r.state==='received')});
}
export async function collectV2(io,now=Date.now){
 const feeds=await parallel(['recent','profiles','newPools'],async source=>({source,...await io.read(source)}));const universe=candidates(feeds);
 const batches=await parallel(chunks([...universe.keys()]),async keys=>({keys,t:await io.read('search',keys),p:await io.read('tokens',keys)}));
 const at=now(),raw=[],latest=new Map();
 const fresh=t=>Number.isFinite(Date.parse(t?.updatedAt))&&at-Date.parse(t.updatedAt)>=-15000&&at-Date.parse(t.updatedAt)<=180000;
 // Preserve A's exact duplicate-selection rule; do not choose the first stale record.
 const records=batches.flatMap(b=>(b.t.rows??[]).filter(t=>b.keys.includes(t?.id)));
 const pairs=batches.flatMap(b=>(b.p.rows??[]).filter(p=>b.keys.includes(p?.baseToken?.address)));
 for(const t of records){const previous=latest.get(t.id);if(!previous||!fresh(previous)||fresh(t)&&Date.parse(t.updatedAt)>Date.parse(previous.updatedAt))latest.set(t.id,t)}
 for(const [id,sources] of universe){const t=latest.get(id);if(t){const x=evaluateDiscovery(t,pairs,at,sources,null);if(x)raw.push(x)}}
 const original=assess(universe,records,pairs,at,null),ranked=rankDiscovery(raw);
 need(hash(ranked)===hash(Object.fromEntries(Object.keys(ranked).map(k=>[k,original[k]]))),'DETECTOR_COMPATIBILITY_HOLD');
 return normalize(V2,raw,ranked,at,{universe:universe.size,checked:raw.length,missing:original.missing,stale:original.stale,excluded:original.excluded,failedFeeds:feeds.filter(f=>f.state!=='received').length,failedBatches:batches.filter(b=>b.t.state!=='received'||b.p.state!=='received').length,complete:feeds.every(f=>f.state==='received')&&batches.every(b=>b.t.state==='received'&&b.p.state==='received')});
}
export function normalize(version,raw,ranking,at,coverage){
 need(raw.length<=280&&new Set(raw.map(x=>x.mint)).size===raw.length);
 const rows=raw.map(x=>row(x,at));const id=hash([version,at,rows]);const lookup=new Map(rows.map(x=>[x.mint,x]));
 const matched=new Set(ranking.matches.map(x=>x.mint)),near=new Set(ranking.near.map(x=>x.mint));
 const entries=[];const make=(x,role,parent=null)=>({id:hash([id,role,x.mint]),role,mint:x.mint,pair:x.pair,at:x.observedAt,parent,row:x});
 // Controls matched without future filtering; later signal/death never removes one.
 const pool=rows.filter(x=>x.misses.length>0&&x.mode!=='Extended');
 for(const original of ranking.matches){const x=lookup.get(original.mint);need(x);const signal=make(x,'signal');entries.push(signal);
  pool.sort((a,b)=>Math.hypot(Math.log(x.marketCap/a.marketCap),Math.log(x.liquidity/a.liquidity))-Math.hypot(Math.log(x.marketCap/b.marketCap),Math.log(x.liquidity/b.liquidity))||a.mint.localeCompare(b.mint));
  const control=pool.shift();if(control)entries.push(make(control,'control',signal.id));}
 for(const x of rows)if(!matched.has(x.mint)&&(x.misses.length>0||x.mode==='Extended'))entries.push(make(x,near.has(x.mint)?'near':'eligible'));
 return {id,version,at,rows,entries,coverage:{...coverage,passed:ranking.passed,selectedSignals:ranking.matches.length,passedNotSelected:ranking.passed-ranking.matches.length,sourceUniverse:'bounded feeds, not all Solana',sourceClock:'Jupiter row clocks; DEX retrieval only',controls:'same-scan log cap/liquidity, not causal matching'}};
}
export async function collectQuotes(io,pairs,now=Date.now){
 const batches=await parallel(chunks(pairs.slice(0,200)),async keys=>({keys,result:await io.read('pairs',keys)}));const out=[],seen=new Map();let absent=0,failed=0,malformed=0;
 for(const {keys,result:r} of batches){if(r.state!=='received'){failed+=keys.length;continue}
  const found=new Set();for(const p of r.rows){if(p?.chainId!=='solana'||!keys.includes(p.pairAddress))continue;try{
   const q=quote({mint:p.baseToken?.address,pair:p.pairAddress,observedAt:r.at,priceUsd:Number(p.priceUsd),liquidity:p.liquidity?.usd,evidence:r.evidence??null},now());
   need(!seen.has(q.pair)||hash(seen.get(q.pair))===hash(q),'CONFLICT');seen.set(q.pair,q);found.add(q.pair);
  }catch{malformed++;seen.set(p.pairAddress,null)}}absent+=keys.filter(k=>!found.has(k)).length;}
 for(const q of seen.values())if(q)out.push(q);return {quotes:out,coverage:{requested:pairs.length,capacitySkipped:Math.max(0,pairs.length-200),providerAbsent:absent,failed,malformed,disappearedConfirmed:0,interpretation:'absence from a response does not prove token death or zero activity'}};
}
