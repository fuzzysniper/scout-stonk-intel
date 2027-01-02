import {test} from 'node:test';
import assert from 'node:assert/strict';
import {receipt,bundleShare} from './receipt.mjs';
const [mint,pool,payer,dest]='ABCD'.split('').map(x=>x.repeat(43));
const row=(owner,accountIndex,amount)=>({mint,owner,accountIndex,uiTokenAmount:{amount,decimals:6}});
const tx=()=>({slot:123,transaction:{signatures:['5'.repeat(88)],message:{accountKeys:[{pubkey:payer,signer:true}]}},
  meta:{err:null,preTokenBalances:[row(pool,1,'9007199254740995')],
  postTokenBalances:[row(pool,1,'2'),row(payer,2,'0'),row(dest,3,'9007199254740993')]}});
test('preserves integer precision and separates recipient from signer',()=>{
  const x=receipt(tx(),mint,pool);
  assert.equal(x.raw,'9007199254740993');assert.equal(x.recipient,dest);assert.equal(x.distinct,true);
});
test('unknown for failed, duplicated, missing, split or unbalanced receipts',()=>{
  for(const mutate of [m=>m.err={},m=>m.postTokenBalances.push(row(dest,3,'0')),
    m=>delete m.preTokenBalances,m=>m.postTokenBalances[1].uiTokenAmount.amount='1',
    m=>{m.postTokenBalances[1].uiTokenAmount.amount='1';m.postTokenBalances[0].uiTokenAmount.amount='1'}]){
    const t=tx();mutate(t.meta);assert.equal(receipt(t,mint,pool).state,'unknown');
  }
});
test('absent current bundle share is not a zero or a peak',()=>{
  assert.equal(bundleShare({bundlerStats:{holdingPctATH:9.955}}),null);
  assert.equal(bundleShare({bundlerStats:{holdingPct:0}}),0);
});
