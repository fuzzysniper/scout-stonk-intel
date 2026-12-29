import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {inspectPool,verifyPool} from '../private-preview/lib/live/cpmm.mjs';
import routeHandler,{route} from '../private-preview/api/route.js';
const f=JSON.parse(readFileSync(new URL('./squeeze.json',import.meta.url)));
const {mint,pair,quote}=f;
const all=()=>Object.fromEntries(f.keys.map((address,i)=>{
 const a=f.value[i];return [address,a&&{...a,address,data:Buffer.from(a.data[0],'base64')}];
}));
test('SQUEEZE pool, platform, live configuration and receipt scope',async t=>{
 const calls=t.mock.method(globalThis,'fetch',async (url,opt)=>{
   const {method,params}=JSON.parse(opt.body);
   assert.equal(method,'getMultipleAccounts');
   return Response.json({id:1,result:{context:{slot:f.slot},value:params[0].map(key=>f.value[f.keys.indexOf(key)])}});
 });
 const d=await route(mint,pair,quote);
 assert.equal(calls.mock.callCount(),2);assert.equal(d.linked,true);
 assert.equal(d.platform.name,'StonkFun');assert.equal(d.pool.creator,d.launch.creator);
 assert.equal(d.pool.ratePpm,20500);assert.equal(d.pool.protocolSharePpm,50000);
 assert.deepEqual(d.pool.tokens.map(x=>x.feeSide),[false,true]);
 assert.equal(d.pool.tokens[1].asset,quote);
 assert.equal(d.pool.tokens[1].ata,'6JFXbA5Xjx7f393iVUysYA3G7YegiZKwFKTjZkgGiSxw');
 assert.equal(d.collection,undefined);
});
test('reject bad pool identity, layout, token pairing, bump, fee flags and vaults',()=>{
 const a=all()[pair];assert.equal(inspectPool(a,mint,mint),null);
 for(const attr of [{owner:quote},{address:mint},{executable:true},{data:a.data.subarray(0,636)}])
  assert.equal(inspectPool({...a,...attr},mint,quote),null);
 for(const offset of [0,8,72,104,168,200,232,264,328,389,390]){
   const b=all()[pair];b.data[offset]^=255;assert.equal(inspectPool(b,mint,quote),null);
 }
});
test('reject unverified shares, missing accounts, config mismatches and bad vault balances',()=>{
 const pool=inspectPool(all()[pair],mint,quote);
 for(const key of [pool.share,pool.config,quote,pool.tokens[1].vault]){
   const a=all();delete a[key];assert.equal(verifyPool(pool,a),null);
 }
 const a=all();a[pool.share]=a[pool.config];assert.equal(verifyPool(pool,a),null);
 for(const [key,i] of [[pool.config,8],[pool.config,10],[pool.config,114],[quote,44],[pool.tokens[1].vault,32]]){
   const s=all();s[key].data[i]^=255;assert.equal(verifyPool(pool,s),null);
 }
 const b=all();b[pool.tokens[1].vault].data.writeBigUInt64LE(0n,64);
 assert.equal(verifyPool({...pool,tokens:pool.tokens.map(t=>({...t,grossRaw:'1'}))},b),null);
});
test('reject invalid route requests before provider access',async t=>{
 const prior=process.env.VERCEL_ENV;
 t.after(()=>prior==null?delete process.env.VERCEL_ENV:process.env.VERCEL_ENV=prior);
 const spy=t.mock.method(globalThis,'fetch',()=>{throw Error()});
 for(const [stage,url,status] of [['production','/',403],['preview','/?mint='+mint,400],['preview','/?mint='+mint+'&pair='+pair+'&quote='+mint,400]]){
   process.env.VERCEL_ENV=stage;
   await routeHandler({url,headers:{'x-scout':'inspect'},method:'GET'},{setHeader(){},end(){assert.equal(this.statusCode,status)}});
 }
 assert.equal(spy.mock.callCount(),0);
});
