import test from 'node:test';
import assert from 'node:assert/strict';
import market,{selectMarket} from '../private-preview/api/market.js';
const mint='4fLuSiBTiMsJRmYqnY5sGuVsaDR7UwRt3cZTur4npump',other='8imdYLYrBWwxMQK1NzHw2nwUAC6FfvUSbRMaRJ2Tpump';
const pair={chainId:'solana',baseToken:{address:mint,name:'FreenetOrg',symbol:'Freenet'},pairAddress:other,marketCap:123,fdv:999,info:{imageUrl:'https://cdn.dexscreener.com/cms/images/test?width=800'}};
test('match the exact Solana base mint and choose highest USD liquidity',()=>{
 assert.equal(selectMarket([{...pair,chainId:'other'}],mint),null);
 assert.equal(selectMarket([pair],other),null);
 const d=selectMarket([pair,{...pair,liquidity:{usd:10},marketCap:50}],mint);
 assert.equal(d.marketCap,50);assert.equal(d.symbol,'Freenet');assert.match(d.logo,/width=128/);
});
test('never show FDV for missing cap or load an arbitrary token URL',()=>{
 const d=selectMarket([{...pair,marketCap:null,info:{imageUrl:'https://cdn.dexscreener.com.evil.example/a'}}],mint);
 assert.equal(d.logo,null);assert.equal(d.marketCap,null);
});
test('no external reads for invalid requests',async t=>{
 const env=process.env.VERCEL_ENV;
 t.after(()=>{if(env==null)delete process.env.VERCEL_ENV;else process.env.VERCEL_ENV=env});
 const spy=t.mock.method(globalThis,'fetch',async()=>{throw Error()});
 for(const [stage,m,code] of [['production',mint,403],['preview','bad',400],['preview',mint+'&mint='+other,400]]){
 process.env.VERCEL_ENV=stage;
 await market({url:'/?mint='+m,method:'GET',headers:{'x-scout':'inspect'}},{setHeader(){},end(){assert.equal(this.statusCode,code)}});
 }
 assert.equal(spy.mock.callCount(),0);
});
import {selectProfile} from '../private-preview/api/profile.js';
test('liquidity and volume are from the selected pair and retain zero',()=>{
 const d=selectMarket([pair,{...pair,liquidity:{usd:420},volume:{h24:0}}],mint);
 assert.equal(d.liquidity,420);assert.equal(d.volume24h,0);
 const empty=selectMarket([{...pair,liquidity:{usd:-5},volume:{h24:'42'}}],mint);
 assert.equal(empty.liquidity,null);assert.equal(empty.volume24h,null);
});
test('exact token timestamp and count, never substitute a pool date',()=>{
 const sample={id:mint,createdAt:'2026-12-26T08:46:48Z',holderCount:0};
 const now=Date.UTC(2026,11,29);
 assert.equal(selectProfile([sample],other,now),null);
 const d=selectProfile([{...sample,id:other,holderCount:100},sample],mint,now);
 assert.equal(d.createdAt,Date.parse(sample.createdAt));assert.equal(d.holders,0);
 const bad=selectProfile([{id:mint,holderCount:-3,createdAt:'2030-01-01',firstPool:{createdAt:sample.createdAt}}],mint,now);
 assert.equal(bad.createdAt,null);assert.equal(bad.holders,null);
});
import {rollingPace} from '../private-preview/api/market.js';
test('rolling pair pace removes the recent window from baseline and blocks low activity or wrong clocks',()=>{
 const t=Date.UTC(2026,11,29);
 const p={pairCreatedAt:t-3600000,volume:{m5:60,h1:280},txns:{m5:{buys:4,sells:1},h1:{buys:12,sells:7}}};
 assert.equal(rollingPace(p,t),3);
 for(const patch of [{volume:{m5:0,h1:90}},{volume:{m5:300,h1:280}},{pairCreatedAt:t},{txns:{}},{txns:{...p.txns,h1:{buys:5,sells:1}}}]){
  assert.equal(rollingPace({...p,...patch},t),null);
 }
});
