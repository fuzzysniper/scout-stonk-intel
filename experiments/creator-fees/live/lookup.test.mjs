import {test} from 'node:test';
import assert from 'node:assert/strict';
import {PublicKey} from '@solana/web3.js';
import {relay,matchDonation,lookup} from './lookup.mjs';
import {FREENET,WSOL} from '../contract.mjs';
import {PROGRAMS} from '../adapters.mjs';
import {ACCOUNTS} from '../fixtures.mjs';
const {address,bump}=relay(FREENET,ACCOUNTS.donateConfig);
function fixture(){
 const data=Buffer.alloc(218);data.set([246,197,96,9,193,30,93,115,bump,1]);
 [ACCOUNTS.donateConfig,FREENET,WSOL,PROGRAMS.system].forEach((k,i)=>data.set(new PublicKey(k).toBytes(),10+32*i));
 data.writeBigUInt64LE(1000000001n,138);
 return [FREENET,{chainId:101,address:FREENET,config:{idBase58:ACCOUNTS.donateConfig,beneficiaries:[{id:'test',type:'charity',weight:'100'}]},creatorAddress:PROGRAMS.system,previousConfigIds:[],stats:{lastDonationAt:'1970-01-01T00:00:00.000Z',settledUsdE6:'1234567',settledCount:1}},{address,owner:PROGRAMS.fees,executable:false,data},[{address,bps:1000},{address:PROGRAMS.system,bps:9000}],{name:'Test',type:'charity',id:'test'}];
}
test('reference relay derivation',()=>assert.equal(address,ACCOUNTS.donation));
test('single charity gets only its upstream share',()=>{
 const b=matchDonation(...fixture());assert.equal(b.bps,1000);assert.equal(b.total,'1.000000001');assert.equal(b.net,'1.234567');
});
for(const i of [0,8,9,10,42,74,106])test('reject mutated relay byte '+i,()=>{const args=fixture();args[2].data[i]^=1;assert.throws(()=>matchDonation(...args))});
test('reject registry mismatch',()=>{const a=fixture();a[4].id='other';assert.throws(()=>matchDonation(...a))});
test('withhold totals after routing changes or mismatched clocks',()=>{
 const a=fixture();a[1].previousConfigIds=['old'];assert.equal(matchDonation(...a).net,null);
 a[1].previousConfigIds=[];a[1].stats.lastDonationAt=null;assert.equal(matchDonation(...a).net,null);
});
test('invalid input rejected before network',async()=>assert.rejects(lookup('not-a-mint')));
