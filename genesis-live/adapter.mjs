import {createHash} from 'node:crypto';
import {pumpKeys, verifyPump, WSOL} from './protocol.mjs';
import {getFlow} from './trades.mjs';
import {compare} from './schedule.mjs';

const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const money = x => typeof x==='number' && Number.isFinite(x) && x>=0 ? x : null;
const count = x => Number.isSafeInteger(x)&&x>=0 ? x : null;
const label = x => typeof x==='string' ? x.slice(0,80) : null;
export function validMint(mint){
  try { return pumpKeys(mint).addresses[0]===mint; } catch {return false;}
}
export function mark(s){
  if(s.quote!==WSOL||!s.reserves||s.tokenDecimals!==6||s.quoteDecimals!==9)return null;
  const r=s.reserves;
  const pair=s.stage==='PRE_BOND'?[r.virtualQuote,r.virtualBase]:
    s.stage==='POST_BOND'?[r.effectiveQuote,r.vaultBase]:[];
  if(pair.length!==2||pair.some(v=>!Number.isFinite(Number(v))||Number(v)<=0))return null;
  // Marginal reserve ratio only. No size, transfer fees, liquidity guarantee or executable sale.
  return Number(pair[0])/Number(pair[1])/1000;
}
async function dex(mint,signal){
  try {
    const r=await fetch('https://api.dexscreener.com/token-pairs/v1/solana/'+mint,
      {signal,cache:'no-store',redirect:'error',credentials:'omit'});
    if(!r.ok || Number(r.headers.get('content-length'))>262144) {
      await r.body?.cancel();
      return {error:r.status===429?'throttled':'unavailable'};
    }
    const chunks=[];let size=0;
    for await(const chunk of r.body){
      size+=chunk.length;
      if(size>262144)return {error:'too_large'};
      chunks.push(chunk);
    }
    const body=Buffer.concat(chunks);
    return {rows:JSON.parse(body.toString()),receivedAt:Date.now(),responseHash:hash(body)};
  } catch {return {error:'unavailable'};}
}
export function selectPair(rows,mint,pool){
  if(!pool || !Array.isArray(rows))return {};
  const pairs=rows.filter(p=>p?.chainId==='solana' && p.baseToken?.address===mint &&
    p.quoteToken?.address===WSOL && p.pairAddress===pool);
  if(pairs.length!==1)return {};
  const p=pairs[0];
  return {name:label(p.baseToken.name),symbol:label(p.baseToken.symbol),
    marketCap:money(p.marketCap),priceUsd:money(Number(p.priceUsd)||null),
    liquidity:money(p.liquidity?.usd),volume5m:money(p.volume?.m5),
    buys:count(p.txns?.m5?.buys),sells:count(p.txns?.m5?.sells)};
}
export async function observe(mint,{signal,details=true,timeoutMs=7000}={}){
  if(!validMint(mint))throw Error('invalid_mint');
  const timeout=AbortSignal.timeout(timeoutMs);
  const stop=signal?AbortSignal.any([signal,timeout]):timeout;
  const rpc=verifyPump(mint,{signal:stop,timeoutMs});
  const verifiedPool=rpc.then(x=>x.stage==='PRE_BOND'?x.curve:x.pool);
  // Index reads can run in parallel. The parser waits for the exact independently verified market.
  const [s,d,f]=await Promise.all([rpc,
    details?dex(mint,AbortSignal.any([stop,AbortSignal.timeout(4500)])):null,
    details?getFlow(mint,pumpKeys(mint).addresses[1],{signal:stop,verifiedPool}):null]);
  const pool=await verifiedPool;
  const flow=pool && f?.pool===pool ? f : null;
  const market=selectPair(d?.rows,mint,pool);
  const sources=[];
  if(s.proof?.responseSha256)sources.push({id:'solana-finalized',receivedAt:Date.parse(s.observedAt),responseHash:s.proof.responseSha256});
  if(d?.responseHash && market.name)sources.push({id:'dexscreener',receivedAt:d.receivedAt,responseHash:d.responseHash});
  if(flow?.responseHash)sources.push({id:'jupiter',receivedAt:flow.receivedAt,responseHash:flow.responseHash});
  return {version:'genesis/1',mint,stage:s.stage,pool,quoteMint:s.quote,snapshot:s,
    receivedAt:Date.now(),sourceAt:null,priceVerified:false,quotes:[],graduation:null,
    market,flow,sources,marketError:d?.error??null,priceSol:mark(s)};
}
export function point(e,horizon){
  const s=e.snapshot;
  return {mint:e.mint,horizon,receivedAt:Date.parse(s.observedAt),stage:s.stage,
    status:e.priceSol>0?'observed':'unavailable',pool:e.pool,quote:e.quoteMint,slot:s.slot,
    priceSol:e.priceSol,progressBps:s.progressBps,changePct:null,...e.market,
    responseHash:s.proof?.responseSha256??null,flow15s:e.flow?.windows?.['15s']??null,
    flowAt:e.flow?.sourceAt??null,flowReason:e.flow?.reason??(e.flow&&!e.flow.windows['15s']?'insufficient coverage':null),
    reason:s.reason||(!e.priceSol?'Reserve mark unavailable':s.mayhem?'Mayhem mode. Progress withheld.':
    'Finalized Solana reserves. Market stats from DEX Screener when available.')};
}
export async function checkpoint(initial,horizon,due,deadline){
  const now=Date.now();
  if(now>deadline)return compare(initial,{horizon,receivedAt:now},due,deadline);
  const e=await observe(initial.mint,{details:false,timeoutMs:Math.min(7000,Math.max(1,deadline-now))});
  return compare(initial,point(e,horizon),due,deadline);
}
