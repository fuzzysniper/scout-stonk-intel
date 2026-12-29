import {PublicKey} from '@solana/web3.js';
import {isMint} from '../contract.mjs';
const SPL='TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA';
const T22='TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb';
const count=n=>Number.isSafeInteger(n)&&n>=0?n:null;
const usd=n=>Number.isFinite(n)&&n>=0?n:null;
const pct=n=>usd(n)!==null&&n<=100?n:null;

function summarize(w){
 const traders=count(w?.numTraders),buyers=count(w?.numNetBuyers),organic=count(w?.numOrganicBuyers);
 return {
  traders,netBuyers:traders!==null&&buyers>traders?null:buyers,
  organicBuyers:traders!==null&&organic>traders?null:organic,
  holderChangePct:Number.isFinite(w?.holderChange)&&w.holderChange>=-100?w.holderChange:null,
  buys:count(w?.numBuys),sells:count(w?.numSells),
  buyUSD:usd(w?.buyVolume),sellUSD:usd(w?.sellVolume),
  organicBuyUSD:usd(w?.buyOrganicVolume),organicSellUSD:usd(w?.sellOrganicVolume)
 };
}

// Treat Jupiter's dev classification as metadata. It can identify a program address.
export function selectIntel(rows,mint,now=Date.now()){
 if(!isMint(mint)||!Array.isArray(rows))return null;
 const matches=rows.filter(t=>t?.id===mint);
 if(matches.length!==1)return null;
 const [t]=matches,a=t.audit,dev=isMint(t.dev)&&t.dev!==mint&&t.dev!=='11111111111111111111111111111111'?t.dev:null;
 const updated=typeof t.updatedAt==='string'?Date.parse(t.updatedAt):NaN;
 const updatedAt=updated>0&&updated<=now+15000?new Date(updated).toISOString():null;
 return {mint,source:'Jupiter',fetched:now,updatedAt,
  stale:!updatedAt||now-updated>180000,
  dev,devMints:dev?count(a?.devMints):null,devMigrations:dev?count(a?.devMigrations):null,
  devBalancePct:dev?pct(a?.devBalancePercentage):null,topHoldersPct:pct(a?.topHoldersPercentage),
  organicScore:pct(t.organicScore),organicLabel:['low','medium','high'].includes(t.organicScoreLabel)?t.organicScoreLabel:null,
  holders:count(t.holderCount),
  windows:{m5:summarize(t.stats5m),h1:summarize(t.stats1h),h24:summarize(t.stats24h)},holdings:null};
}

export const supported=t=>[SPL,T22].includes(t?.tokenProgram)&&count(t.decimals)!==null&&t.decimals<=18;

// Public SPL base amounts only, not spendable amounts or beneficial ownership.
export function decodeHoldings(result,t){
 const owner=t?.dev,slot=result?.context?.slot,accounts=result?.value;
 if(!supported(t)||!isMint(owner)||!isMint(t.id)||!count(slot)||!Array.isArray(accounts)||accounts.length>64)return null;
 const seen=new Set(),mintBytes=new PublicKey(t.id).toBuffer(),ownerBytes=new PublicKey(owner).toBuffer();
 let total=0n;
 for(const row of accounts){
  const a=row?.account;
  if(!isMint(row?.pubkey)||seen.has(row.pubkey)||a?.owner!==t.tokenProgram||a.executable!==false||
     a.data?.[1]!=='base64'||typeof a.data[0]!=='string')return null;
  seen.add(row.pubkey);
  const b=Buffer.from(a.data[0],'base64');
  if(b.toString('base64')!==a.data[0]||b.length!==a.space||b.length<165||
    (b.length!==165&&(a.owner!==T22||b[165]!==2))||
    !b.subarray(0,32).equals(mintBytes)||!b.subarray(32,64).equals(ownerBytes)||
    ![1,2].includes(b[108]))return null;
  total+=b.readBigUInt64LE(64);
 }
 if(total>=2n**64n)return null;
 return {owner,slot,accounts:seen.size,raw:String(total),decimals:t.decimals};
}
