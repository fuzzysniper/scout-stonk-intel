// Entirely synthetic identities, prices, clocks and credentials. Never acquired observations.
import {randomUUID} from 'node:crypto';
import {privateCodec} from '../../lib/scout-tracking/crypto.mjs';
export const M='11111111111111111111111111111112',P='11111111111111111111111111111113',Q='11111111111111111111111111111114';
export const NOW=1800000000000,ORIGIN='https://synthetic.invalid';
export const codec=privateCodec(Buffer.alloc(32,17));
export const owner=codec.tag('owner','synthetic-owner');
export const input=()=>{const id=randomUUID();return {id,requestId:randomUUID(),owner,mintTag:codec.tag('mint',owner,M),sealed:codec.seal(owner,id,'input',{mint:M})};};
export const evidence=(t=NOW)=>({mint:M,pool:P,quoteMint:Q,name:'Synthetic only',symbol:'TEST',ageMs:60000,ageBasis:'synthetic',marketCapUsd:20000,liquidityUsd:25000,activity:{m1:null,m5:null},supply:null,walletEvidence:null,sources:[{provider:'synthetic',receivedAt:t,sourceAt:null,responseHash:'a'.repeat(64)}],warnings:[]});
export const asset=(t=NOW)=>({id:M,name:'Synthetic only',symbol:'TEST',updatedAt:new Date(t).toISOString(),createdAt:new Date(t-60000).toISOString(),liquidity:20000,mcap:25000,audit:{botHoldersPercentage:5,mintAuthorityDisabled:true,freezeAuthorityDisabled:true},stats5m:{buyVolume:1000,sellVolume:200}});
export const quote=(t=NOW)=>({mint:M,pool:P,quoteMint:Q,priceUsd:1,liquidityUsd:25000,receivedAt:t,sourceAt:null,responseHash:'b'.repeat(64)});
export const pins={origin:ORIGIN,ownerSubject:'synthetic-owner',journalOwnerId:'synthetic-owner',issuer:'synthetic-issuer'};
export const issuer=(t=NOW,change={})=>({session:async()=>({ownerSubject:pins.ownerSubject,journalOwnerId:pins.journalOwnerId,issuer:pins.issuer,audience:ORIGIN,sessionId:'synthetic-session-12345',authenticatedAt:t-1000,expiresAt:t+60000,...change})});
export const request=(path='',method='GET',body,headers={})=>new Request(ORIGIN+'/api/scout-tracking'+path,{method,headers:{'sec-fetch-site':'same-origin',...(method==='POST'?{origin:ORIGIN,'content-type':'application/json','x-scout-intent':'CHECK_AND_TRACK'}:{}),...headers},...(body!==undefined?{body:JSON.stringify(body)}:{})});
