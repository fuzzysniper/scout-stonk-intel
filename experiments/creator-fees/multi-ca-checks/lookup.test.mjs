import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
const {PublicKey}=createRequire(new URL('../private-preview/package.json',import.meta.url))('@solana/web3.js');
import handler from '../private-preview/api/lookup.js';
import {derivePumpAddresses} from '../private-preview/lib/adapters.mjs';
import {relay} from '../private-preview/lib/live/lookup.mjs';
const captures=JSON.parse(readFileSync(new URL('./receipts.json',import.meta.url)));
const [a,b]=captures.map(x=>x.mint);
async function run(query,method='GET'){
 let response;
 await handler({url:'/api/lookup?'+query,method,headers:{'x-scout':'inspect'}},
  {setHeader(){},end(s){response={code:this.statusCode,...JSON.parse(s)}}});
 return response;
}
test('real SDK derivations remain stable for all three captures',()=>{
 for(const r of captures)assert.deepEqual(derivePumpAddresses(PublicKey,r.mint),r.ids);
 assert.equal(relay(a,'DvQ2iKCzSbrc7fySnhWwQ1vzJbfdAdkuSKRLqNHhZmvb').address,'8HEfeMa18qbNWDTDu3ficfCmYeLTD8YuwDwpBfcQRH7D');
});
test('private GET guard, mint validation and isolated pending/cache entries',async t=>{
 const old=process.env.VERCEL_ENV;
 t.after(()=>{if(old==null)delete process.env.VERCEL_ENV;else process.env.VERCEL_ENV=old});
 process.env.VERCEL_ENV='production';
 assert.equal((await run('mint='+a)).code,403);
 process.env.VERCEL_ENV='preview';
 assert.equal((await run('mint='+a,'POST')).code,403);
 for(const q of ['','mint=bad','mint='+a+'&mint='+b])assert.equal((await run(q)).code,400);
 let calls=0;
 t.mock.method(globalThis,'fetch',async (url,opts)=>{
   if(!opts.body)return new Response(null,{status:404});
   const {method,params}=JSON.parse(opts.body);
   if(method!=='getMultipleAccounts')return Response.json({id:1,result:null});
   calls++;
   return Response.json({id:1,result:{context:{slot:params[0][0]===a?11:12},value:params[0].map(()=>null)}});
 });
 for(const m of [a,b,a])assert.equal((await Promise.all([run('mint='+m),run('mint='+m)]))[0].slot,m===a?11:12);
 assert.equal(calls,2);
 assert.equal((await run('mint='+a)).kind,'unknown');
});
