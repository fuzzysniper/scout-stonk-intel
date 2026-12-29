import assert from 'node:assert/strict';
import test from 'node:test';
import candles,{selectCandles} from '../private-preview/api/candles.js';

const mint='CN7oLbk8j6ANdbZ2yoTC9w2BPU74r11jhkZimka6DtUQ',pair='5Fw2fqJth1togMq25GtNSGXoaQtDEB7ARVduFomaw2H4';
const end=Date.UTC(2026,11,29,17,12);
function bars(count=60){
 return Array.from({length:count},(_,i)=>[end/1000-60*(i+1),1,1,1,1,i<5?12:4]);
}
function fixture(rows=bars()){
 return {meta:{base:{address:mint}},data:{attributes:{ohlcv_list:rows}}};
}
const select=rows=>selectCandles(fixture(rows),mint,pair,end+3000);

test('closed 1m, 5m, 15m and hour with nonoverlapping baseline and no forming minute',()=>{
 const rows=bars().reverse();
 rows.push([end/1000,1,1,1,1,100000]);
 const d=select(rows);
 assert.deepEqual(d.volume,{m1:12,m5:60,m15:100,h1:280});
 assert.equal(d.asOf,end);assert.equal(d.pace,3);assert.equal(d.paceReason,null);
});
test('closed zero and missing candles are different; gaps break longer windows only',()=>{
 const rows=bars();rows[0][5]=0;rows.splice(9,1);
 const d=select(rows);
 assert.deepEqual(d.volume,{m1:0,m5:48,m15:null,h1:null});
 assert.equal(d.pace,null);assert.equal(d.paceReason,'incomplete');
 assert.equal(select([]).asOf,null);
});
test('stale and thin windows cannot produce a pace',()=>{
 const d=select(bars().slice(2));
 assert.equal(d.paceReason,'stale');assert.equal(d.volume.m1,null);
 for(const rows of [bars().map((r,i)=>i<14?r:[...r.slice(0,5),0]),bars().map(r=>[...r.slice(0,5),1])]){
   const x=select(rows);
   assert.equal(x.paceReason,'thin');assert.equal(x.pace,null);assert.ok(x.volume.h1>0);
 }
});
test('wrong mint or pair, duplicate, unaligned, future or invalid bars rejected',()=>{
 assert.equal(selectCandles(fixture(),pair,mint,end),null);
 const f=fixture();f.meta.pool={address:mint};
 assert.equal(selectCandles(f,mint,pair,end),null);
 for(const [i,v] of [[0,end/1000+60],[0,1],[0,end/1000-120],[5,'0'],[5,-1],[5,NaN]]){
   const rows=bars();rows[0][i]=v;assert.equal(select(rows),null);
 }
});
test('private GET guard, exact parameters, fixed endpoint and provider errors',async t=>{
 const old=process.env.VERCEL_ENV;
 t.after(()=>{if(old===undefined)delete process.env.VERCEL_ENV;else process.env.VERCEL_ENV=old});
 const fetch=t.mock.method(globalThis,'fetch',async()=>new Response(null,{status:429}));
 const valid='?mint='+mint+'&pair='+pair;
 async function run(url,method='GET',header='inspect'){
   const res={setHeader(){},end(){}};
   await candles({url,method,headers:{'x-scout':header}},res);
   return res.statusCode;
 }
 process.env.VERCEL_ENV='production';assert.equal(await run(valid),403);
 process.env.VERCEL_ENV='preview';
 assert.equal(await run(valid,'POST'),403);assert.equal(await run(valid,'GET','bad'),403);
 for(const path of [valid+'&mint='+mint,'?mint='+mint,'?pair='+pair,valid+'!',valid+'&pair='+pair])assert.equal(await run(path),400);
 assert.equal(fetch.mock.callCount(),0);
 assert.equal(await run(valid),503);
 const [url,options]=fetch.mock.calls[0].arguments;
 assert.ok(url.startsWith('https://api.geckoterminal.com/api/v2/networks/solana/pools/'+pair+'/ohlcv/minute?'));
 assert.equal(options.redirect,'error');assert.ok(options.signal instanceof AbortSignal);
});
test('lagging candles are historical only and expire after ten minutes',()=>{
 const x=selectCandles(fixture(),mint,pair,end+180000);
 assert.equal(x.volume.m5,null);assert.equal(x.delayedVolume.m5,60);assert.equal(x.pace,null);
 const y=selectCandles(fixture(),mint,pair,end+600000);
 assert.equal(y.delayedVolume,undefined);assert.equal(y.volume.m5,null);
});
