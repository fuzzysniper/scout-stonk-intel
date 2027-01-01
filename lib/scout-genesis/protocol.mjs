import {createHash} from 'node:crypto';
import {mint} from '../../radar-ops/new-pairs/contract.mjs';
import {need} from './crypto.mjs';
import {validateBridgeEvidence} from './bridge/evidence.mjs';
export {mint};
export const HORIZONS=Object.freeze({'15s':15000,'30s':30000,'60s':60000,'3m':180000,'5m':300000,'15m':900000,'1h':3600000,'6h':21600000,'24h':86400000});
export const TOLERANCES=Object.freeze({'initial':10000,'event':10000,'15s':5000,'30s':5000,'60s':10000,'3m':15000,'5m':15000,'15m':30000,'1h':60000,'6h':60000,'24h':60000});
export const SIZES=Object.freeze([5,25,100]);
export const PROTOCOL=Object.freeze({version:'genesis-evaluation/1',horizons:HORIZONS,tolerances:TOLERANCES,sizes:SIZES,entryDelayMs:5000,entryToleranceMs:5000,maxEvidenceAgeMs:3000,maxCallsPerObservation:8,maxObservationsPerCheck:20,maxDailyCalls:16000,maxLifetimeCalls:80000,retentionDays:7,primary:'first authenticated owner/mint; episode counts are not independent mints',economics:'exact-size executable paper quotes only; no actual trades; no spot fills',exit:'each horizon sells ORIGINAL raw acquired units; independent hypothetical exits, never compounded',sourceOff:true});
export const PROTOCOL_DIGEST=createHash('sha256').update(JSON.stringify(PROTOCOL)).digest('hex');
export const uuid=x=>typeof x==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(x);
export const integer=x=>Number.isSafeInteger(x)&&x>=0;
export const finite=x=>typeof x==='number'&&Number.isFinite(x)&&x>=0;
export const hash=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
export const freshAtReceipt=e=>integer(e?.sourceAt)&&integer(e?.receivedAt)&&e.sourceAt<=e.receivedAt&&e.receivedAt-e.sourceAt<=PROTOCOL.maxEvidenceAgeMs;
export function bounded(value){need(Buffer.byteLength(JSON.stringify(value))<=48000,'genesis_bound');return value;}
const keys=(x,allowed)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).every(k=>allowed.includes(k));

/** INTERNAL normalized port, NOT a guessed genesis/1 wire schema. No provider code or acquisition here.
 * A reviewed server decoder must map actual genesis/1 bytes to this shape. Until pinned, production is OFF. */
