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
