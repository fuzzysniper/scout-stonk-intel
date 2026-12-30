
export const BASE='b67c1326de305d188109bfa4315f4eb99a8b7268';
export const FAMILY=['radar-pilot-1','radar-discovery-2'];
export const finite=n=>typeof n==='number'&&Number.isFinite(n);
export const count=n=>Number.isSafeInteger(n)&&n>=0;
export function isMint(s){
 if(typeof s!=='string'||s.length<32||s.length>44)return false;
 let n=0n;const chars='123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
 for(const c of s){const i=chars.indexOf(c);if(i<0)return false;n=n*58n+BigInt(i);}
 let bytes=0;while(n){bytes++;n>>=8n;}return bytes+(s.match(/^1*/)?.[0].length||0)===32;
}
export const clean=(s,max=100)=>typeof s==='string'?s.replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g,'').slice(0,max):'';
export const stamp=t=>typeof t==='string'?Date.parse(t):Number.isSafeInteger(t)?t:NaN;
export const fresh=(t,now,ttl=180000)=>Number.isFinite(stamp(t))&&stamp(t)>0&&now-stamp(t)>=-15000&&now-stamp(t)<=ttl;
export function candidate(r,family,scanAt,firstSeen=null){
 if(!FAMILY.includes(family)||r?.version!==family||!isMint(r.mint)||!isMint(r.pair)||!count(r.observedAt)||r.observedAt>scanAt||!Array.isArray(r.misses)||r.misses.length)throw Error('Not a passing baseline observation');
 const n=(v,negative=false)=>finite(v)&&(negative||v>=0)?v:null;
 return {mint:r.mint,pair:r.pair,name:clean(r.name)||'Unnamed token',symbol:clean(r.symbol,32)||'TOKEN',
  logo:typeof r.logo==='string'&&/^https:\/\/cdn\.dexscreener\.com\/cms\/images\/[\w-]{1,128}(?:\?width=128&height=128&quality=90&format=auto)?$/.test(r.logo)?r.logo:null,
  marketCap:n(r.marketCap),liquidity:n(r.liquidity),ageMs:n(r.ageMs),change5m:n(r.change5m,true),pace:n(r.pace),volume5m:n(r.volume5m),traders:count(r.traders)?r.traders:null,net:n(r.net,true),
  observedAt:r.observedAt,providerAt:count(r.jupiterAt)?r.jupiterAt:null,firstSeen:count(firstSeen)?firstSeen:r.observedAt,
  family,mode:family==='radar-pilot-1'?'Shortlist':clean(r.mode,30)||'Discovery',venue:clean(r.venue,40)||'Unknown venue',
  platform:null, // DEX venue is not a launch platform. Mint suffixes do not establish origin.
  early:r.early===true,sources:Array.isArray(r.sources)?r.sources.map(x=>clean(x,30)):[],raw:r};
}
export function normalizeScan(raw,firstSeen={},mode='public'){
 if(!FAMILY.includes(raw?.version)||!count(raw.asOf)||!Array.isArray(raw.matches)||raw.matches.length>12)throw Error('Unsupported scan');
 for(const k of ['universe','screened','checked','passed'])if(!count(raw[k]))throw Error('Scan coverage unavailable');
 if(raw.checked>raw.screened||raw.screened>raw.universe||raw.passed>raw.checked||raw.matches.length>raw.passed)throw Error('Inconsistent coverage');
 if(new Set(raw.matches.map(x=>x.mint)).size!==raw.matches.length)throw Error('Duplicate mint');
 return {mode,family:raw.version,asOf:raw.asOf,universe:raw.universe,screened:raw.screened,checked:raw.checked,passed:raw.passed,
  incomplete:raw.screened-raw.checked,partial:raw.failedBatches>0||(Array.isArray(raw.feeds)&&raw.feeds.some(x=>x===0||x?.failed)),
  rows:raw.matches.map(r=>candidate(r,raw.version,raw.asOf,firstSeen[raw.version+':'+r.mint]))};
}
export function reason(r){
 if(r.early)return 'New pair with positive 5m price response and reported net buying; acceleration is unestablished.';
 if(r.pace!==null)return r.pace.toFixed(1)+'× rolling 5m volume pace with '+(r.traders??'unknown')+' reported traders.';
 return 'Provider observation passed this signal family; acceleration evidence is unavailable.';
}
export function warnings(r,now){
 const out=[];
 if(!fresh(r.observedAt,now)||!fresh(r.providerAt,now))out.push('Stale or undated source evidence');
 if(r.liquidity===null)out.push('Liquidity unavailable');else if(r.liquidity<25000)out.push('Thin reported liquidity; exit depth unknown');
 if(r.change5m!==null&&r.change5m<0)out.push('Price is falling despite activity');
 if(r.mode==='Extended')out.push('Already extended price move');
 out.push('Buyer independence and executable exit remain unknown');
 return out;
}
export function selectRows(rows,filters={},sort='earliest'){
 const num=x=>x===''||x===undefined?null:Number(x);
 for(const k of ['capMin','capMax','liqMin','liqMax','ageMax'])if(num(filters[k])!==null&&(!finite(num(filters[k]))||num(filters[k])<0))throw Error('Use a nonnegative filter value');
 if(num(filters.capMin)!==null&&num(filters.capMax)!==null&&num(filters.capMin)>num(filters.capMax))throw Error('Minimum cap exceeds maximum');
 if(num(filters.liqMin)!==null&&num(filters.liqMax)!==null&&num(filters.liqMin)>num(filters.liqMax))throw Error('Minimum liquidity exceeds maximum');
 const result=rows.filter(r=>{
  for(const [field,min,max] of [['marketCap','capMin','capMax'],['liquidity','liqMin','liqMax']]){
   if(num(filters[min])!==null&&(r[field]===null||r[field]<num(filters[min])))return false;
   if(num(filters[max])!==null&&(r[field]===null||r[field]>num(filters[max])))return false;
  }
  if(num(filters.ageMax)!==null&&(r.ageMs===null||r.ageMs>num(filters.ageMax)*3600000))return false;
  if(filters.family&&r.family!==filters.family)return false;
  if(filters.venue&&r.venue!==filters.venue)return false;
  return true;
 });
 return result.sort((a,b)=>sort==='pace'?(b.pace??-Infinity)-(a.pace??-Infinity)||a.mint.localeCompare(b.mint):a.firstSeen-b.firstSeen||a.mint.localeCompare(b.mint));
}
export function parseMintInput(value){
 const raw=value.trim();if(isMint(raw))return raw;
 const match=raw.match(/^https:\/\/(?:www\.)?pump\.fun\/(?:[a-z]{2}\/)?coin\/([1-9A-HJ-NP-Za-km-z]{32,44})\/?(?:[?#].*)?$/);
 return match&&isMint(match[1])?match[1]:null;
}
export const units=(raw,decimals=9)=>{
 if(typeof raw!=='string'||!/^(0|[1-9]\d{0,39})$/.test(raw)||!count(decimals)||decimals>18)return null;
 const n=BigInt(raw),b=10n**BigInt(decimals),s=(n%b).toString().padStart(decimals,'0').replace(/0+$/,'');
 return (n/b).toString()+(s?'.'+s:'');
};