export function validateEvidence(x,{mint:expected,now,due,deadline,synthetic=false}){
 need(keys(x,['version','mint','synthetic','stage','state','pool','quoteMint','receivedAt','sourceAt','sources','priceUsd','priceVerified','liquidityUsd','ageMs','classification','ruleVersion','quotes','graduation','scanId','comparison','adapterEvidence']),'genesis_fields');
 if(x.scanId!==undefined)need(typeof x.scanId==='string'&&/^[a-zA-Z0-9_-]{1,80}$/.test(x.scanId),'genesis_scan');
 need(x?.version==='genesis-normalized/1'&&x.mint===expected&&mint(x.mint),'genesis_identity');
 need(x.synthetic===synthetic&&integer(x.receivedAt)&&x.receivedAt>=due&&x.receivedAt<=deadline&&x.receivedAt<=now&&now-x.receivedAt<=3000,'genesis_receipt_clock');
 need(['PRE_BOND','MIGRATING','POST_BOND','UNKNOWN'].includes(x.stage)&&['observed','failed_launch','disappeared','unavailable','unsupported'].includes(x.state),'genesis_state');
 need(x.pool===null||mint(x.pool));need(x.quoteMint===null||mint(x.quoteMint));
 // Keep authentic older/finalized facts with their ORIGINAL clock. Freshness gates pricing below,
 // not whether an inconvenient stale receipt is retained in the prospective denominator.
 need(x.sourceAt===null||(integer(x.sourceAt)&&x.sourceAt<=x.receivedAt),'genesis_source_clock');
 need(Array.isArray(x.sources)&&x.sources.length>0&&x.sources.length<=8,'genesis_sources');
 for(const s of x.sources)need(keys(s,['id','responseHash','receivedAt','rights'])&&typeof s.id==='string'&&/^[a-z0-9_-]{1,40}$/.test(s.id)&&hash(s.responseHash)&&integer(s.receivedAt)&&s.receivedAt<=x.receivedAt&&s.receivedAt>=due&&['private-research-approved','synthetic'].includes(s.rights)&&((s.rights==='synthetic')===synthetic),'genesis_provenance');
 need(x.priceUsd===null||finite(x.priceUsd));need(typeof x.priceVerified==='boolean');need(x.liquidityUsd===null||finite(x.liquidityUsd));need(x.ageMs===null||integer(x.ageMs));
 need(['PASS','WATCH','MOMENTUM','INSUFFICIENT EVIDENCE'].includes(x.classification),'genesis_classification');
 need(typeof x.ruleVersion==='string'&&x.ruleVersion.length<=100&&Array.isArray(x.quotes)&&x.quotes.length<=6);
 for(const q of x.quotes){
  need(keys(q,['side','sizeUsd','mint','pool','quoteMint','baseRaw','observedAt','validUntil','executable','depthVerified','conversionVerified','feesComplete','responseHash','grossUsd','feesUsd','networkUsd','impactBps','failure'])&&['buy','sell'].includes(q.side)&&SIZES.includes(q.sizeUsd),'genesis_quote_fields');
  need(q.mint===x.mint&&q.pool===x.pool&&q.quoteMint===x.quoteMint&&hash(q.responseHash)&&integer(q.observedAt)&&q.observedAt<=x.receivedAt&&q.observedAt>=due,'genesis_quote_identity');
  need(typeof q.baseRaw==='string'&&/^(0|[1-9][0-9]{0,19})$/.test(q.baseRaw)&&BigInt(q.baseRaw)<=18446744073709551615n,'genesis_quote_units');
  for(const k of ['grossUsd','feesUsd','networkUsd','impactBps'])need(q[k]===undefined||q[k]===null||finite(q[k]),'genesis_quote_numeric');
  for(const k of ['executable','depthVerified','conversionVerified','feesComplete'])need(q[k]===undefined||typeof q[k]==='boolean','genesis_quote_flag');
  need(q.validUntil===undefined||integer(q.validUntil));need(q.failure===undefined||q.failure==='verified_no_route');
 }
 if(x.graduation!==null){const g=x.graduation;need(keys(g,['mint','fromPool','toPool','identityVerified','occurredAt','responseHash'])&&x.stage==='POST_BOND'&&g.mint===x.mint&&mint(g.fromPool)&&mint(g.toPool)&&g.fromPool!==g.toPool&&g.toPool===x.pool&&g.identityVerified===true&&integer(g.occurredAt)&&g.occurredAt<=x.receivedAt&&hash(g.responseHash)&&x.sources.some(s=>s.responseHash===g.responseHash),'genesis_graduation');}
 if(x.adapterEvidence!==undefined){
  const a=validateBridgeEvidence(x.adapterEvidence);
  need(a.mint===x.mint&&a.stage===x.stage&&a.pool===x.pool&&a.quoteMint===x.quoteMint&&a.receivedAt===x.receivedAt&&a.sourceAt===x.sourceAt&&x.sources.some(s=>s.responseHash===a.responseHash&&s.receivedAt===a.finalizedReceivedAt),'genesis_bridge_snapshot_binding');
  need(x.quotes.length===0&&x.priceVerified===false&&x.priceUsd===null&&x.graduation===null,'genesis_bridge_economics_unverified');
 }
 return bounded(x);
}
/** Compatibility is affirmative only with actual reviewed A bytes + explicit mapping; absent by default. */
export const A_CONTRACT=Object.freeze({name:'genesis/1',commit:null,digest:null,status:'PENDING_ACTUAL_PUBLISHED_CONTRACT'});
export function aAdapter({commit,digest,decode}){
 need(A_CONTRACT.commit!==null&&commit===A_CONTRACT.commit&&digest===A_CONTRACT.digest&&typeof decode==='function','genesis_A_contract_pending');
 return decode;
}
