import test from 'node:test';
import assert from 'node:assert/strict';
import {mark,selectPair,validMint,point} from './adapter.mjs';
import {checkpoints,compare} from './schedule.mjs';
import {WSOL} from './protocol.mjs';
import {field} from './gate.mjs';
const mint='3sDAvSz8cxJSs8yQtonc2gs83AKpFCRdxzuH9sRGpump';
const pool='BiCifRGKjD61vv3y9kEhJ47gzYUzYdcNLsnC1oiGAVB8';
const base={mint,pool,stage:'PRE_BOND',quote:WSOL,status:'observed',priceSol:1,slot:220};
const later={...base,slot:221,priceSol:1.5,receivedAt:15000,horizon:'15s'};
test('canonical 32-byte keys only',()=>{
  assert(validMint(mint));for(const x of ['1111','0'.repeat(44),'z'.repeat(44),mint+' ',null,''])assert(!validMint(x));
});
test('curve and pool marks normalize native units and use signed effective reserve',()=>{
 const input={quote:WSOL,tokenDecimals:6,quoteDecimals:9,reserves:{virtualQuote:'2000',virtualBase:'10',effectiveQuote:'3000',vaultBase:'10'}};
 assert.equal(mark({...input,stage:'PRE_BOND'}),0.2);
 assert.equal(mark({...input,stage:'POST_BOND'}),0.3);
 for(const diff of [{stage:'MIGRATING'},{quote:mint},{tokenDecimals:9},{reserves:null}])
   assert.equal(mark({...input,stage:'PRE_BOND',...diff}),null);
});
test('market metadata requires one exact Solana mint, pool and quote',()=>{
 const row={chainId:'solana',baseToken:{address:mint,name:'a'},pairAddress:pool,quoteToken:{address:WSOL},fdv:777,txns:{m5:{buys:0}}};
 const x=selectPair([row],mint,pool);
 assert.equal(x.buys,0);assert.equal(x.sells,null);assert.equal(x.marketCap,null);
 for(const rows of [null,[],[row,row],[{...row,chainId:'bsc'}],[{...row,pairAddress:mint}],[{...row,quoteToken:null}],[{...row,baseToken:{address:pool}}]])
   assert.deepEqual(selectPair(rows,mint,pool),{});
});
test('nine absolute horizons and inclusive end of each window',()=>{
 assert.deepEqual(checkpoints.map(x=>x[1]),[15,30,60,180,300,900,3600,21600,86400]);
 for(const [horizon,d,g] of checkpoints){
   const due=1000*d,end=due+1000*g;
   for(const receivedAt of [due,end])assert.equal(compare(base,{...later,horizon,receivedAt},due,end).changePct,50);
   for(const receivedAt of [due-1,end+1])assert.equal(compare(base,{...later,horizon,receivedAt},due,end).status,'missed');
 }
});
test('no cross-phase or cross-pool returns, no stale slots or invented values',()=>{
 for(const diff of [{stage:'POST_BOND'},{pool:mint},{mint:pool},{quote:mint},{priceSol:null},{slot:220},{slot:219},{slot:undefined},{status:'unavailable'}]){
   const out=compare(base,{...later,...diff},15000,20000);
   assert.equal(out.changePct,null);assert.notEqual(out.status,'observed');
 }
});
test('projection excludes raw accounts and owners',()=>{
 const p=point({snapshot:{observedAt:'2027-01-01T00:00:00Z',creator:'private',proof:{accounts:['example']}},mint,stage:'UNKNOWN',priceSol:null},'initial');
 assert.equal(p.status,'unavailable'); assert(!('creator' in p));assert(!('accounts' in p));
});
test('gate denies cross-site and production requests before any provider work',async()=>{
 const req=(origin,host)=>new Request('https://'+host,{method:'POST',body:JSON.stringify({mint}),headers:{origin,host,'x-scout':'inspect','content-type':'application/json','content-length':'55'}});
 await assert.rejects(field(req('https://untrusted.invalid','127.0.0.1:3128'),'mint'));
 await assert.rejects(field(req('https://test.invalid','test.invalid'),'mint'));
});
