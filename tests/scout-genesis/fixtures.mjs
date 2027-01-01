// SYNTHETIC ONLY: never acquired or owner-personal records.
import {randomUUID} from 'node:crypto';
import {genesisCodec} from '../../lib/scout-genesis/crypto.mjs';
import {SIZES} from '../../lib/scout-genesis/protocol.mjs';
export const M='11111111111111111111111111111112',P='11111111111111111111111111111113',Q='11111111111111111111111111111114',P2='11111111111111111111111111111115';
export const codec=genesisCodec(Buffer.alloc(32,19)),owner=codec.tag('owner','synthetic-owner'),T=1800000000000;
export const input=()=>{const id=randomUUID();return {id,requestId:randomUUID(),owner,mintTag:codec.tag('mint',owner,M),sealed:codec.seal(owner,id,'input',{mint:M})};};
export function evidence(t=T+6000,changes={}){
 const e={version:'genesis-normalized/1',synthetic:true,mint:M,pool:P,quoteMint:Q,stage:'PRE_BOND',state:'observed',receivedAt:t,sourceAt:t,priceUsd:0.00001,priceVerified:true,liquidityUsd:0,ageMs:1000,classification:'PASS',ruleVersion:'synthetic/1',sources:[{id:'synthetic',responseHash:'a'.repeat(64),receivedAt:t,rights:'synthetic'}],quotes:[],graduation:null,...changes};
 e.quotes=SIZES.flatMap(sizeUsd=>['buy','sell'].map(side=>({side,sizeUsd,mint:e.mint,pool:e.pool,quoteMint:e.quoteMint,baseRaw:String(sizeUsd*1000),observedAt:t,validUntil:t+1000,executable:true,depthVerified:true,conversionVerified:true,feesComplete:true,responseHash:'a'.repeat(64),grossUsd:side==='buy'?sizeUsd-0.1:sizeUsd*1.5,feesUsd:0.05,networkUsd:0.05,impactBps:12})));
 return e;
}
export const syntheticSource={capture:async(ctx,read)=>{await read('state');return evidence(Date.now());}};
export const syntheticTransport={read:async()=>({synthetic:true})};
