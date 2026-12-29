// Actual local elapsed time, exclusively SYNTHETIC transport. No upstream performance claim.
import { performance } from 'node:perf_hooks';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { createService } from '../engine.mjs';
import { createApi, previewConfig } from '../api.mjs';
import { fakeFetch, FREENET, TIME, environment, request } from './fixtures.mjs';
const samples={cold:[],warm:[],http:[]};let reads=0;
function summary(xs){const x=[...xs].sort((a,b)=>a-b);return {n:x.length,minMs:x[0],medianMs:x[Math.floor(x.length/2)],p95Ms:x[Math.ceil(.95*x.length)-1],maxMs:x.at(-1)};}
for(let i=0;i<50;i++){
 const f=fakeFetch(),s=createService({fetchImpl:f.fn,now:()=>TIME,admit:async()=>true});
 let start=performance.now();await s.lookup(FREENET);samples.cold.push(performance.now()-start);
 start=performance.now();await s.lookup(FREENET);samples.warm.push(performance.now()-start);reads+=f.calls.length;
}
// Real loopback HTTP, synthetic upstream and authorization only; no public preview.
const server=createServer(async(req,res)=>{
 const f=fakeFetch(),api=createApi({service:createService({fetchImpl:f.fn,now:()=>TIME,admit:async()=>true}),config:previewConfig(environment()),now:()=>TIME});
 const result=await api(request());reads+=f.calls.length;res.writeHead(result.status,Object.fromEntries(result.headers));res.end(await result.text());
});
server.listen(0,'127.0.0.1');await once(server,'listening');
try{
 for(let i=0;i<20;i++){const start=performance.now();const r=await fetch('http://127.0.0.1:'+server.address().port+'/api/creator-fees');const body=await r.json();if(r.status!==200||body.data.blockchain.slot!==123456)throw Error('SYNTHETIC_HTTP_FAILED');samples.http.push(performance.now()-start);}
}finally{server.close();await once(server,'close');}
console.log(JSON.stringify({kind:'SYNTHETIC_LOCAL_ONLY',node:process.version,genuineLookupSamples:0,actualProviderCalls:0,
 syntheticProviderReads:reads,cold:summary(samples.cold),warm:summary(samples.warm),loopbackHttp:summary(samples.http),
 limitations:['No WAN, Vercel cold start, real authentication, real rate service or provider latency included','Not a hosted capacity/load test']},null,2));
