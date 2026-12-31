
import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {createHash} from 'node:crypto';import {DatabaseSync} from 'node:sqlite';
import {classify,capture,followQuick,quickSummary} from '../vendor/quick.mjs';
import {measure} from '../vendor/flow.mjs';
import {composeCheck,poolFlow,eligibleCheck} from '../../private-preview/public/scout-mobile-c3/quick-adapter.mjs';
import {readPublicReport,createPrivateLog,summarize} from '../../private-preview/public/scout-mobile-c3/quick-tracking.mjs';
import {demoCheck,demoReport,QUICK_DEMO_TIME as T,DEMO_MINT as M,DEMO_PAIR as P} from '../../private-preview/public/scout-mobile-c3/quick-fixtures.mjs';
const input=()=>({id:M,dev:P,createdAt:new Date(T-7200000).toISOString(),updatedAt:new Date(T).toISOString(),liquidity:28000,mcap:175000,
 audit:{mintAuthorityDisabled:true,freezeAuthorityDisabled:true,botHoldersPercentage:21,topHoldersPercentage:20,bundlerStats:{holdingPct:7}},stats5m:{buyVolume:12000,sellVolume:9000,buyOrganicVolume:9000,sellOrganicVolume:4000}});
test('B325 original classify -> exact synthetic UI fixture, no duplicated scoring rules',()=>{
 const j=input(),d=classify(j,{txs:[{type:'buy',timestamp:j.createdAt,amount:5,traderAddress:P,asset:M,actionId:'SYNTHETIC'}]},T);
 assert.deepEqual(d,demoCheck().quickDecision);assert.equal(composeCheck(demoCheck(),T,{synthetic:true}).state,'watch');assert.match(composeCheck(demoCheck(),T,{synthetic:true}).reasons[0],/7% of supply in bundles/);
});
test('A current sparse projection cannot invent missing bot, bundle, authority or creator history',()=>{
 const i=demoCheck();delete i.quickDecision;
 i.intel={mint:M,source:'Jupiter',fetched:T,updatedAt:new Date(T).toISOString(),stale:false,windows:{m5:{buyUSD:12000,sellUSD:9000}},topHoldersPct:20};
 const v=composeCheck(i,T);assert.equal(v.state,'unknown');assert.equal(v.bot,'Unknown');assert.equal(v.bundle,'Unknown');assert.equal(v.creator,'Unknown');assert.ok(v.reasons.length<=3);
});
test('classification remains preliminary even with a B result; stale, wrong-mint and forged momentum fail closed',()=>{
 const i=demoCheck('momentum');assert.equal(composeCheck(i,T).status,'PRELIMINARY');
 for(const mutate of [x=>x.quickMint=P,x=>x.quickDecision.sourceAt=T-180001,x=>x.quickDecision.bot=101,x=>x.quickDecision.reason='active authority',x=>x.quickDecision.exit='unknown']){
  const x=demoCheck('momentum');mutate(x);assert.equal(composeCheck(x,T).state,'unknown');
 }
 assert.equal(composeCheck(demoCheck('pass'),T,{synthetic:true}).label,'Skip for now');
});
function flowRows(){
 return [{id:'old',attributes:{block_timestamp:new Date(T-300001).toISOString()}},
 ...[[M,100],[P,50],[M,-20]].map(([wallet,usd],i)=>({id:'swap'+i,attributes:{block_timestamp:new Date(T-10000-i).toISOString(),tx_from_address:wallet,volume_in_usd:Math.abs(usd),kind:usd>0?'buy':'sell',to_token_address:M,from_token_address:M,tx_hash:'1'.repeat(64)}}))];
}
test('real A measure -> consumer flow, removes largest net buyer including its sales',()=>{
 const a={...measure(flowRows(),M,P,T),hash:'a'.repeat(64)},v=poolFlow(a,M,P,T);assert.equal(v.status,'PRELIMINARY');assert.equal(v.net,130);assert.equal(v.without,50);
 assert.match(v.line,/largest indexed address/);assert.match(v.reason,/Token recipients are unverified/);assert.match(v.reason,/do not prove independent buyers/);
 for(const mutate of [x=>x.mint=P,x=>x.pair=M,x=>x.net=999,x=>x.without=999,x=>x.top=null,x=>x.buyers=99,x=>x.trades.push(x.trades[0]),x=>x.hash='not-a-hash',x=>x.latest--]){
  const x=structuredClone(a);mutate(x);assert.equal(poolFlow(x,M,P,T).status,'UNKNOWN');
 }
 assert.equal(poolFlow(a,M,P,T+180001).status,'UNKNOWN');
});
test('A truncation, anomaly, transfer and quiet data cannot be treated as covered swaps',()=>{
 for(const rows of [flowRows().slice(1),[{...flowRows()[1],attributes:{...flowRows()[1].attributes,kind:'transfer'}}],flowRows().map((r,i)=>i===1?{...r,attributes:{...r.attributes,is_anomalous:true}}:r)])assert.throws(()=>measure(rows,M,P,T));
});
test('B325 real SQLite capture -> follow -> quickSummary -> UI; exact expected observed fixture',async()=>{
 const db=new DatabaseSync(':memory:');db.exec('CREATE TABLE entries(scan,mint,pair,kind);CREATE TABLE audits(at,raw)');
 db.prepare('INSERT INTO entries VALUES(?,?,?,?)').run(T,M,P,'signal');let time=T,price=10;
 const clock=()=>time,quotes=async()=>({asOf:time,quotes:[{mint:M,pair:P,observedAt:time,priceUsd:price}]});
 await capture(db,T,quotes,async()=>demoCheck().quickDecision,clock);
 time=T+480000;price=15;await followQuick(db,quotes,clock);
 const report={version:'radar-pilot-1',asOf:time,run:{start:T,scans:1,errors:0},quick:quickSummary(db,time)};
 assert.deepEqual(report,demoReport());
 const adapted=readPublicReport(report,time);assert.equal(adapted.health.background,'UNCONFIRMED');assert.equal(summarize(adapted.rows,5).median,50);assert.equal(summarize(adapted.rows,1).missing,1);
 db.close();
});
test('public outcomes validate identity, post-decision baseline, exact boundaries and math',()=>{
 const bad=[x=>x.quick[0].mint=P,x=>x.quick.push(structuredClone(x.quick[0])),x=>x.quick[0].t=T-1,x=>x.quick[0].checks[1].at++,x=>x.quick[0].checks[1].pct=99,x=>x.quick[0].checks[1].key='other',x=>x.quick[0].checks[0].state='pending',x=>x.quick[0].checks.pop(),x=>x.quick[0].decision.version='quick/2'];
 for(const mutate of bad){const r=demoReport();mutate(r);assert.throws(()=>readPublicReport(r,T+480000));}
 assert.equal(readPublicReport(demoReport(),T+480000+180001).stale,true);
});
test('private eligible checks automatically record once without manufacturing a baseline or persistence',()=>{
 const log=createPrivateLog(),i=demoCheck();assert.equal(eligibleCheck(i,T),true);assert.equal(log.record(i,i.quickDecision,T),true);assert.equal(log.record(i,i.quickDecision,T+1),false);
 assert.equal(log.rows()[0].entry,null);assert.ok(log.rows()[0].checks.every(c=>c.state==='no baseline'));
 assert.equal(summarize(log.rows(),1).median,null);assert.equal(summarize(log.rows(),1).hitRate,null);assert.equal(summarize(log.rows(),1).missing,1);
 assert.equal(log.record({...i,mint:P},i.quickDecision,T),false);log.clear();assert.equal(log.rows().length,0);
});
test('hit denominator excludes missing and pending, zero return is observed but not a hit',()=>{
 const row=pct=>({checks:[{h:5,state:'seen',pct}]}),r=[row(0),row(10),{checks:[{h:5,state:'missed'}]},{checks:[{h:5,state:'pending'}]}];
 assert.deepEqual(summarize(r,5),{total:4,observed:2,positive:1,median:5,hitRate:50,missing:1,noBaseline:0,pending:1});
});
test('B and A reviewed bytes are immutable; browser classifier is the exact pure B prefix',()=>{
 const pins=JSON.parse(readFileSync(new URL('../pins.json',import.meta.url),'utf8'));
 for(const [key,file] of [['B','quick.mjs'],['A','flow.mjs']]){
  const raw=readFileSync(new URL('../vendor/'+file,import.meta.url));assert.equal(createHash('sha1').update('blob '+raw.length+'\0').update(raw).digest('hex'),pins[key].blob);
 }
 const source=readFileSync(new URL('../vendor/quick.mjs',import.meta.url),'utf8');
 assert.equal(readFileSync(new URL('../../private-preview/public/scout-mobile-c3/quick-classifier.mjs',import.meta.url),'utf8'),source.slice(0,source.indexOf('async function get')));
});
