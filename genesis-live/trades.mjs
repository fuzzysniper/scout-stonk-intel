import { createHash } from 'node:crypto';

// One bounded, newest-first public index page. An indexed trader is an address,
// not proof of beneficial ownership, a successful on-chain receipt or retention.
// #326 receipt(tx,mint,pool) separately requires a finalized parsed tx and the
// verified pool owner. Never feed it the index's traderAddress as a recipient.
const periods = [15, 30, 60, 180, 300];
const maxBytes = 128 * 1024;
const alphabet = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
function address(s, bytes=32) {
  if (typeof s !== 'string' || s.length < bytes || s.length > Math.ceil(bytes*1.37)) return false;
  let value = 0n;
  for (const c of s) {
    const v = alphabet.indexOf(c);
    if (v < 0) return false;
    value = value * 58n + BigInt(v);
  }
  return s.match(/^1*/)[0].length + (value===0n ? 0 : Math.ceil(value.toString(16).length/2)) === bytes;
}
const pair = (mint,pool) => address(mint) && address(pool) && mint !== pool;
const positive = n => Number.isFinite(n) && n > 0 && n <= Number.MAX_SAFE_INTEGER;
function blank(mint,pool,reason,state='unavailable') {
  return {version:'genesis-flow/1', provider:'jupiter', mint, pool, state, reason, sourceAt:null,
    receivedAt:null, responseHash:null, indexedOnly:true,
    windows:Object.fromEntries(periods.map(s=>[s+'s',null]))};
}
function aggregate(rows,startAt,endAt) {
  if (!rows.length || new Set(rows.map(r=>r.txHash)).size !== rows.length) return null;
  const buyers = new Map(), sellers = new Set(), net = new Map();
  let buys=0,buyNative=0,sellNative=0,buyUsd=0,sellUsd=0,usd=true,native=true;
  for (const r of rows) {
    const who = r.traderAddress;
    const buy = r.type==='buy';
    if (buy) {buys++; buyers.set(who,(buyers.get(who)??0)+1);}
    else sellers.add(who);
    if (!positive(r.nativeVolume)) native=false;
    else {
      if (buy) buyNative+=r.nativeVolume;
      else sellNative+=r.nativeVolume;
      net.set(who,(net.get(who)??0)+(buy?1:-1)*r.nativeVolume);
    }
    if (!positive(r.usdVolume) || r.isValidPrice!==true) usd=false;
    else if (buy) buyUsd+=r.usdVolume;
    else sellUsd+=r.usdVolume;
  }
  const largest = Math.max(0,...net.values());
  return {startAt,endAt,buys,sells:rows.length-buys,uniqueBuyers:buyers.size,uniqueSellers:sellers.size,
    repeatBuyers:[...buyers.values()].filter(n=>n>=2).length,
    buyNative:native?buyNative:null,sellNative:native?sellNative:null,
    netNative:native?buyNative-sellNative:null,
    netExLargestNative:native&&largest>0?buyNative-sellNative-largest:null,
    buyUsd:usd?buyUsd:null,sellUsd:usd?sellUsd:null,
    netUsd:usd?buyUsd-sellUsd:null,mevTagged:rows.filter(r=>r.isMev===true).length};
}

// Pure parser for independent, byte-for-byte replays. End is the whole second
// CONTAINING the latest matching action and is exclusive. The page must contain
// an older matching action strictly before start, even when "next" is absent.
// This brackets a span of the index only. Missing/delayed chain events cannot
// be ruled out. No prorating or extrapolation from a truncated first page.
export function parseFlow(mint,pool,bytes,receivedAt) {
  if (!pair(mint,pool)) return blank(null,null,'invalid_pair');
  const out = blank(mint,pool,'invalid_page');
  if (!(bytes instanceof Uint8Array) || bytes.length>maxBytes || !Number.isSafeInteger(receivedAt) || receivedAt<=0) return out;
  out.receivedAt=receivedAt;
  out.responseHash=createHash('sha256').update(bytes).digest('hex');
  let rows;
  try {rows=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes)).txs;} catch {return out;}
  if (!Array.isArray(rows) || rows.length>30) return out;
  const selected=[];
  let lastTime=receivedAt, lastId=null;
  for (const r of rows) {
    if (r?.asset!==mint || !address(r.poolId) || typeof r.timestamp!=='string' ||
      !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{3})?Z$/.test(r.timestamp) ||
      typeof r.actionId!=='string' || !/^[1-9][0-9]{0,24}$/.test(r.actionId)) return out;
    const time=Date.parse(r.timestamp), id=BigInt(r.actionId);
    if (!Number.isSafeInteger(time) || time<=0 || time>lastTime || (lastId!==null && id>=lastId) ||
      new Date(time).toISOString()!==r.timestamp.replace(/(?<!\.\d{3})Z$/,'.000Z')) return out;
    lastTime=time; lastId=id;
    if (r.poolId!==pool) continue;
    if (!address(r.traderAddress) || !address(r.txHash,64) || !['buy','sell'].includes(r.type)) return out;
    selected.push({...r,time});
  }
  if (!selected.length) return {...out,reason:'no_exact_pool'};
  out.sourceAt=selected[0].time;
  const endAt=Math.floor(out.sourceAt/1000)*1000;
  if (receivedAt-endAt>15000) return {...out,reason:'stale_index'};
  for (const seconds of periods) {
    const startAt=endAt-seconds*1000;
    if (selected.at(-1).time>=startAt) continue;
    out.windows[seconds+'s']=aggregate(selected.filter(t=>t.time>=startAt && t.time<endAt),startAt,endAt);
  }
  return Object.values(out.windows).some(Boolean) ? {...out,state:'observed',reason:null}
    : {...out,reason:'insufficient_index_coverage'};
}

export async function getFlow(mint,pool,{signal,fetcher=globalThis.fetch,verifiedPool}={}) {
  if (!pair(mint,pool)) return blank(null,null,'invalid_pair');
  const timeout=AbortSignal.timeout(5500);
  const abort=signal ? AbortSignal.any([timeout,signal]) : timeout;
  let reader;
  try {
    abort.throwIfAborted();
    const response=await fetcher('https://datapi.jup.ag/v1/txs/'+mint+'?limit=30',{
      method:'GET',credentials:'omit',redirect:'error',cache:'no-store',signal:abort,
      headers:{Accept:'application/json'}});
    if(response.status!==200 || Number(response.headers.get('content-length'))>maxBytes){
      await response.body?.cancel().catch(()=>{});
      return response.status===429 ? blank(mint,pool,'throttled','rate_limited') : blank(mint,pool,'unavailable');
    }
    reader=response.body.getReader();
    const chunks=[];let length=0;
    while(true){
      const {done,value}=await reader.read();
      if(done) break;
      if((length+=value.length)>maxBytes){await reader.cancel();return blank(mint,pool,'response_too_large');}
      chunks.push(value);
    }
    abort.throwIfAborted();
    const at=Date.now();
    if(verifiedPool)pool=await verifiedPool;
    return parseFlow(mint,pool,Buffer.concat(chunks),at);
  } catch {
    return blank(mint,pool,abort.aborted?'aborted':'unavailable');
  } finally {reader?.releaseLock();}
}
