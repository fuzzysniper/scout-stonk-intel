import test from 'node:test';
import assert from 'node:assert/strict';
import {createWaveHandler} from '../../private-preview/api/wave.js';
import {demoWave} from '../../private-preview/public/scout-v4/wave-fixtures.mjs';
import {demoScan,DEMO_TIME} from '../../private-preview/public/scout-v4/fixtures.mjs';
const mint=demoScan().matches[0].mint,other=demoScan().matches[1].mint;
const env={VERCEL_ENV:'preview',VERCEL_URL:'scout-isolated-test.vercel.app'};
function req(changes={}){return {method:'GET',url:'/api/wave?mint='+mint,headers:{host:env.VERCEL_URL,'x-scout':'inspect',origin:'https://'+env.VERCEL_URL,'sec-fetch-site':'same-origin'},...changes};}
async function invoke(handler,request=req()){
 const headers={};let body;const res={statusCode:0,setHeader:(k,v)=>headers[k]=v,end:s=>body=JSON.parse(s)};
 await handler(request,res);return {status:res.statusCode,body,headers};
}
// SYNTHETIC wire inputs, no A/B analytics substitution represented as real integration.
function modules(alter=()=>{}){
 const p=demoWave(mint);alter(p);
 return [{collectWave:async args=>{assert.equal(args.mint,mint);assert.equal(args.now,DEMO_TIME);return p.snapshot;}},
 {evaluateWave:(snapshot,history)=>{assert.equal(snapshot,p.snapshot);assert.deepEqual(history,[]);return p.evaluation;}}];
}
test('exact preview, method, host, origin and custom-header denials precede module loading',async()=>{
 let imports=0;const handler=createWaveHandler({env,load:async()=>{imports++;return modules();},clock:()=>DEMO_TIME});
 const requests=[req({method:'POST'}),req({headers:{...req().headers,host:'other.vercel.app'}}),req({headers:{...req().headers,origin:'https://evil.example'}}),req({headers:{...req().headers,'x-scout':undefined}}),req({headers:{...req().headers,'sec-fetch-site':'cross-site'}})];
 for(const r of requests)assert.equal((await invoke(handler,r)).status,403);
 for(const e of [{...env,VERCEL_ENV:'production'},{...env,VERCEL_URL:undefined},{...env,VERCEL_URL:'localhost'}])assert.equal((await invoke(createWaveHandler({env:e,load:async()=>{imports++;return modules();}}))).status,403);
 assert.equal(imports,0);
});
test('query/body identity denials happen before loading; arbitrary valid CA has no discovery threshold',async()=>{
 let imports=0;const handler=createWaveHandler({env,load:async()=>{imports++;return modules();},clock:()=>DEMO_TIME});
 for(const url of ['/api/wave','/api/wave?mint=x','/api/wave?mint='+mint+'&mint='+mint,'/api/wave?mint='+mint+'&history=fake']){
  assert.equal((await invoke(handler,req({url}))).status,400);
 }
 assert.equal((await invoke(handler,req({headers:{...req().headers,'content-length':'4'}}))).status,400);
 assert.equal(imports,0);const ok=await invoke(handler);assert.equal(ok.status,200);assert.equal(ok.body.mint,mint);
 assert.equal(ok.body.mode,'public');assert.equal(ok.headers['Cache-Control'],'private, no-store');
});
test('missing actual modules fail visibly with no illustrative fallback',async()=>{
 const handler=createWaveHandler({env,clock:()=>DEMO_TIME});
 const result=await invoke(handler);assert.equal(result.status,503);assert.match(result.body.error,/integration unavailable/);assert.equal(result.body.snapshot,undefined);
});
test('wrong source/scorer mint, future time, synthetic marker and oversized result fail closed',async()=>{
 for(const alter of [p=>p.snapshot.mint=other,p=>p.evaluation.mint=other,p=>p.snapshot.asOf=DEMO_TIME+16000,p=>p.snapshot.synthetic=true,p=>p.evaluation.synthetic=true,p=>p.evaluation.state='UNREVIEWED',p=>delete p.evaluation.findings,p=>p.evaluation.extra='x'.repeat(1048576)]){
  const r=await invoke(createWaveHandler({env,clock:()=>DEMO_TIME,load:async()=>modules(alter)}));assert.equal(r.status,503);assert.equal(r.body.snapshot,undefined);
 }
});
test('timeout retains underlying capacity; no retry or source amplification',async()=>{
 let calls=0,finish;const load=async()=>[{collectWave:()=>{calls++;return new Promise(resolve=>finish=resolve);}},{evaluateWave:()=>({})}];
 const handler=createWaveHandler({env,clock:()=>DEMO_TIME,load,deadlineMs:5});
 assert.equal((await invoke(handler)).status,503);assert.equal((await invoke(handler)).status,429);assert.equal(calls,1);finish(demoWave(mint).snapshot);
});
test('provider errors are sanitized; no request body, secrets or diagnostic stack in response',async()=>{
 const result=await invoke(createWaveHandler({env,clock:()=>DEMO_TIME,load:async()=>{throw Error('sensitive internal detail');}}));
 assert.equal(result.status,503);assert.doesNotMatch(JSON.stringify(result.body),/sensitive|stack/);
});
