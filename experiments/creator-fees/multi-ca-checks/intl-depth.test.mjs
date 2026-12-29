import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {selectIntel,decodeHoldings} from '../private-preview/lib/live/intel.mjs';
import intel from '../private-preview/api/intel.js';
const {PublicKey}=createRequire(new URL('../private-preview/package.json',import.meta.url))('@solana/web3.js');
const mint='CN7oLbk8j6ANdbZ2yoTC9w2BPU74r11jhkZimka6DtUQ';
const owner='DHa5T5pXDZvwD4WZ9YcbzFSNYvtBTsWQGYoEPmy42s6o';
const token={id:mint,dev:owner,decimals:6,tokenProgram:'TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb'};
const address='7SEEoJAKQxg1SfZLmLbTKnyE6HXb4jTtPfrWkmM23XiZ';
const make=(amount=0n)=>{
 const b=Buffer.alloc(170);new PublicKey(mint).toBuffer().copy(b);
 new PublicKey(owner).toBuffer().copy(b,32);b.writeBigUInt64LE(amount,64);b[108]=1;b[165]=2;
 return {pubkey:address,account:{data:[b.toString('base64'),'base64'],owner:token.tokenProgram,space:170,executable:false}};
};
const rpc=value=>({value,context:{slot:456}});
test('exact mint only, fresh clock, independent participation and missing fields',()=>{
 assert.equal(selectIntel([token],owner),null);
 assert.equal(selectIntel([token,token],mint),null);
 const now=Date.now(),x=selectIntel([{...token,updatedAt:new Date(now).toISOString(),
  audit:{devBalancePercentage:0,topHoldersPercentage:101},stats5m:{numTraders:5,numNetBuyers:6,numOrganicBuyers:0,holderChange:-1.5}}],mint,now);
 assert.equal(x.stale,false);assert.equal(x.devBalancePct,0);assert.equal(x.topHoldersPct,null);
 assert.equal(x.windows.m5.netBuyers,null);assert.equal(x.windows.m5.organicBuyers,0);
 assert.equal(x.windows.m5.holderChangePct,-1.5);assert.equal(x.windows.h1.buyUSD,null);
 assert.equal(selectIntel([token],mint).stale,true);
});
test('finalized owner account checks use base units, fail closed on mismatches',()=>{
 assert.equal(decodeHoldings(rpc([make(9007199254740993n)]),token).raw,'9007199254740993');
 assert.equal(decodeHoldings(rpc([]),token).raw,'0');
 assert.equal(decodeHoldings(rpc([make(),make()]),token),null);
 assert.equal(decodeHoldings(rpc([make()]),{...token,dev:mint}),null);
 assert.equal(decodeHoldings(rpc([make()]),{...token,id:owner}),null);
 const bad=make();bad.account.space=165;
 assert.equal(decodeHoldings(rpc([bad]),token),null);
});
test('private ingress and RPC failure cannot replace missing owner info with zero',async t=>{
 const old=process.env.VERCEL_ENV;
 t.after(()=>{if(old===undefined)delete process.env.VERCEL_ENV;else process.env.VERCEL_ENV=old});
 const spy=t.mock.method(global,'fetch',async url=>url.startsWith('https://lite-api.jup.ag/')?Response.json([token]):Response.json({error:{code:429}}));
 const run=async query=>{
  const res={setHeader(){},end(body){this.body=JSON.parse(body)}};
  await intel({url:'/api/intel?'+query,method:'GET',headers:{'x-scout':'inspect'}},res);
  return res;
 };
 process.env.VERCEL_ENV='production';assert.equal((await run('mint='+mint)).statusCode,403);
 process.env.VERCEL_ENV='preview';assert.equal((await run('mint='+mint+'&mint='+owner)).statusCode,400);
 assert.equal(spy.mock.callCount(),0);
 const [a,b]=await Promise.all([run('mint='+mint),run('mint='+mint)]);
 assert.equal(a.statusCode,200);assert.equal(a.body.dev,owner);assert.equal(a.body.holdings,null);
 assert.deepEqual(a.body,b.body);assert.equal(spy.mock.callCount(),2);
});
