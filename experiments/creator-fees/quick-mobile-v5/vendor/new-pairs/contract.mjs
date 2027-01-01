import {createHash} from 'node:crypto';

export const VERSION='new-pairs/1';
export const HORIZONS={'1m':60_000,'5m':300_000,'15m':900_000,'1h':3_600_000,'6h':21_600_000,'24h':86_400_000};
export const STATES=['IGNORE','WATCH','QUICK FLIP CANDIDATE','CONVICTION CANDIDATE','INSUFFICIENT EVIDENCE'];
export const POLICY=Object.freeze({version:VERSION,ageMs:[0,3_600_000],capUsd:[5000,500000],
  graceMs:60_000,maxReceiptLagMs:30_000,maxSourceLagMs:180_000,maxRows:200,
  rule:'experimental; not calibrated or a recommendation; no prior-return exclusion',
  quick:{liquidityUsd:15000,volume5mUsd:500,buys5m:10,buyShare:0.6},
  conviction:'withheld in v1: sustained retention, independent buyers and execution evidence not established'});
export const canonical=x=>JSON.stringify(x,(_k,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v);
export const digest=x=>createHash('sha256').update(canonical(x)).digest('hex');
export const RULE_HASH=digest(POLICY);
export const instant=x=>Number.isSafeInteger(x)&&x>0;
export const positive=x=>typeof x==='number'&&Number.isFinite(x)&&x>0;
export const nonnegative=x=>typeof x==='number'&&Number.isFinite(x)&&x>=0;
export const check=(ok,msg)=>{if(!ok)throw Error(msg);};
export function mint(x){
  if(typeof x!=='string'||x.length<32||x.length>44||!/^[1-9A-HJ-NP-Za-km-z]+$/.test(x))return false;
  let n=0n;const alphabet='123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
  for(const c of x)n=n*58n+BigInt(alphabet.indexOf(c));
  let bytes=0;while(n){bytes++;n>>=8n;}
  return bytes+(x.match(/^1*/)?.[0].length??0)===32;
}
export function validate(row,receivedAt,mode){
  check(row&&mint(row.mint)&&mint(row.pool)&&mint(row.quoteMint),'exact identity required');
  const keys=['mint','pool','quoteMint','stage','origin','receivedAt','source','launchAt','launchBasis','poolCreatedAt','marketCapUsd','liquidityUsd','priceUsd','volume5mUsd','buys5m','sells5m','warnings'];
  check(Object.keys(row).every(k=>keys.includes(k))&&keys.every(k=>Object.hasOwn(row,k)),'unexpected or absent receipt fields');
  check(row.mint!==row.quoteMint,'self quote');
  check(['pre-graduation','migrated','unknown'].includes(row.stage),'stage');
  check(instant(receivedAt)&&instant(row.receivedAt)&&row.receivedAt<=receivedAt,'receipt clock');
  check(['public-research','synthetic'].includes(mode)&&row.origin===mode,'phone/private input prohibited');
  check(row.source&&['dexscreener','verified-public-adapter','synthetic'].includes(row.source.provider),'source');
  check(Object.keys(row.source).every(k=>['provider','sourceAt','responseHash'].includes(k)),'source fields');
  check((mode==='synthetic')===(row.source.provider==='synthetic'),'synthetic/source isolation');
  check(/^[a-f0-9]{64}$/.test(row.source.responseHash),'source hash');
  check(row.source.sourceAt===null||instant(row.source.sourceAt)&&row.source.sourceAt<=row.receivedAt,'source clock');
  for(const k of ['launchAt','poolCreatedAt'])check(row[k]===null||instant(row[k])&&row[k]<=row.receivedAt,'creation clock');
  check(row.launchAt===null||['mint-launch','source-reported-token-launch'].includes(row.launchBasis),'launch evidence');
  for(const k of ['marketCapUsd','liquidityUsd','priceUsd','volume5mUsd'])check(row[k]===null||nonnegative(row[k]),'numeric field');
  for(const k of ['buys5m','sells5m'])check(row[k]===null||Number.isSafeInteger(row[k])&&row[k]>=0,'count');
  check(Array.isArray(row.warnings)&&row.warnings.every(x=>typeof x==='string'&&x.length<=100)&&row.warnings.length<=20,'warnings');
  return row;
}
export function classify(row,at){
  const missing=[];
  const age=row.launchAt===null?null:at-row.launchAt;
  const available=Object.fromEntries(['launchAt','marketCapUsd','liquidityUsd','priceUsd','volume5mUsd','buys5m','sells5m'].map(k=>[k,row[k]!==null]));
  if(age===null)missing.push('Token launch time unverified; pool age is not token age');
  else if(age<0)missing.push('Future launch clock');
  if(row.marketCapUsd===null)missing.push('Market cap unavailable; FDV is not substituted');
  if(!positive(row.priceUsd))missing.push('Positive price evidence unavailable');
  if(at-row.receivedAt>POLICY.maxReceiptLagMs)missing.push('Receipt too old at decision');
  if(row.source.sourceAt===null)missing.push('Source measurement clock unavailable');
  else if(row.source.sourceAt>at||at-row.source.sourceAt>POLICY.maxSourceLagMs)missing.push('Future or stale source measurement');
  const eligible=age!==null&&age>=0&&age<=POLICY.ageMs[1]&&row.marketCapUsd!==null&&row.marketCapUsd>=5000&&row.marketCapUsd<=500000;
  const outside=age!==null&&age>POLICY.ageMs[1]||row.marketCapUsd!==null&&(row.marketCapUsd<5000||row.marketCapUsd>500000);
  let state=outside?'IGNORE':missing.length?'INSUFFICIENT EVIDENCE':'WATCH';
  const activityKnown=[row.buys5m,row.sells5m,row.volume5mUsd,row.liquidityUsd].every(nonnegative);
  if(state==='WATCH'&&!activityKnown){missing.push('Activity or liquidity unavailable');state='INSUFFICIENT EVIDENCE';}
  if(state==='WATCH'&&row.liquidityUsd>=15000&&row.volume5mUsd>=500&&row.buys5m>=10&&
      row.buys5m/(row.buys5m+row.sells5m)>=0.6&&!row.warnings.length)state='QUICK FLIP CANDIDATE';
  const reasons=outside?['Outside experimental age/cap band']:missing.length?missing:state==='QUICK FLIP CANDIDATE'?['Observed activity meets experimental quick thresholds; independence and fills unproven']:['Eligible research observation; quick thresholds not met or warning present'];
  return {state,eligibility:outside?'outside':eligible?'eligible':'unknown',ageMs:age,available,reasons,
    recommendation:false,conviction:'withheld',ruleVersion:VERSION,ruleHash:RULE_HASH};
}

// Narrow public adapter: no inferred graduation, launch timestamp, source clock, FDV or wallet claims.
export function dexRows(pairs,receipt,responseHash){
  check(Array.isArray(pairs)&&pairs.length<=200,'bounded pair array');
  return pairs.filter(p=>p?.chainId==='solana'&&mint(p.baseToken?.address)&&mint(p.quoteToken?.address)&&mint(p.pairAddress)).map(p=>({
    mint:p.baseToken.address,pool:p.pairAddress,quoteMint:p.quoteToken.address,stage:'unknown',origin:'public-research',
    receivedAt:receipt,source:{provider:'dexscreener',sourceAt:null,responseHash},
    launchAt:null,launchBasis:null,poolCreatedAt:instant(p.pairCreatedAt)&&p.pairCreatedAt<=receipt?p.pairCreatedAt:null,
    marketCapUsd:nonnegative(p.marketCap)?p.marketCap:null,liquidityUsd:nonnegative(p.liquidity?.usd)?p.liquidity.usd:null,
    priceUsd:positive(Number(p.priceUsd))?Number(p.priceUsd):null,
    volume5mUsd:nonnegative(p.volume?.m5)?p.volume.m5:null,
    buys5m:Number.isSafeInteger(p.txns?.m5?.buys)&&p.txns.m5.buys>=0?p.txns.m5.buys:null,
    sells5m:Number.isSafeInteger(p.txns?.m5?.sells)&&p.txns.m5.sells>=0?p.txns.m5.sells:null,warnings:[]
  }));
}
