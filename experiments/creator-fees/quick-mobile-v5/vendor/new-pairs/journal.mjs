import {DatabaseSync} from 'node:sqlite';
import {VERSION,RULE_HASH,HORIZONS,POLICY,canonical,digest,check,instant,positive,validate,classify} from './contract.mjs';

export function open(path,{id,mode}={}){
  const db=new DatabaseSync(path);
  db.exec(`PRAGMA busy_timeout=5000;PRAGMA foreign_keys=ON;PRAGMA synchronous=FULL;
    CREATE TABLE IF NOT EXISTS config(id TEXT PRIMARY KEY,mode TEXT NOT NULL,version TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS scans(at INTEGER PRIMARY KEY,hash TEXT NOT NULL,raw TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS decisions(mint TEXT PRIMARY KEY,scan INTEGER REFERENCES scans(at),pool TEXT NOT NULL,at INTEGER NOT NULL,raw TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS controls(signal TEXT PRIMARY KEY REFERENCES decisions(mint),control TEXT UNIQUE REFERENCES decisions(mint));
    CREATE TABLE IF NOT EXISTS outcomes(mint TEXT REFERENCES decisions(mint),h TEXT,due INTEGER,state TEXT NOT NULL,raw TEXT NOT NULL,PRIMARY KEY(mint,h));
    CREATE TABLE IF NOT EXISTS events(seq INTEGER PRIMARY KEY,at INTEGER NOT NULL,kind TEXT NOT NULL,raw TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS claims(id TEXT PRIMARY KEY,at INTEGER NOT NULL,expires INTEGER NOT NULL,raw TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS finishes(id TEXT PRIMARY KEY REFERENCES claims(id),at INTEGER NOT NULL,raw TEXT NOT NULL);`);
  for(const table of ['config','scans','decisions','controls','outcomes','events','claims','finishes'])for(const op of ['UPDATE','DELETE'])db.exec(`CREATE TRIGGER IF NOT EXISTS ${table}_${op} BEFORE ${op} ON ${table} BEGIN SELECT RAISE(ABORT,'immutable');END;`);
  if(!db.prepare('SELECT 1 FROM config').get()){
    check(typeof id==='string'&&/^[a-z0-9-]{1,60}$/.test(id)&&['synthetic','public-research'].includes(mode),'explicit new journal identity required');
    db.prepare('INSERT INTO config VALUES(?,?,?)').run(id,mode,VERSION);
  }
  const c=db.prepare('SELECT * FROM config').get();
  check(c.version===VERSION&&(!id||c.id===id)&&(!mode||c.mode===mode),'journal identity mismatch');
  return db;
}
export function atomic(db,fn){db.exec('BEGIN IMMEDIATE');try{const r=fn();db.exec('COMMIT');return r;}catch(e){db.exec('ROLLBACK');throw e;}}
const event=(db,at,kind,raw={})=>db.prepare('INSERT INTO events(at,kind,raw) VALUES(?,?,?)').run(at,kind,canonical(raw));
export const stopped=db=>!!db.prepare("SELECT 1 FROM events WHERE kind='stop' LIMIT 1").get();
export const stop=(db,at,reason)=>atomic(db,()=>event(db,at,'stop',{reason}));
function clock(db,at){
  check(instant(at),'clock');
  const last=db.prepare('SELECT max(at) at FROM events').get().at??0;
  if(at<last){event(db,last,'stop',{reason:'clock rollback'});return false;}
  return !stopped(db);
}
export function ingest(db,scan,now,withinTransaction=false){
  const operation=()=>{
    if(!clock(db,now))return {stopped:true,added:0};
    check(scan?.version===VERSION&&scan.origin===db.prepare('SELECT mode FROM config').get().mode,'lane');
    check(instant(scan.at)&&scan.at<=now&&now-scan.at<=30_000,'scan clock');
    check(Array.isArray(scan.rows)&&scan.rows.length<=POLICY.maxRows,'scan bound');
    check(scan.coverage==='partial'&&Number.isSafeInteger(scan.rejected)&&scan.rejected>=0,'coverage');
    const hash=digest(scan),old=db.prepare('SELECT hash FROM scans WHERE at=?').get(scan.at);
    if(old){check(hash===old.hash,'conflicting scan');return {duplicate:true,added:0};}
    const last=db.prepare('SELECT max(at) at FROM scans').get().at;
    check(!last||scan.at>last,'out of order');
    for(const r of scan.rows)validate(r,scan.at,scan.origin);
    db.prepare('INSERT INTO scans VALUES(?,?,?)').run(scan.at,hash,canonical(scan));
    // Freeze every mint, including ineligible/unknown/multi-pool rows. No price/liquidity-based pool selection.
    const grouped=new Map();for(const r of scan.rows){const g=grouped.get(r.mint)||[];g.push(r);grouped.set(r.mint,g);}
    const added=[];
    for(const [mint,rows] of [...grouped].sort(([a],[b])=>a.localeCompare(b))){
      if(db.prepare('SELECT 1 FROM decisions WHERE mint=?').get(mint))continue;
      rows.sort((a,b)=>a.pool.localeCompare(b.pool));const row=rows[0],decision=classify(row,now);
      const ambiguous=new Set(rows.map(canonical)).size>1;
      if(ambiguous){decision.state='INSUFFICIENT EVIDENCE';decision.reasons.push('Conflicting or multiple first pools; baseline withheld');}
      const baseline=!ambiguous&&positive(row.priceUsd)&&now-row.receivedAt<=30000&&
        (row.source.sourceAt===null||now-row.source.sourceAt<=180000)?row.priceUsd:null;
      const raw={...decision,row,at:now,receiptAt:row.receivedAt,baselineUsd:baseline,
        baselineKind:baseline===null?'unavailable':'source-reported spot, not executable',firstReceiptHash:digest(rows),alternatives:rows.length,
        priorMove:'unknown; no pre-discovery path',executionCost:null};
      db.prepare('INSERT INTO decisions VALUES(?,?,?,?,?)').run(mint,scan.at,row.pool,now,canonical(raw));added.push(raw);
    }
    const signals=added.filter(r=>r.state==='QUICK FLIP CANDIDATE');
    const controls=added.filter(r=>r.eligibility==='eligible'&&r.state==='WATCH');
    const distance=(a,b)=>Math.abs(a.ageMs-b.ageMs)/3_600_000+Math.abs(Math.log(a.row.marketCapUsd/b.row.marketCapUsd))+Math.abs(Math.log((a.row.liquidityUsd+1)/(b.row.liquidityUsd+1)));
    for(const s of signals){
      const candidates=controls.filter(c=>c.row.stage===s.row.stage&&c.row.quoteMint===s.row.quoteMint&&!db.prepare('SELECT 1 FROM controls WHERE control=?').get(c.row.mint));
      candidates.sort((a,b)=>distance(s,a)-distance(s,b)||a.row.mint.localeCompare(b.row.mint));
      if(candidates[0])db.prepare('INSERT INTO controls VALUES(?,?)').run(s.row.mint,candidates[0].row.mint);
    }
    event(db,now,'scan',{hash,added:added.length,rejected:scan.rejected});
    return {added:added.length};
  };
  return withinTransaction?operation():atomic(db,operation);
}
function tasks(db,now){
  const out=[];
  for(const d of db.prepare('SELECT * FROM decisions ORDER BY mint').all())for(const [h,ms] of Object.entries(HORIZONS)){
    if(d.at+ms<=now&&!db.prepare('SELECT 1 FROM outcomes WHERE mint=? AND h=?').get(d.mint,h))out.push({mint:d.mint,pool:d.pool,h,due:d.at+ms,decision:JSON.parse(d.raw)});
  }
  return out;
}
function finishOutcome(db,t,state,raw){db.prepare('INSERT OR IGNORE INTO outcomes VALUES(?,?,?,?,?)').run(t.mint,t.h,t.due,state,canonical(raw));}
export function expire(db,now){
  return atomic(db,()=>{
    if(!clock(db,now))return {stopped:true};let missed=0;
    for(const t of tasks(db,now))if(now>t.due+POLICY.graceMs){finishOutcome(db,t,'missing',{reason:'No in-window receipt; not an observed zero or failed exit'});missed++;}
    event(db,now,'expiry',{missed});return {missed};
  });
}
// Claim commits BEFORE any I/O. An unfinished attempt is uncertain and never retried.
export function claim(db,id,now,{limit=120,interval=2000}={}){
  return atomic(db,()=>{
    check(typeof id==='string'&&/^[a-z0-9:/-]{1,160}$/.test(id),'attempt identity');
    check(Number.isSafeInteger(limit)&&limit>0&&limit<=120&&Number.isSafeInteger(interval)&&interval>=2000,'hard budget');
    if(!clock(db,now))return {state:'stopped'};
    if(db.prepare('SELECT 1 FROM claims WHERE id=?').get(id))return {state:'already-attempted'};
    const pending=db.prepare('SELECT c.* FROM claims c LEFT JOIN finishes f ON c.id=f.id WHERE f.id IS NULL ORDER BY c.at DESC').all();
    if(pending.length)return {state:now>pending[0].expires?'uncertain':'busy'};
    const last=db.prepare('SELECT max(at) at FROM claims').get().at;
    if(last&&now-last<interval)return {state:'rate-limited'};
    const cooldown=db.prepare("SELECT raw FROM events WHERE kind='cooldown' ORDER BY seq DESC LIMIT 1").get();
    if(cooldown&&now<JSON.parse(cooldown.raw).until)return {state:'rate-limited'};
    if(db.prepare('SELECT count(*) n FROM claims WHERE at>=?').get(now-86_400_000).n>=limit)return {state:'budget-exhausted'};
    db.prepare('INSERT INTO claims VALUES(?,?,?,?)').run(id,now,now+12_000,canonical({limit,interval}));
    event(db,now,'claim',{id});return {state:'reserved',id};
  });
}
export function complete(db,id,result,now,{discovery=false}={}){
  return atomic(db,()=>{
    if(!clock(db,now))return {state:'stopped'};
    const c=db.prepare('SELECT * FROM claims WHERE id=?').get(id);
    check(c&&!db.prepare('SELECT 1 FROM finishes WHERE id=?').get(id),'claim');
    if(now>c.expires){event(db,now,'uncertain',{id});return {state:'uncertain'};}
    const valid=result&&['ok','unavailable','rate-limited'].includes(result.state);
    check(valid,'result');
    if(result.state==='rate-limited')event(db,now,'cooldown',{until:now+Math.max(60_000,Math.min(86_400_000,result.retryAfterMs||60_000))});
    const data=result.state==='ok'?result.rows:[];check(Array.isArray(data)&&data.length<=200,'result bounds');
    for(const row of data)validate(row,now,db.prepare('SELECT mode FROM config').get().mode);
    if(discovery&&result.state==='ok')ingest(db,{version:VERSION,origin:db.prepare('SELECT mode FROM config').get().mode,
      at:result.at,coverage:'partial',rejected:result.rejected??0,rows:data},now,true);
    let recorded=0;
    for(const t of tasks(db,now)){
      if(now>t.due+POLICY.graceMs)continue;
      const rows=data.filter(q=>q.mint===t.mint&&q.pool===t.pool&&q.quoteMint===t.decision.row.quoteMint&&q.receivedAt>=t.due&&q.receivedAt<=t.due+POLICY.graceMs&&
        now-q.receivedAt<=30000&&(q.source.sourceAt===null||q.source.sourceAt>=t.due));
      if(!rows.length)continue;
      if(new Set(rows.map(canonical)).size!==1){finishOutcome(db,t,'conflict',{reason:'Conflicting same-pool receipts'});continue;}
      const q=rows[0];
      if(!positive(q.priceUsd)||t.decision.baselineUsd===null){finishOutcome(db,t,'unpriced',{reason:'No usable baseline or price',row:q});continue;}
      const pct=100*(q.priceUsd/t.decision.baselineUsd-1);
      if(!Number.isFinite(pct)){finishOutcome(db,t,'unpriced',{reason:'Nonfinite return'});continue;}
      finishOutcome(db,t,'observed',{receiptAt:q.receivedAt,sourceAt:q.source.sourceAt,priceUsd:q.priceUsd,pct,liquidityUsd:q.liquidityUsd,responseHash:q.source.responseHash,executionNetPct:null});recorded++;
    }
    db.prepare('INSERT INTO finishes VALUES(?,?,?)').run(id,now,canonical({state:result.state,recorded}));
    event(db,now,'finish',{id,state:result.state,recorded});return {state:'complete',recorded};
  });
}
export function duePools(db,now){return [...new Set(tasks(db,now).filter(t=>now<=t.due+POLICY.graceMs).map(t=>t.pool))].sort();}
export function integrity(db){
  check(db.prepare('PRAGMA quick_check').get().quick_check==='ok','database corruption');
  const tables=['config','scans','decisions','controls','outcomes','events','claims','finishes'];
  const content=Object.fromEntries(tables.map(t=>[t,db.prepare(`SELECT * FROM ${t} ORDER BY rowid`).all()]));
  const c=content.config[0];return {version:VERSION,ruleHash:RULE_HASH,id:c.id,mode:c.mode,sequence:content.events.length,contentHash:digest(content),stopped:stopped(db)};
}
