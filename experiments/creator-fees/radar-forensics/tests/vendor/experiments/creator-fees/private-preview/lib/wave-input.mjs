// Narrow provisional adapter. A's seven envelope fields/trade fields are known;
// nested B profiles are explicit until an actual published A contract is pinned.
import {isMint,WSOL} from './contract.mjs';
import {POLICY as P} from './wave-policy.mjs';
const need=(x,c)=>{if(!x)throw Error(c)};
const time=x=>Number.isSafeInteger(x)&&x>0;
const number=x=>Number.isFinite(x)&&x>=0&&x<=1e15;
const signature=x=>{if(typeof x!=='string'||!/^[1-9A-HJ-NP-Za-km-z]{64,88}$/.test(x))return false;const alphabet='123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';let n=0n;for(const c of x)n=n*58n+BigInt(alphabet.indexOf(c));let size=0;while(n){size++;n>>=8n}return size+(x.match(/^1*/)[0].length)===64};
export const uint=x=>{need(typeof x==='string'&&/^(0|[1-9][0-9]{0,19})$/.test(x),'raw_units');const n=BigInt(x);need(n<=18446744073709551615n,'raw_overflow');return n};
export const ratio=(a,b)=>b===0n?null:Number(a*1000000n/b)/1000000;
export const canonical=x=>x===null||typeof x!=='object'?JSON.stringify(x):Array.isArray(x)?'['+x.map(canonical).join(',')+']':'{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+canonical(x[k])).join(',')+'}';
export const covered=(intervals,start,end)=>{let at=start;for(const x of [...intervals].sort((a,b)=>a.start-b.start)){if(!x.complete||x.end<=at)continue;if(x.start>at)return false;at=Math.max(at,x.end);if(at>=end)return true}return at>=end};
function plain(value,depth=0){need(depth<24,'input_depth');if(value===null||['string','boolean'].includes(typeof value))return;if(typeof value==='number'){need(Number.isFinite(value),'nonfinite');return}need(value&&typeof value==='object'&&(Array.isArray(value)||Object.getPrototypeOf(value)===Object.prototype),'input_shape');for(const d of Object.values(Object.getOwnPropertyDescriptors(value))){need('value'in d,'accessor');plain(d.value,depth+1)}}
export function validateWave(snapshot,history){
 plain(snapshot);plain(history);need(JSON.stringify([snapshot,history]).length<=4000000,'input_size');
 const s=snapshot,h=history;need(s?.version==='wave-v1'&&h?.version==='wave-history-b/1','version');
 need(isMint(s.mint)&&isMint(s.pool)&&s.quoteMint===WSOL&&s.mint!==s.quoteMint&&s.pool!==s.mint&&s.pool!==s.quoteMint&&time(s.asOf),'identity');
 need(h.mint===s.mint&&h.pool===s.pool&&h.quoteMint===s.quoteMint,'history_identity');
 need(s.coverage?.profile==='wave-b-coverage/1'&&s.wallets?.profile==='wave-b-wallets/1'&&h.profile==='wave-b-input/1','unreconciled_nested_contract');
 need(typeof h.synthetic==='boolean','fixture_label');const asOf=s.asOf,end=Math.floor(asOf/P.windowMs)*P.windowMs,start=end-P.windows*P.windowMs;
 need(time(h.knownAt)&&h.knownAt<=asOf&&time(h.start)&&h.start<start,'history_clock');
 need(Array.isArray(s.evidence)&&s.evidence.length>0&&s.evidence.length<=500,'evidence');const refs=new Map();
 for(const e of s.evidence){need(e&&typeof e.id==='string'&&/^[a-zA-Z0-9_-]{1,80}$/.test(e.id)&&!refs.has(e.id)&&typeof e.source==='string'&&e.source.length>0&&e.source.length<=120&&/^[a-f0-9]{64}$/.test(e.sha256??'')&&time(e.receivedAt)&&e.receivedAt<=asOf&&(e.sourceAt===null||time(e.sourceAt)&&e.sourceAt<=e.receivedAt)&&e.mint===s.mint&&e.pool===s.pool&&e.quoteMint===s.quoteMint,'evidence_identity_clock');refs.set(e.id,e)}
 const evidence=(ids,knownAt,ts)=>{need(Array.isArray(ids)&&ids.length>0&&ids.length<=16&&new Set(ids).size===ids.length&&time(knownAt)&&knownAt<=asOf&&time(ts)&&ts<=knownAt,'receipt_clock');for(const id of ids)need(refs.has(id)&&refs.get(id).receivedAt<=knownAt,'missing_evidence')};
 need(Array.isArray(s.coverage.intervals)&&s.coverage.intervals.length<=500,'coverage');for(const x of s.coverage.intervals){need(time(x.start)&&time(x.end)&&x.start<x.end&&x.end<=asOf&&typeof x.complete==='boolean','coverage_interval');evidence(x.evidenceIds,x.knownAt,x.end)}
 need(Array.isArray(s.trades)&&s.trades.length<=P.maxTrades,'trades');const keys=new Set(),tradeMap=new Map(),transactions=new Map();let prior=-1;
 for(const t of s.trades){need(time(t.ts)&&t.ts<=asOf&&t.ts>=h.start&&t.ts>=prior&&Number.isSafeInteger(t.slot)&&t.slot>0&&signature(t.signature)&&Number.isSafeInteger(t.index)&&t.index>=0&&t.index<1000&&['buy','sell'].includes(t.side)&&isMint(t.wallet)&&number(t.usd)&&t.usd>0&&number(t.priceUsd)&&t.priceUsd>0,'trade');const priorTx=transactions.get(t.signature);need(!priorTx||priorTx.slot===t.slot&&priorTx.ts===t.ts,'transaction_clock_conflict');transactions.set(t.signature,{slot:t.slot,ts:t.ts});need(uint(t.baseRaw)>0n&&uint(t.quoteRaw)>0n,'trade_raw');const key=t.signature+':'+t.index;need(!keys.has(key),'duplicate_trade');keys.add(key);tradeMap.set(key,t);prior=t.ts}
 need(Array.isArray(s.coverage.tradeEvidenceIds),'trade_provenance');evidence(s.coverage.tradeEvidenceIds,s.coverage.knownAt,s.trades.at(-1)?.ts??end);
 need(Array.isArray(h.market)&&h.market.length<=P.maxHistory,'market');let last=-1;for(const m of h.market){need(time(m.ts)&&m.ts>=h.start&&m.ts>last&&number(m.priceUsd)&&m.priceUsd>0&&number(m.liquidityUsd),'market_point');evidence(m.evidenceIds,m.knownAt,m.ts);last=m.ts}
 const current=h.market.at(-1);need(current&&asOf-current.ts<=P.maxSnapshotLagMs&&current.ts>=end,'stale_market');
 need(['creatorsComplete','linksComplete','extractionsComplete'].every(k=>typeof h[k]==='boolean')&&typeof s.wallets.protocolAccountsComplete==='boolean','completeness_flags');
 need(Array.isArray(s.wallets.protocolAccounts)&&s.wallets.protocolAccounts.length<=P.maxWallets&&s.wallets.protocolAccounts.every(isMint)&&new Set(s.wallets.protocolAccounts).size===s.wallets.protocolAccounts.length,'protocol_accounts');
 need(Array.isArray(s.wallets.balances)&&s.wallets.balances.length<=P.maxWallets,'wallets');const balances=new Map();
 for(const b of s.wallets.balances){need(isMint(b.wallet)&&!balances.has(b.wallet)&&typeof b.movementsComplete==='boolean'&&time(b.at)&&asOf-b.at<=P.maxSnapshotLagMs&&b.at>=end,'wallet_balance');uint(b.raw);if(b.sellableRaw!==null){need(uint(b.sellableRaw)<=uint(b.raw),'sellable_inventory')};evidence(b.evidenceIds,b.knownAt,b.at);balances.set(b.wallet,b)}
 const cohort=(group,why)=>{need(group&&Array.isArray(group.members)&&group.members.length<=P.maxWallets&&typeof group.complete==='boolean'&&time(group.at)&&group.at>=h.start&&group.at<=start,'cohort_'+why);evidence(group.evidenceIds,group.knownAt,group.at);const ids=new Set();for(const m of group.members){need(isMint(m.wallet)&&!ids.has(m.wallet),'cohort_identity');uint(m.raw);ids.add(m.wallet)}};
 if(h.early)cohort(h.early,'early');if(h.holdings)cohort(h.holdings,'holdings');
 need(Array.isArray(h.creators)&&h.creators.length<=20,'creator');for(const c of h.creators){need(isMint(c.wallet),'creator_identity');evidence(c.evidenceIds,c.knownAt,c.at)}
 need(Array.isArray(h.links)&&h.links.length<=1000,'links');for(const l of h.links){need(['common_funder','synchronized'].includes(l.kind)&&Array.isArray(l.wallets)&&l.wallets.length>=2&&l.wallets.length<=50&&l.wallets.every(isMint)&&new Set(l.wallets).size===l.wallets.length,'links');evidence(l.evidenceIds,l.knownAt,l.at)}
 need(Array.isArray(h.impacts)&&h.impacts.length<=P.maxTrades,'impacts');const impacts=new Map();for(const i of h.impacts){const k=i.signature+':'+i.index;need(keys.has(k)&&!impacts.has(k)&&number(i.preMidUsd)&&i.preMidUsd>0&&number(i.postMidUsd)&&i.postMidUsd>0,'impact');const t=tradeMap.get(k);need(t.side==='sell','impact_side');evidence(i.evidenceIds,i.knownAt,t.ts);impacts.set(k,i)}
 need(Array.isArray(h.extractions)&&h.extractions.length<=500,'extractions');for(const x of h.extractions){need(isMint(x.wallet)&&['liquidity_remove','creator_fee_claim'].includes(x.kind)&&number(x.usd),'extraction');evidence(x.evidenceIds,x.knownAt,x.ts)}
 if(h.distribution){const d=h.distribution;need(d.basis==='owner_aggregated'&&Array.isArray(d.owners)&&d.owners.length<=P.maxWallets&&typeof d.complete==='boolean'&&time(d.at)&&asOf-d.at<=P.maxSnapshotLagMs,'distribution');evidence(d.evidenceIds,d.knownAt,d.at);const supply=uint(d.supplyRaw),owners=new Set();let sum=0n;need(supply>0n,'supply');for(const o of d.owners){need(isMint(o.wallet)&&!owners.has(o.wallet),'owner_duplicate');owners.add(o.wallet);sum+=uint(o.raw)}need(sum<=supply&&(!d.complete||sum===supply),'supply_denominator')}
 const windows=Array.from({length:3},(_,i)=>({start:start+i*P.windowMs,end:start+(i+1)*P.windowMs}));
 return {s,h,asOf,start,end,current,refs,balances,impacts,windows,protocol:new Set(s.wallets.protocolAccounts),tradeCovered:covered(s.coverage.intervals,start,end)};
}
