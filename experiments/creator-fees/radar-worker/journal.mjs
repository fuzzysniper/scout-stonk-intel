import {DatabaseSync} from 'node:sqlite';
import {isMint} from '../private-preview/lib/contract.mjs';
import {VERSION, rank} from '../private-preview/api/radar.js';

const minute=60000, day=1440*minute, grace=3*minute;
export const horizons={'5m':5,'15m':15,'30m':30,'1h':60,'3h':180,'6h':360,'12h':720,'24h':1440,'48h':2880};
const check=(ok,msg)=>{if(!ok)throw Error(msg)};
const price=n=>Number.isFinite(n)&&n>0;
const instant=t=>Number.isSafeInteger(t)&&t>0;
const valid=(x,now)=>x&&isMint(x.mint)&&isMint(x.pair)&&instant(x.observedAt)&&x.observedAt<=now&&price(x.priceUsd);
const distance=(a,b)=>Math.hypot(Math.log(a.marketCap/b.marketCap),Math.log(a.liquidity/b.liquidity));
export function open(path){
 const db=new DatabaseSync(path);
 db.exec(`PRAGMA busy_timeout=5000;PRAGMA foreign_keys=ON;PRAGMA synchronous=FULL;
 CREATE TABLE IF NOT EXISTS scans(at INTEGER PRIMARY KEY,raw TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS entries(id INTEGER PRIMARY KEY,scan INTEGER REFERENCES scans(at),
   kind TEXT NOT NULL,mint TEXT NOT NULL,pair TEXT NOT NULL,t INTEGER NOT NULL,
   parent INTEGER REFERENCES entries(id),raw TEXT NOT NULL,UNIQUE(scan,mint));
 CREATE INDEX IF NOT EXISTS recent ON entries(mint,kind,t);
 CREATE TABLE IF NOT EXISTS outcomes(id INTEGER REFERENCES entries(id),h TEXT,due INTEGER,
   seen INTEGER,usd REAL,pct REAL,PRIMARY KEY(id,h));
 CREATE TABLE IF NOT EXISTS audits(at INTEGER,raw TEXT);
 CREATE TABLE IF NOT EXISTS pilot(raw TEXT PRIMARY KEY);`);
 for(const table of ['scans','entries','outcomes','audits','pilot']){
  for(const action of ['UPDATE','DELETE'])db.exec(`CREATE TRIGGER IF NOT EXISTS guard_${table}_${action}
   BEFORE ${action} ON ${table} BEGIN SELECT RAISE(ABORT,'append-only'); END`);
 }
 return db;
}
function atomic(db,fn){
 db.exec('BEGIN IMMEDIATE');
 try{const result=fn();db.exec('COMMIT');return result}
 catch(e){db.exec('ROLLBACK');throw e}
}
export function ingest(db,scan,now=Date.now()){
 const {asOf,rows}=scan;
 check(scan.version===VERSION&&instant(asOf)&&asOf<=now&&Array.isArray(rows)&&
   rows.length<=200&&rows.length===scan.checked,'Expected V1 full scan with rows');
 check(new Set(rows.map(r=>r.mint)).size===rows.length,'Duplicate mint');
 for(const r of rows)check(valid(r,asOf)&&r.version===VERSION&&asOf-r.observedAt<=60000&&
   price(r.marketCap)&&price(r.liquidity)&&Number.isFinite(r.pace)&&Number.isSafeInteger(r.traders)&&
   Array.isArray(r.misses),'Invalid scan row');
 const {matches,passed}=rank(rows);
 check(passed===scan.passed&&JSON.stringify(matches.map(x=>x.mint))===JSON.stringify(scan.matches.map(x=>x.mint)),
   'V1 rank mismatch');
 return atomic(db,()=>{
  const raw=JSON.stringify(scan);
  const old=db.prepare('SELECT raw FROM scans WHERE at=?').get(asOf);
  if(old){check(old.raw===raw,'Conflicting scan');return {duplicate:true}}
  check(!(db.prepare('SELECT max(at) last FROM scans').get().last>asOf),'Out-of-order scan');
  db.prepare('INSERT INTO scans VALUES(?,?)').run(asOf,raw);
  const add=db.prepare('INSERT INTO entries(scan,kind,mint,pair,t,parent,raw) VALUES(?,?,?,?,?,?,?)');
  const recent=db.prepare('SELECT 1 FROM entries WHERE mint=? AND kind=? AND t>? LIMIT 1');
  const save=(x,kind,parent=null)=>add.run(asOf,kind,x.mint,x.pair,x.observedAt,parent,JSON.stringify(x)).lastInsertRowid;
  const pool=rows.filter(x=>x.misses.length&&!recent.get(x.mint,'control',x.observedAt-day));
  let signals=0,controls=0;
  for(const x of matches){
   if(recent.get(x.mint,'signal',x.observedAt-day))continue;
   const id=save(x,'signal');signals++;
   // Nearest same-scan non-pass by log cap and liquidity, without replacement.
   pool.sort((a,b)=>distance(x,a)-distance(x,b)||a.mint.localeCompare(b.mint));
   const y=pool.shift();
   if(y){save(y,'control',id);controls++}
  }
  return {asOf,passed,signals,controls,suppressed:matches.length-signals};
 });
}
export function importPilot(db,file,now=Date.now()){
 check(file.version===VERSION&&instant(file.exportedAt)&&file.exportedAt<=now&&Array.isArray(file.log)&&
   file.log.length<=500&&file.log.every(x=>x.version===VERSION&&valid(x,file.exportedAt)),'Invalid pilot export');
 const {changes}=db.prepare('INSERT OR IGNORE INTO pilot VALUES(?)').run(JSON.stringify(file));
 return {archived:changes,rows:file.log.length,includedInScore:false};
}
function pending(db,now){
 const rows=db.prepare(`SELECT e.id,e.mint,e.pair,e.t,e.raw,group_concat(o.h) done
   FROM entries e LEFT JOIN outcomes o ON e.id=o.id GROUP BY e.id HAVING count(o.h)<?`).all(Object.keys(horizons).length);
 const tasks=[];
 for(const r of rows){
  const done=new Set(r.done?.split(','));
  for(const [h,mins] of Object.entries(horizons)){
   const due=r.t+mins*minute;
   if(!done.has(h)&&due<=now)tasks.push({...r,h,due});
  }
 }
 return tasks.sort((a,b)=>a.due-b.due);
}
export function observe(db,quotes,now=Date.now(),audit={}){
 return atomic(db,()=>{
  const ordered=quotes.filter(q=>valid(q,now)).sort((a,b)=>a.observedAt-b.observedAt);
  const add=db.prepare('INSERT INTO outcomes VALUES(?,?,?,?,?,?)');
  let observed=0,missed=0;
  for(const x of pending(db,now)){
   const end=x.due+grace;
   const q=ordered.find(q=>q.pair===x.pair&&q.mint===x.mint&&q.observedAt>=x.due&&q.observedAt<=end);
   if(q){
    const p=JSON.parse(x.raw).priceUsd;
    const pct=(q.priceUsd-p)/p*100;
    if(Number.isFinite(pct)){add.run(x.id,x.h,x.due,q.observedAt,q.priceUsd,pct);observed++;continue}
   }
   if(now>end){add.run(x.id,x.h,x.due,null,null,null);missed++}
  }
  const result={...audit,observed,missed};
  db.prepare('INSERT INTO audits VALUES(?,?)').run(now,JSON.stringify(result));
  return result;
 });
}
export async function follow(db,fetchQuotes,clock=Date.now){
 const now=clock();
 const keys=[...new Set(pending(db,now).filter(t=>now<=t.due+grace).map(t=>t.pair))];
 const quotes=[];let failedBatches=0;
 for(let i=0;i<Math.min(200,keys.length);i+=25){
  const batch=keys.slice(i,i+25);
  try{
   const result=await fetchQuotes(batch);
   quotes.push(...result.quotes.filter(q=>batch.includes(q.pair)&&q.observedAt===result.asOf));
  }catch{failedBatches++}
 }
 return observe(db,quotes,clock(),{duePairs:keys.length,skipped:Math.max(0,keys.length-200),failedBatches});
}
function median(values){
 if(!values.length)return null;
 const n=values.length;
 values.sort((a,b)=>a-b);
 return (values[(n-1)>>1]+values[n>>1])/2;
}
const measured=(e,h)=>Number.isFinite(e.checkpoints[h]?.pct);
function stats(group,h,now){
 const returns=group.filter(e=>measured(e,h)).map(e=>e.checkpoints[h].pct);
 const missed=group.filter(e=>e.checkpoints[h]===null||(!measured(e,h)&&now>e.t+horizons[h]*minute+grace)).length;
 return {total:group.length,observed:returns.length,missed,pending:group.length-missed-returns.length,
   medianPct:median(returns),positivePct:returns.length?100*returns.filter(v=>v>0).length/returns.length:null};
}
export function report(db,now=Date.now(),detail=false){
 const records=db.prepare('SELECT * FROM entries ORDER BY id').all();
 const index=new Map(records.map(e=>[e.id,Object.assign(e,{checkpoints:{}})]));
 for(const {id,h,...q} of db.prepare('SELECT * FROM outcomes').all()){
  index.get(id).checkpoints[h]=q.seen===null?null:q;
 }
 for(const e of records){
  let high=100,drawdown=0,maxGain=0,points=0,plus20=null,minus20=null;
  for(const [h,mins] of Object.entries(horizons)){
   if(!measured(e,h)){
    if(now>e.t+mins*minute+grace)e.checkpoints[h]=null;
    continue;
   }
   const {pct}=e.checkpoints[h];
   high=Math.max(high,100+pct);maxGain=Math.max(maxGain,pct);
   drawdown=Math.min(drawdown,((100+pct)/high-1)*100);
   if(pct>=20)plus20??=h;
   if(pct<=-20)minus20??=h;
   points++;
  }
  e.sampled=points?{points,maxGainPct:maxGain,peakToTroughPct:drawdown,firstPlus20:plus20,firstMinus20:minus20}:null;
  e.raw=JSON.parse(e.raw);
 }
 const signals=records.filter(e=>e.kind==='signal'),controls=records.filter(e=>e.kind==='control');
 const score={};
 for(const h of Object.keys(horizons)){
  const paired=controls.filter(c=>measured(c,h)&&measured(index.get(c.parent),h));
  const delta=paired.map(c=>index.get(c.parent).checkpoints[h].pct-c.checkpoints[h].pct);
  score[h]={signals:stats(signals,h,now),controls:stats(controls,h,now),paired:paired.length,
   medianSpreadPoints:median(delta),outperformPct:delta.length?100*delta.filter(v=>v>0).length/delta.length:null};
 }
 function pathSummary(group){
  const seen=group.filter(e=>e.sampled);
  return {sampled:seen.length,unobserved:group.length-seen.length,plus20:seen.filter(e=>e.sampled.firstPlus20).length,
   minus20:seen.filter(e=>e.sampled.firstMinus20).length,medianMaxGainPct:median(seen.map(e=>e.sampled.maxGainPct)),
   medianPeakToTroughPct:median(seen.map(e=>e.sampled.peakToTroughPct))};
 }
 return {version:VERSION,asOf:now,scans:db.prepare('SELECT count(*) n FROM scans').get().n,
   signals:signals.length,controls:controls.length,unmatched:signals.length-controls.length,
   pilotFilesExcluded:db.prepare('SELECT count(*) n FROM pilot').get().n,
   sampledOnly:{signals:pathSummary(signals),controls:pathSummary(controls)},score,
   ...(detail?{records}:{})};
}
