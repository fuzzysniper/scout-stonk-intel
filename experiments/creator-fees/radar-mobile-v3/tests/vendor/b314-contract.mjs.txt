import {createHash} from 'node:crypto';
import {isMint} from '../../private-preview/lib/contract.mjs';
export const SCHEMA='scout-radar-observation/2';
export const HORIZONS={'5m':5,'15m':15,'30m':30,'1h':60,'3h':180,'6h':360,'12h':720,'24h':1440,'48h':2880};
export const ROLES=['signal','near','control','eligible'];
export const VERSIONS=['radar-pilot-1','radar-discovery-2'];
export const LIMITS=Object.freeze({tickMs:60000,graceMs:180000,leaseMs:55000,runMs:45000,timeoutMs:3500,
 concurrency:4,maxRequests:60,maxBody:2097152,maxRows:280,maxPairs:200,maxEntries:5000,entriesPerDay:300});
export const need=(ok,why='RADAR_HOLD')=>{if(!ok)throw Error(why)};
export function canonical(x){if(x===null||typeof x!=='object')return JSON.stringify(x);if(Array.isArray(x))return '['+x.map(canonical).join(',')+']';return '{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+canonical(x[k])).join(',')+'}'}
export const hash=x=>createHash('sha256').update(typeof x==='string'?x:canonical(x)).digest('hex');
export const instant=x=>Number.isSafeInteger(x)&&x>0;
export const positive=x=>Number.isFinite(x)&&x>0;
export function row(x,asOf){
 need(x&&isMint(x.mint)&&isMint(x.pair)&&VERSIONS.includes(x.version)&&instant(x.observedAt)&&x.observedAt<=asOf&&asOf-x.observedAt<=60000&&positive(x.priceUsd)&&positive(x.marketCap)&&positive(x.liquidity)&&Array.isArray(x.misses)&&x.misses.length<=16);
 return {version:x.version,mint:x.mint,pair:x.pair,observedAt:x.observedAt,priceUsd:x.priceUsd,marketCap:x.marketCap,liquidity:x.liquidity,
 misses:x.misses.map(s=>{need(typeof s==='string'&&s.length<=120);return s}),mode:x.mode??null,pace:x.pace??null,traders:x.traders??null,
 jupiterAt:instant(x.jupiterAt)?x.jupiterAt:null,dexSourceAt:null};
}
export function quote(x,now){need(isMint(x?.mint)&&isMint(x?.pair)&&instant(x.observedAt)&&x.observedAt<=now&&positive(x.priceUsd));
 return {mint:x.mint,pair:x.pair,observedAt:x.observedAt,priceUsd:x.priceUsd,liquidity:Number.isFinite(x.liquidity)&&x.liquidity>=0?x.liquidity:null,sourceAt:null,evidence:x.evidence??null};}
export function manifest(m){
 need(m?.schema===SCHEMA&&m.activate===false&&/^[a-f0-9]{64}$/.test(m.reviewHash)&&/^[a-f0-9]{40}$/.test(m.releaseSha));
 need([60,300].includes(m.scanSeconds)&&m.tickSeconds===60&&instant(m.startsAt)&&instant(m.endsAt)&&m.endsAt>m.startsAt&&m.endsAt-m.startsAt<=7*86400000);
 need(Number.isInteger(m.dailyRequests)&&m.dailyRequests>0&&m.dailyRequests<=100000&&Number.isInteger(m.totalRequests)&&m.totalRequests>=m.dailyRequests&&m.totalRequests<=700000);
 need(m.database==='scout_radar'&&typeof m.host==='string'&&/^ep-[a-z0-9-]+\.[a-z0-9.-]+\.neon\.tech$/.test(m.host)&&!m.host.split('.')[0].endsWith('-pooler'));
 need(m.project==='prj_OaA9snVrMUkpXuz6cMSKfSZ6fx5Q'&&m.environment==='production');
 need(Array.isArray(m.ingressHosts)&&m.ingressHosts.length>0&&m.ingressHosts.length<=4&&new Set(m.ingressHosts).size===m.ingressHosts.length&&m.ingressHosts.every(h=>typeof h==='string'&&(/^[a-z0-9-]+\.vercel\.app$/.test(h)||h==='unfarmd.com')));
 need(m.rights?.jupiter===true&&m.rights?.dexscreener===true&&m.rights?.gecko===true&&/^[a-f0-9]{64}$/.test(m.rights.reviewHash));
 need(m.durability?.mode==='neon-safekeeper'&&['project','branch','tenant','timeline'].every(k=>typeof m.durability[k]==='string'&&m.durability[k].length>0)&&/^[a-f0-9]{64}$/.test(m.durability.reviewHash));
 need(JSON.stringify(m.versions)===JSON.stringify(VERSIONS));return structuredClone(m);
}
