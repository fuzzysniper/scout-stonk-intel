import test from 'node:test';
import assert from 'node:assert/strict';
import handler,{population,evaluate,rank} from '../private-preview/api/radar.js';
const now=Date.now(),mint='4fLuSiBTiMsJRmYqnY5sGuVsaDR7UwRt3cZTur4npump',pair='5Fw2fqJth1togMq25GtNSGXoaQtDEB7ARVduFomaw2H4';
const token={id:mint,mcap:350000,liquidity:19000,updatedAt:new Date(now).toISOString(),stats5m:{numTraders:12,buyVolume:1200,sellVolume:950}};
const p={baseToken:{address:mint,symbol:'sample'},chainId:'solana',pairAddress:pair,marketCap:340000,liquidity:{usd:12000},priceUsd:'0.002',priceChange:{m5:2,h1:10},volume:{m5:1000,h1:6500},pairCreatedAt:now-3600000,txns:{m5:{buys:7,sells:4},h1:{buys:50,sells:25}}};
test('deduplicate, prefer fresh exact mint, exclude stale or missing source times and future data',()=>{
 const old={...token,updatedAt:new Date(now-200000).toISOString()};
 assert.deepEqual(population([[old,token],[token]],now),{universe:1,qualified:[token],stale:0});
 for(const updatedAt of [old.updatedAt,new Date(now+120000).toISOString(),null])assert.equal(population([[{...token,updatedAt}]],now).qualified.length,0);
});
test('twofold pace passes at exact threshold, excludes missing sides and price or identity mismatch',()=>{
 const r=evaluate(token,[p],now);assert.equal(r.pace,2);assert.equal(r.net,250);assert.equal(r.misses.length,0);
 for(const patch of [{priceUsd:null},{baseToken:{address:pair}},{priceChange:{m5:12}},{liquidity:{usd:500}}])assert.equal(evaluate(token,[{...p,...patch}],now),null);
 assert.equal(evaluate({...token,stats5m:{buyVolume:2000,numTraders:10}},[p],now),null);
});
test('one failed rule stays separate, two failures excluded, top five deterministic',()=>{
 const hot=evaluate(token,[p],now);
 const close=evaluate(token,[{...p,priceChange:{m5:8.1,h1:25}}],now);
 const late=evaluate(token,[{...p,priceChange:{m5:8.1,h1:25.1}}],now);
 const r=rank([late,close,...Array.from({length:8},(_,i)=>({...hot,pace:i+2}))]);
 assert.equal(r.passed,8);assert.deepEqual(r.matches.map(x=>x.pace),[9,8,7,6,5]);assert.deepEqual(r.near,[close]);
});
test('preview guard and quote batch validation prior to any source calls',async t=>{
 const old=process.env.VERCEL_ENV;t.after(()=>old==null?delete process.env.VERCEL_ENV:process.env.VERCEL_ENV=old);
 const spy=t.mock.method(globalThis,'fetch',async()=>Response.json({pairs:[p,{...p,chainId:'other'}]}));
 async function run(url){
  let r;await handler({url,method:'GET',headers:{'x-scout':'inspect'}},{setHeader(){},end(body){r=[this.statusCode,JSON.parse(body)]}});return r;
 }
 process.env.VERCEL_ENV='production';assert.equal((await run('/'))[0],403);
 process.env.VERCEL_ENV='preview';
 for(const path of ['/?pairs=','/?bad=1','/?pairs='+pair+','+pair])assert.equal((await run(path))[0],400);
 assert.equal(spy.mock.callCount(),0);
 const [,q]=await run('/?pairs='+pair);assert.equal(q.quotes.length,1);assert.equal(q.quotes[0].mint,mint);
});
