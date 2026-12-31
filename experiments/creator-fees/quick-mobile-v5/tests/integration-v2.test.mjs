
import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {createHash} from 'node:crypto';
import {demo,row,scan,T,identity} from '../vendor/new-pairs/fixtures.mjs';
import {open,ingest,stop} from '../vendor/new-pairs/journal.mjs';
import {report} from '../vendor/new-pairs/report.mjs';
import {readNewPairsReport,newPairItem} from '../../private-preview/public/scout-mobile-c3/new-pairs-adapter.mjs';
import {displayRows,filterTracking,trackingContent} from '../../private-preview/public/scout-mobile-c3/tracking-view.mjs';
import {PRIVATE_UI,createPrivateChecks,trackingLabel,radarPreference} from '../../private-preview/public/scout-mobile-c3/private-checks.mjs';
const mint=identity(1),tick=()=>new Promise(r=>setTimeout(r,0));
test('real #328 SQLite journal -> report -> consumer, sampled drawdown and matched controls',()=>{
 const db=demo(),raw=report(db,T+86460001),r=readNewPairsReport(raw,raw.asOf);assert.equal(r.genuineSampleCount,0);assert.equal(r.rows.length,8);
 const d=r.rows.find(x=>x.mint===mint);assert.ok(Math.abs(d.sampled.maxGainPct-220)<1e-10);assert.equal(d.sampled.peakToTroughPct,-75);assert.equal(d.outcomes['24h'].pct,100*(0.8-1));
 const cards=displayRows({newReport:r,cohort:'public',now:r.asOf});assert.equal(cards.length,8);assert.equal(cards[0].checks.length,6);assert.equal(cards[0].sample.peakToTroughPct,-75);
 assert.match(trackingContent({newReport:r,cohort:'performance',now:r.asOf,synthetic:true}),/Reported matched controls/);db.close();
});
test('wrong rules, promoted conviction, mismatched amounts, duplicate population and private contamination fail closed',()=>{
 const db=demo(),raw=report(db,T+86460001);
 for(const mutate of [r=>r.ruleHash='a'.repeat(64),r=>r.rows[0].state='CONVICTION CANDIDATE',r=>r.rows[0].outcomes['1m'].pct=777,r=>r.rows[0].sampled.maxGainPct=777,r=>r.rows.push(r.rows[0]),r=>r.rows[0].row.origin='private',r=>r.performance.WATCH['1m'].observed++,r=>r.rows[0].outcomes['1m'].sourceAt=T-1,r=>r.rows[0].baselineUsd=0]){
  const r=structuredClone(raw);mutate(r);assert.throws(()=>readNewPairsReport(r,r.asOf));
 }db.close();
});
test('fresh report has exact mint, five-card selection can retain unknowns; STOP and stale never imply active collection',()=>{
 const db=open(':memory:',{id:'integration',mode:'synthetic'});ingest(db,scan([row(1),row(2,{launchAt:null,launchBasis:null})]),T);
 stop(db,T+1,'test');const raw=report(db,T+1),r=readNewPairsReport(raw,T+180002);assert.equal(r.stale,true);assert.equal(r.health.stopped,true);assert.equal(r.health.background,'unconfirmed');
 assert.equal(newPairItem(r.rows[0],r).mint,mint);assert.match(trackingContent({newReport:r,cohort:'public',now:T+180002}),/collection stopped/);db.close();
});
test('sort/filter does not rewrite original cohorts or unknown observations',()=>{
 const db=demo(),r=readNewPairsReport(report(db,T+86460001),T+86460001),rows=displayRows({newReport:r,cohort:'public',now:r.asOf});
 assert.equal(filterTracking(rows,{family:'second'},r.asOf).length,0);assert.ok(filterTracking(rows,{classification:'Not enough evidence yet'},r.asOf).length>0);assert.equal(rows.length,8);db.close();
});
test('real #328 producer bytes and browser rule/metrics slices are pinned unchanged',()=>{
 const root=new URL('../vendor/new-pairs/',import.meta.url),pins=JSON.parse(readFileSync(new URL('../pins-new-pairs.json',import.meta.url)));
 for(const [name,sha] of Object.entries(pins.files)){const b=readFileSync(new URL(name,root));assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),sha);}
 const source=readFileSync(new URL('contract.mjs',root),'utf8'),rule=source.slice(source.indexOf('export const VERSION'),source.indexOf('export const canonical'));
 const policy=(new Function(rule.replaceAll('export ','')+'return POLICY;'))();
 const canonical=JSON.stringify(policy,(_k,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v);
 const hash=createHash('sha256').update(canonical).digest('hex');
 assert.equal(readFileSync(new URL('../../private-preview/public/scout-mobile-c3/new-pairs-contract.mjs',import.meta.url),'utf8'),rule+"export const RULE_HASH='"+hash+"';\n"+source.slice(source.indexOf('export const instant'),source.indexOf('// Narrow public adapter')));
 const metrics=readFileSync(new URL('report.mjs',root),'utf8').split('export function report')[0].replace("import {stopped} from './journal.mjs';\n",'').replace("import {VERSION,HORIZONS,STATES,POLICY,RULE_HASH} from './contract.mjs';","import {HORIZONS,POLICY} from './new-pairs-contract.mjs';").replace('function stats(','export function stats(').replace('function sampled(','export function sampled(');
 assert.equal(readFileSync(new URL('../../private-preview/public/scout-mobile-c3/new-pairs-metrics.mjs',import.meta.url),'utf8'),metrics);
});
const makeAck=(request,extra={})=>({checkId:request.checkId,mint:request.mint,contractVersion:'SYNTHETIC-TEST/1',receiptId:'SYNTHETIC-RECEIPT',durable:true,savedAt:T,...extra});
test('every explicit valid check is attempted even when no market evidence exists; missing B port stays unavailable',async()=>{
 const c=createPrivateChecks({clock:()=>T,id:()=> 'one'});const id=c.begin(mint);await tick();assert.equal(c.get(id).status,'unavailable');assert.equal(trackingLabel(c.get(id)),'Tracking unavailable — retry');assert.throws(()=>c.begin('not-a-mint'));assert.equal(c.rows().length,1);
});
test('saving is not confirmed until exact durable ack; late other-mint ack cannot contaminate a new check',async()=>{
 const waiting=[],port={uiVersion:PRIVATE_UI,contractVersion:'SYNTHETIC-TEST/1',save:r=>new Promise(resolve=>waiting.push({r,resolve}))};let id=0;
 const c=createPrivateChecks({port,clock:()=>T,id:()=>String(++id)}),a=c.begin(mint),b=c.begin(identity(2));
 assert.equal(c.get(a).status,'saving');waiting[1].resolve(makeAck(waiting[1].r));await tick();assert.equal(c.get(b).status,'confirmed');assert.equal(c.get(a).status,'saving');
 waiting[0].resolve(makeAck(waiting[0].r,{mint:identity(2)}));await tick();assert.equal(c.get(a).status,'unavailable');assert.equal(c.get(b).mint,identity(2));
});
test('failed, non-durable, mismatched, future and wrong-version receipts never confirm; retry keeps identity',async()=>{
 for(const extra of [{durable:false},{mint:identity(2)},{checkId:'other'},{savedAt:T+16000},{contractVersion:'other'}, {receiptId:null}]){
  const seen=[],port={uiVersion:PRIVATE_UI,contractVersion:'SYNTHETIC-TEST/1',save:async r=>{seen.push(r.checkId);return makeAck(r,extra);}};
  const c=createPrivateChecks({port,clock:()=>T,id:()=> 'fixed'}),id=c.begin(mint);await tick();assert.equal(c.get(id).status,'unavailable');c.retry(id);await tick();assert.deepEqual(seen,['fixed','fixed']);
 }
});
test('uncertain timeout and Clear preserve fail-closed status with no automatic retry',async()=>{
 let calls=0,resolve;const port={uiVersion:PRIVATE_UI,contractVersion:'SYNTHETIC-TEST/1',save:r=>{calls++;return new Promise(done=>resolve=()=>done(makeAck(r)));}};
 const c=createPrivateChecks({port,clock:()=>T,id:()=> 'timeout',timeoutMs:5}),id=c.begin(mint);await new Promise(r=>setTimeout(r,10));assert.equal(c.get(id).status,'unavailable');resolve();await tick();assert.equal(calls,1);assert.equal(c.get(id).status,'unavailable');c.clear();assert.equal(c.rows().length,0);
});
test('preference stores only an enumerated mode, never a mint; denied storage is harmless',()=>{
 const map=new Map(),storage={getItem:k=>map.get(k),setItem:(k,v)=>map.set(k,v)},p=radarPreference(storage);
 assert.equal(p.read(),'new');p.write('second');assert.equal(p.read(),'second');p.write(mint);assert.deepEqual([...map],[['scout.radar.mode.v1','second']]);assert.equal(radarPreference(null).read(),'new');
});
