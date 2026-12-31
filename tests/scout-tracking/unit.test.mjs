import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash,randomUUID} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {privateCodec} from '../../lib/scout-tracking/crypto.mjs';
import {ownerBoundary} from '../../lib/scout-tracking/owner.mjs';
import {privateHandler} from '../../lib/scout-tracking/http.mjs';
import {tick} from '../../lib/scout-tracking/worker.mjs';
import {runWorker} from '../../lib/scout-tracking/runner.mjs';
import {sourceTarget,sourceAdapter} from '../../lib/scout-tracking/sources.mjs';
import {databaseConfig,StrictTrackingClient} from '../../lib/scout-tracking/native.mjs';
import {decodeView,performance} from '../../lib/scout-tracking/performance.mjs';
import {newPairsView,aReceipt,A_HEAD} from '../../lib/scout-tracking/radar.mjs';
import {INSTALLATION,route} from '../../lib/scout-tracking/runtime.mjs';
import {M,P,Q,NOW,ORIGIN,codec,owner,pins,issuer,request,evidence,quote,asset,input} from './fixtures.mjs';
const hash='a'.repeat(64);
test('all API and worker entrypoints default OFF without auth, DB or source access',async()=>{
 assert.equal(INSTALLATION.storageEnabled,false);assert.equal(INSTALLATION.sourceEnabled,false);
 for(const k of ['check','tracking','health','performance','stop','newPairs'])assert.equal((await route(k)(request())).status,503);
 assert.deepEqual(await tick(),{status:'inactive',sourceGo:false});assert.equal((await runWorker()).status,'inactive');
});
test('random AEAD, owner/check/stage binding, tamper and wrong-key rejection; no mint plaintext',()=>{
 const id=randomUUID(),a=codec.seal(owner,id,'input',{mint:M}),b=codec.seal(owner,id,'input',{mint:M});
 assert.notEqual(a,b);assert(!a.includes(M));assert.deepEqual(codec.open(owner,id,'input',a),{mint:M});
 for(const args of [[owner,randomUUID(),'input',a],['0'.repeat(64),id,'input',a],[owner,id,'decision',a],[owner,id,'input','A'+a.slice(1)]])assert.throws(()=>codec.open(...args));
 assert.throws(()=>privateCodec(Buffer.alloc(32,18)).open(owner,id,'input',a));
});
test('genuine issuer capability is request-bound; owner, origin, expiry and untrusted headers fail closed',async()=>{
 const r=request(),o=ownerBoundary(issuer(),pins,()=>NOW),cap=await o.verify(r);assert(o.inspect(cap,r));assert.equal(o.inspect({},r),null);assert.equal(o.inspect(cap,request()),null);
 for(const change of [{ownerSubject:'other'},{journalOwnerId:'other'},{audience:'https://other.invalid'},{issuer:'other'},{expiresAt:NOW},{authenticatedAt:NOW+1},{expiresAt:NOW+900001}])assert.equal(await ownerBoundary(issuer(NOW,change),pins,()=>NOW).verify(request()),null);
 for(const h of [{'x-owner-id':'synthetic-owner'},{authorization:'Bearer synthetic'},{'sec-fetch-site':'cross-site'},{origin:'https://other.invalid'},{purpose:'prefetch'}])assert.equal(await o.verify(request('', 'GET',undefined,h)),null);
 assert.equal(await o.verify(new Request(ORIGIN+'/api/scout-tracking?mint='+M)),null);
});
test('ingestion rejects invalid CA, extra decision fields, wrong request IDs, excess body and missing intent',async()=>{
 let calls=0;const handler=privateHandler('check',{enabled:true,owner:ownerBoundary(issuer(),pins,()=>NOW),codec,stores:{ingest:{step:async()=>{calls++;throw Error('SYNTHETIC PRIVATE ERROR');}}}});
 const good={version:'scout-private-check/1',mint:M,requestId:randomUUID()};
 for(const bad of [{...good,mint:'bad'},{...good,decision:'MOMENTUM'},{...good,requestId:'retry'},{...good,mint:'a'.repeat(1000)}])assert.equal((await handler(request('','POST',bad))).status,400);
 assert.equal((await handler(request('','POST',good,{'x-scout-intent':'other'}))).status,403);assert.equal(calls,0);
 const response=await handler(request('','POST',good));assert.equal(response.status,503);assert(!(await response.text()).includes('PRIVATE'));assert.match(response.headers.get('cache-control'),/no-store/);
});
test('STOP authenticates, accepts no body, never calls source or reader',async()=>{
 let calls=0;const h=privateHandler('stop',{enabled:true,owner:ownerBoundary(issuer(),pins,()=>NOW),codec,stores:{stopper:{step:async op=>{assert.equal(op,'stop');calls++;return {status:'stopped'};}}}});
 assert.equal((await h(request('/stop','POST',{}, {'x-scout-intent':'STOP_PRIVATE_TRACKING'}))).status,400);
 assert.equal((await h(request('/stop','POST',undefined,{'x-scout-intent':'STOP_PRIVATE_TRACKING'}))).status,200);assert.equal(calls,1);
});
test('native DSN accepts only exact primary host, strict channel binding and isolated login',()=>{
 const host='ep-synthetic.c-6.us-east-2.aws.neon.tech',p={host,database:'neondb'},dsn=`postgresql://scout_tracking_reader_login:SYNTHETIC@${host}/neondb?sslmode=verify-full&channel_binding=require`;
 assert.equal(databaseConfig(dsn,p,'reader').enableChannelBinding,true);
 for(const d of [dsn.replace('require','prefer'),dsn.replace('verify-full','require'),dsn+'&options=evil',dsn.replace(host,host.replace('ep-synthetic','ep-synthetic-pooler')),dsn.replace('reader_login','worker_login')])assert.throws(()=>databaseConfig(d,p,'reader'));
});
test('fixed source targets have no arbitrary URLs, alternate chain or list injection',()=>{
 assert.equal(sourceTarget('quote',{mint:M,pool:P}).hostname,'api.dexscreener.com');assert.equal(sourceTarget('asset',{mint:M}).hostname,'datapi.jup.ag');
 for(const [k,v] of [['evil',{mint:M}],['quote',{mint:M,pool:P+','+Q}],['asset',{mint:'https://private.invalid'}],['creator',{mint:M,wallet:'bad'}]])assert.throws(()=>sourceTarget(k,v));
});
test('partial source failures stay attributable, zero stays zero, no fixture fallback and no retry',async()=>{
 const calls=[],get=async(k)=>{calls.push(k);return k==='asset'?{state:'ok',data:[{...asset(),stats1m:{numBuys:0,numSells:0,buyVolume:0,sellVolume:0},stats5m:{buyVolume:20,sellVolume:25}}],source:{provider:'jupiter',receivedAt:NOW,sourceAt:null,responseHash:hash}}:{state:'unavailable'};};
 const r=await sourceAdapter({read:get,clock:()=>NOW}).check(M,async()=>{});assert.deepEqual(calls,['asset','pools']);assert.equal(r.evidence.activity.m1.buys,0);assert.equal(r.evidence.activity.m5.netBuyingUsd,-5);assert.equal(r.evidence.activity.m5.organicBuyUsd,null);assert.equal(r.evidence.pool,null);assert.equal(r.evidence.sources.length,1);assert.deepEqual(r.evidence.warnings,['pools unavailable']);
 const unavailable=await sourceAdapter({read:async()=>({state:'unavailable'}),clock:()=>NOW}).check(M,async()=>{});assert.equal(unavailable.asset,null);assert.equal(unavailable.evidence.sources.length,0);
});
test('429 stops subsequent requests; missing successful pair is not invented zero or proven disappearance',async()=>{
 let calls=0;await assert.rejects(sourceAdapter({read:async()=>{calls++;return {state:'rate_limited'};}}).check(M,async()=>{}),/provider_rate_limit/);assert.equal(calls,1);
 const r=await sourceAdapter({read:async()=>({state:'ok',data:{pairs:[]},source:{provider:'dexscreener',receivedAt:NOW,sourceAt:null,responseHash:hash}}),clock:()=>NOW}).quote({mint:M,pool:P,quoteMint:Q},async()=>{});assert.equal(r.reason,'pair_not_reported');assert.equal(r.priceUsd,null);
});
test('worker commits original quick/1 decision before a separate same-pool baseline; no URLs logged',async()=>{
 const i=input(),log=[],j={id:1,check_id:i.id,kind:'decision',attempt:randomUUID(),fence:1};
 const store={step:async(op,x)=>{log.push(op);if(op==='claim')return {status:'claimed',job:j,owner,cost:3,payloads:[{kind:'input',sealed:i.sealed}]};if(op==='ticket')return {status:'ticket',expires:new Date(NOW+40000).toISOString()};if(op==='decision'){const d=codec.open(owner,i.id,'decision',x.sealed);assert.equal(d.classification,'WATCH');assert.equal(d.quickDecision.version,'quick/1');return {status:'committed'};}return {status:'purged'};}};
 const r=await tick({enabled:true,store,codec,clock:()=>NOW,source:{check:async(m,a)=>{assert.equal(m,M);await a();return {asset:asset(),evidence:evidence()};}}});assert.equal(r.status,'committed');assert.deepEqual(log,['purge','claim','ticket','decision']);
});
test('worker rejects future receipt, wrong pool, stale receipt, missing source, ticket denial; lost ack is uncertain',async()=>{
 for(const change of [{receivedAt:NOW+1},{pool:Q},{receivedAt:NOW-60001},{sourceAt:NOW+1}]){
 const i=input(),decision=codec.seal(owner,i.id,'decision',{evidence:evidence()}),j={id:1,check_id:i.id,kind:'1m',attempt:randomUUID(),fence:1,due:new Date(NOW-1).toISOString(),deadline:new Date(NOW+60000).toISOString()};let finished=0;
 const store={step:async(op)=>op==='claim'?{status:'claimed',owner,job:j,cost:1,payloads:[{kind:'input',sealed:i.sealed},{kind:'decision',sealed:decision}]}:op==='ticket'?{status:'ticket',expires:new Date(NOW+40000).toISOString()}:op==='fail'?{status:'failed'}:op==='finish'?(finished++,{status:'committed'}):{}};
 assert.equal((await tick({enabled:true,store,codec,clock:()=>NOW,source:{quote:async(_m,a)=>{await a();return {...quote(),...change};}}})).status,'failed');assert.equal(finished,0);
 }
 const statuses=[];assert.equal((await runWorker({enabled:true,backend:{tick:async()=>{throw Error('PRIVATE');}},observe:x=>statuses.push(x)})).status,'database_unavailable');assert.equal(JSON.stringify(statuses).includes('PRIVATE'),false);
});
test('bounded runner resumes acknowledged work only, stops uncertain, no automatic source retry',async()=>{
 const results=['idle','committed','uncertain'],events=[];let waits=0;const r=await runWorker({enabled:true,backend:{tick:async()=>({status:results.shift()})},maxTicks:5,pause:async()=>{waits++;},observe:x=>events.push(x)});
 assert.deepEqual(r,{status:'uncertain',ticks:3});assert.equal(waits,2);assert.equal(events.length,3);
});
test('sampled losses before gains, all multiples, liquidity deterioration, repeats and missing denominators',()=>{
 const id=randomUUID(),dm=NOW-86461000,iso=t=>new Date(t).toISOString(),row={id,owner,accepted_at:iso(dm-1),primary_sample:true,jobs:[],payloads:[],purged:false};
 const put=(kind,at,value)=>row.payloads.push({kind,at:iso(at),sealed:codec.seal(owner,id,kind,value)});
 put('input',dm,{mint:M});put('decision',dm,{classification:'WATCH',checkStatus:'completed',evidence:evidence(dm),reasons:[]});put('baseline',dm+1,{state:'observed',...quote(dm+1)});
 for(const [h,ms,p] of [['1m',60000,.5],['5m',300000,1.5],['15m',900000,2],['1h',3600000,3],['6h',21600000,5]]){row.jobs.push({kind:h,state:'done',due:iso(dm+ms),deadline:iso(dm+ms+60000)});put(h,dm+ms,{state:'observed',...quote(dm+ms),priceUsd:p,liquidityUsd:100});}
 row.jobs.push({kind:'24h',state:'pending',due:iso(dm+86400000),deadline:iso(dm+86460000)});
 const r=decodeView({status:'available',total:1,rows:[row]},owner,codec,NOW),x=r.observations[0];assert.equal(x.sampled.adversePct,-50);assert.equal(x.sampled.favorablePct,400);assert.equal(x.sampled.drawdownBeforeUpside,true);assert.equal(x.sampled.firstMultiplesMs[5],21600000);assert.equal(x.checkpoints['24h'].state,'missing');assert(x.sampled.liquidityChangePct<0);assert.equal(x.sampled.completeIntraperiodHigh,false);
 r.observations.push({...x,primary:false});const p=performance(r);assert.equal(p.primaryChecks,1);assert.equal(p.repeatedChecksExcluded,1);assert.equal(p.byClassification.WATCH['24h'].missing,1);assert.equal(p.executionNetReturns,null);
 assert.throws(()=>decodeView({status:'available',rows:[{...row,owner:'0'.repeat(64)}]},owner,codec,NOW));
});
test('unsuccessful/purged checks remain in denominators without invented zero returns or endless pending',()=>{
 const r=decodeView({status:'available',total:1,rows:[{id:randomUUID(),owner,accepted_at:new Date(NOW-1000).toISOString(),primary_sample:true,purged:true,payloads:[],jobs:[{kind:'decision',state:'failed'}]}]},owner,codec,NOW);
 assert.equal(r.observations[0].mint,null);assert.equal(r.observations[0].checkStatus,'failed');const p=performance(r);assert.equal(p.unsuccessfulChecks,1);assert.equal(p.byClassification['NO COMPLETED DECISION']['1m'].missing,1);assert.equal(p.byClassification['NO COMPLETED DECISION']['1m'].meanPct,null);
});
test('unpriced checkpoint preserves genuinely reported zero liquidity without a zero return',()=>{
 const i=input(),dm=NOW-60000,iso=t=>new Date(t).toISOString(),p=(kind,t,value)=>({kind,at:iso(t),sealed:codec.seal(owner,i.id,kind,value)});
 const row={id:i.id,owner,accepted_at:iso(dm),primary_sample:true,purged:false,payloads:[p('input',dm,{mint:M}),p('decision',dm,{classification:'WATCH',checkStatus:'completed',evidence:evidence(dm)}),p('baseline',dm+1,{state:'observed',...quote(dm+1)}),p('1m',NOW,{...quote(NOW),state:'unpriced',priceUsd:null,liquidityUsd:0,reason:'price_unavailable'})],jobs:[{kind:'1m',state:'done',due:iso(NOW),deadline:iso(NOW+60000)}]};
 const r=decodeView({status:'available',total:1,rows:[row]},owner,codec,NOW);assert.equal(r.observations[0].checkpoints['1m'].liquidityUsd,0);assert.equal(r.observations[0].checkpoints['1m'].returnPct,null);assert.equal(r.observations[0].checkpoints['1m'].state,'unpriced');assert.equal(performance(r).byClassification.WATCH['1m'].observed,0);
});
test('A adapter is exact #326 bytes; missing finalized evidence cannot invent purchase/ownership',()=>{
 assert.equal(createHash('sha256').update(readFileSync('lib/scout-tracking/pins/receipt326.mjs')).digest('hex'),'cfaf76c4111146957fd841209c1259f93c7a5df380d93fddd32875c726340bae');
 assert.throws(()=>aReceipt({tx:{},mint:M,pool:P,source:{receivedAt:NOW,responseHash:hash},implementationSha:A_HEAD,finality:'processed'}));
 const row=(holder,index,raw)=>({mint:M,owner:holder,accountIndex:index,uiTokenAmount:{amount:raw,decimals:6}});
 const tx={slot:1,transaction:{signatures:['5'.repeat(88)],message:{accountKeys:[{pubkey:Q,signer:true}]}},meta:{err:null,preTokenBalances:[row(P,1,'9007199254740995')],postTokenBalances:[row(P,1,'2'),row(Q,2,'9007199254740993')]}};
 const r=aReceipt({tx,mint:M,pool:P,source:{receivedAt:NOW,responseHash:hash},implementationSha:A_HEAD,finality:'finalized'});assert.equal(r.receipt.raw,'9007199254740993');assert.equal(r.meaning,'net token receipt, not purchase or ownership');
});
test('New Pairs projection is separate/unranked; zero minimum age, unknown fields and stale clocks stay visible',()=>{
 const row={pool:P,quoteMint:Q,launchBasis:null,marketCapUsd:20000,liquidityUsd:10000,buys5m:0,sells5m:null,warnings:[],source:{provider:'dexscreener',sourceAt:null,responseHash:hash}};
 const r={version:'new-pairs/1',mode:'public-research',asOf:NOW,health:{lastScan:NOW},matchedControls:{pairs:0},rows:[{mint:M,row,at:NOW-1,receiptAt:NOW-1,eligibility:'unknown',ageMs:0,state:'INSUFFICIENT EVIDENCE',reasons:['age unavailable']}]};
 const v=newPairsView(r,NOW);assert.equal(v.shortlist.length,1);assert.equal(v.ranked,false);assert.equal(v.shortlist[0].activity.m1,null);assert.equal(v.shortlist[0].activity.m5.buys,0);assert.equal(v.shortlist[0].sourceClockKnown,false);assert.throws(()=>newPairsView({...r,mode:'synthetic'},NOW));
 assert.throws(()=>newPairsView({...r,rows:Array(2501).fill(r.rows[0])},NOW));
});

test('idle native connection failure cannot emit an uncaught raw database exception',()=>{
 const host='ep-synthetic.c-6.us-east-2.aws.neon.tech',pins={host,database:'neondb'};
 const c=new StrictTrackingClient(databaseConfig(`postgresql://scout_tracking_reader_login:SYNTHETIC@${host}/neondb?sslmode=verify-full&channel_binding=require`,pins,'reader'));
 assert.doesNotThrow(()=>c.emit('error',Error('SYNTHETIC_PRIVATE_DATABASE_DETAIL')));
});
