import test from 'node:test';
import assert from 'node:assert/strict';
import handler,{discover} from '../private-preview/api/discover.js';
import {assess,candidates,evaluateDiscovery,rankDiscovery} from '../private-preview/lib/radar-v2.mjs';

const now=Date.now(),mint='4fLuSiBTiMsJRmYqnY5sGuVsaDR7UwRt3cZTur4npump',pair='5Fw2fqJth1togMq25GtNSGXoaQtDEB7ARVduFomaw2H4';
const iso=mins=>new Date(now-mins*60000).toISOString();
const token={id:mint,mcap:90000,liquidity:16000,createdAt:iso(90),updatedAt:iso(0),stats5m:{buyVolume:701,sellVolume:300,numTraders:12}};
const pool={chainId:'solana',pairAddress:pair,baseToken:{address:mint},marketCap:92000,liquidity:{usd:18000},priceUsd:'0.000092',pairCreatedAt:now-3600000,volume:{m5:1000,h1:6500},priceChange:{m5:4,h1:20},txns:{m5:{buys:8,sells:4},h1:{buys:20,sells:9}}};
const check=(t={},p={})=>evaluateDiscovery({...token,...t},[{...pool,...p}],now,['profiles']);

test('deduped independent sources retain every discovery path and enforce Solana',()=>{
 const c=candidates([{source:'recent',rows:[token,token]},{source:'profiles',rows:[{chainId:'eth',tokenAddress:pair},{chainId:'solana',tokenAddress:mint}]},{source:'newPools',rows:[{relationships:{base_token:{data:{type:'token',id:'solana_'+mint}}}}]}]);
 assert.deepEqual([...c],[[mint,['recent','profiles','newPools']]]);
 const d=assess(c,[token,{...token,updatedAt:iso(5)}],[pool],now,null);
 assert.equal(d.overlap,null);assert.equal(d.passed,1);assert.equal(d.matches[0].baselineEligible,false);
 assert.equal(assess(c,[token],[pool],now,new Set([mint])).overlap,1);
});
test('mature activity requires sufficient prior history, exact token, both sides and valid age',()=>{
 const r=check();assert.equal(r.mode,'Accumulation');assert.equal(r.pace,2);assert.equal(r.net,401);
 for(const t of [{updatedAt:iso(4)},{updatedAt:iso(-1)},{createdAt:null},{createdAt:iso(4)},{stats5m:{buyVolume:1000,numTraders:8}},{mcap:19999}])assert.equal(check(t),null);
 for(const p of [{chainId:'other'},{baseToken:{address:pair}},{pairCreatedAt:now-3599999},{txns:{}},{priceChange:{m5:5}},{volume:{m5:1000,h1:1099}},{liquidity:{usd:9999}}])assert.equal(check({},p),null);
});
test('age boundaries prevent assigning hourly measures to early candidates',()=>{
 const p={pairCreatedAt:now-300000,priceChange:{m5:4},volume:{m5:550}};
 const early=check({createdAt:iso(5)},p);
 assert.equal(early.mode,'Ignition');assert.equal(early.early,true);
 for(const k of ['pace','volume1h','change1h'])assert.equal(early[k],null);
 assert.equal(check({createdAt:iso(5)},{...p,pairCreatedAt:now-299999}),null);
 assert.equal(check({createdAt:iso(60)},p),null);
 assert.equal(check({createdAt:iso(60)}).early,false);
});
test('separate matches, single misses and extended moves',()=>{
 const extended=check({},{priceChange:{m5:21,h1:30}});
 const ignition=check({},{priceChange:{m5:12,h1:26}});
 const near=check({},{volume:{m5:999,h1:6500}});
 const d=rankDiscovery([extended,near,ignition]);
 assert.equal(d.passed,1);assert.equal(ignition.mode,'Ignition');assert.deepEqual(d.near,[near]);assert.deepEqual(d.extended,[extended]);
});
test('guard endpoint, limit network calls, survive partial feed loss and reject unrelated mints',async t=>{
 const env=process.env.VERCEL_ENV;t.after(()=>{if(env===undefined)delete process.env.VERCEL_ENV;else process.env.VERCEL_ENV=env});
 const spy=t.mock.method(globalThis,'fetch',async url=>{
  if(url.includes('recent?'))return Response.json([token,token]);
  if(url.includes('search?'))return Response.json([token,{...token,id:pair}]);
  if(url.includes('tokens/v1'))return Response.json([pool]);
  return new Response(null,{status:503});
 });
 const run=async url=>{let out;await handler({url,method:'GET',headers:{'x-scout':'inspect'}},{setHeader(){},end(body){out={code:this.statusCode,body:JSON.parse(body)}}});return out};
 process.env.VERCEL_ENV='production';assert.equal((await run('/')).code,403);
 process.env.VERCEL_ENV='preview';assert.equal((await run('/?q=foo')).code,400);assert.equal(spy.mock.callCount(),0);
 const result=await discover();assert.equal(spy.mock.callCount(),5);assert.equal(result.feeds.filter(x=>x.failed).length,2);
 assert.equal(result.universe,1);assert.equal(result.matches.length,1);assert.equal(result.missing,0);
 spy.mock.mockImplementation(async()=>{throw Error()});assert.equal((await run('/')).code,503);
});
