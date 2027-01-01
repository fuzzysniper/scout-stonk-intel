// Offline tests. Account bytes below are synthetic, PDA checks use independently observed chain addresses.
import test from 'node:test';
import assert from 'node:assert/strict';
import {PublicKey} from '@solana/web3.js';
import {PUMP,AMM,WSOL,pumpKeys,readSnapshot,verifyPump} from './protocol.mjs';
const mint='4GKiQSEWPvEdHq9jtHgECk9ttHxMvrLEwmbArQBH1Gpw';
const t='TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb',s='TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA';
const {addresses,bump,authority,lp}=pumpKeys(mint);
function add(b,i,key){new PublicKey(key).toBuffer().copy(b,i)}
function fixture(post=false,edit=()=>{}){
 const m=Buffer.alloc(166),c=Buffer.alloc(206),p=Buffer.alloc(301),g=Buffer.alloc(1104),b=Buffer.alloc(165),q=Buffer.alloc(165);
 m[44]=6;m[45]=m[165]=1;m.writeBigUInt64LE(1000n,36);
 c.write('17b7f83760d8ac60',0,'hex');g.write('a7e8e8b1c86c727f',0,'hex');g[8]=1;
 for(const [i,v]of [[73,1100],[81,500],[89,800],[97,1000],[1096,100]])g.writeBigUInt64LE(BigInt(v),i);
 for(const [i,v]of [[40,1000],[142,500],[166,100]])c.writeBigUInt64LE(BigInt(v),i);
 if(post)c[48]=1;
 else for(const [i,v]of [[8,700],[16,900],[24,400],[32,400]])c.writeBigUInt64LE(BigInt(v),i);
 p.write('f19a6d0411b16dbc',0,'hex');p[8]=bump;
 for(const [i,v]of [[11,authority],[43,mint],[75,WSOL],[107,lp],[139,addresses[5]],[171,addresses[6]]])add(p,i,v);
 p.writeBigInt64LE(-7n,245);p.writeBigInt64LE(-1n,253);
 for(const [buf,k]of [[b,mint],[q,WSOL]]){
   add(buf,0,k);add(buf,32,addresses[2]);buf.writeBigUInt64LE(100n,64);buf[108]=1;
 }
 edit({m,c,p,g,b,q});
 const a=(owner,v)=>({owner,executable:false,data:[v.toString('base64'),'base64']});
 return {context:{slot:200},value:[a(t,m),a(PUMP,c),post?a(AMM,p):null,a(PUMP,g),null,post?a(t,b):null,post?a(s,q):null]};
}
test('real SDK PDAs equal mainnet CreateV2 and MigrateV2 account keys',()=>{
 assert.equal(addresses[1],'Gir17Cma7uQYtrXLhpWHYntwQUrmEWnMWkiMpZVnVxUJ');
 assert.equal(addresses[2],'62rU73xaJFW62UjXVZWdUqHr8AYKjuUEuqM7jxmLEaF1');
 assert.equal(addresses[5],'CQXAw5bJL3Xv1sYoQrSkjDfzqNWhn66cnCbkHXzyxjcF');
 assert.equal(addresses[6],'YG3rsZZVRZ7TzrFHmGQq4YAGBG1Zy2Z2DyAb5GmdwrL');
 assert.equal(pumpKeys('3sDAvSz8cxJSs8yQtonc2gs83AKpFCRdxzuH9sRGpump').addresses[1],'BiCifRGKjD61vv3y9kEhJ47gzYUzYdcNLsnC1oiGAVB8');
});
test('one finalized request and raw pre-trade units',async()=>{
 let n=0;
 const a=await verifyPump(mint,{rpc:async(method,params)=>{
   n++;assert.equal(method,'getMultipleAccounts');assert.deepEqual(params,[addresses,{encoding:'base64',commitment:'finalized'}]);return fixture();
 }});
 assert.equal(n,1);assert.equal(a.stage,'PRE_BOND');assert.equal(a.progressBps,5000);assert.equal(a.block0TaxBps,'100');assert.equal(a.execution,null);
});
test('special curves withhold progress',()=>{
 assert.equal(readSnapshot(mint,fixture(false,({c})=>c[81]=1)).progressBps,null);
});
test('pool signed i128 and no claim about executable amounts',()=>{
 const a=readSnapshot(mint,fixture(true));assert.equal(a.stage,'POST_BOND');assert.equal(a.reserves.virtualQuote,'-7');
 assert.equal(a.reserves.effectiveQuote,'93');assert.equal(a.execution,null);assert.equal(a.proof.accounts.length,6);
});
test('curve completed with reserves but no observed canonical pool',()=>{
 const a=readSnapshot(mint,fixture(false,({c})=>{c[48]=1;c.writeBigUInt64LE(0n,24)}));assert.equal(a.stage,'MIGRATING');assert.equal(a.pool,null);
});
for(const [reason,edit] of [
 ['pool owner',a=>a.value[2].owner=PUMP],['account owner',a=>a.value[1].owner=AMM],['missing vault',a=>a.value[5]=null],
 ['curve truncated',a=>a.value[1].data[0]='AA=='],['invalid slot',a=>a.context.slot=-1],['missing pool',a=>a.value[2]=null],
 ['pool vault alias',a=>a.value[6]=a.value[5]],['mint executable',a=>a.value[0].executable=true]
]){
 test('unknown on '+reason,async()=>{const a=fixture(true);edit(a);const b=await verifyPump(mint,{rpc:async()=>a});assert.equal(b.stage,'UNKNOWN');assert.equal(b.reserves,null)});
}
for(const [reason,edit]of [
 ['wrong curve discriminator',({c})=>c[0]++],['unknown padding',({p})=>p[300]=1],
 ['wrong pool mint',({p})=>p[43]++],['wrong pool bump',({p})=>p[8]++],['wrong authority',({p})=>p[11]++],
 ['wrong LP mint',({p})=>p[107]++],['unrecognized pool',({p})=>p[0]++],['wrong quote vault authority',({q})=>q[32]++],
 ['invalid negative effective quote',({q})=>q.writeBigUInt64LE(1n,64)],['non-native quote',({c})=>c[83]++],
 ['inconsistent migrated curve',({c})=>c.writeBigUInt64LE(1n,32)],
 ['future creation',({c})=>c.writeBigUInt64LE(201n,166)],['wrong ATA',({p})=>p[139]++],['frozen',({q})=>q[108]=2]
]){
 test('reject '+reason,()=>assert.throws(()=>readSnapshot(mint,fixture(true,edit)),/pump:/));
}
test('pre-aborted and invalid keys never invoke RPC',async()=>{
 const rpc=async()=>{throw Error('unexpected')};
 assert.equal((await verifyPump(mint,{rpc,signal:AbortSignal.abort()})).reason,'aborted');
 assert.equal((await verifyPump('bad',{rpc})).reason,'invalid_mint');
});
