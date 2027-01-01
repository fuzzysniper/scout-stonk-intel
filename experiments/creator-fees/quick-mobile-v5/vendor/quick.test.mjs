import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {classify,capture,followQuick,quickSummary} from './quick.mjs';
const t=1800000000000;
const j={updatedAt:new Date(t).toISOString(),createdAt:new Date(t-120000).toISOString(),id:'M',dev:'D',liquidity:10000,
 audit:{mintAuthorityDisabled:true,freezeAuthorityDisabled:true,botHoldersPercentage:21,topHoldersPercentage:20,bundlerStats:{holdingPct:2}},
 stats5m:{buyVolume:120,sellVolume:90,buyOrganicVolume:20,sellOrganicVolume:10}};
const trade={type:'buy',timestamp:j.createdAt,amount:5,traderAddress:'D',asset:'M',actionId:'1'};
test('creator coverage, exit, stale and missing fields',()=>{
 const state=(x,h)=>classify(x,h,t).state;
 assert.equal(state(j,{txs:[trade]}),'momentum');
 assert.equal(state(j,{txs:[trade],next:'page'}),'watch');
 assert.equal(state(j,{txs:[trade,{...trade,type:'sell',actionId:'2'}]}),'watch');
 assert.equal(state({...j,updatedAt:'bad'}),'unknown');
 assert.equal(state({...j,liquidity:null}),'unknown');
 assert.equal(state({...j,stats5m:{buyVolume:1,sellVolume:2}}),'pass');
});
test('freeze signal and control, missed, late, wrong pool, retry, exact boundary',async()=>{
 const db=new DatabaseSync(':memory:');
 db.exec("CREATE TABLE entries(scan,mint,pair,kind);CREATE TABLE audits(at,raw);INSERT INTO entries VALUES(1,'M','P','signal'),(1,'N','Q','control')");
 let now=t,pair='P',usd=10;
 const quotes=async()=>({asOf:now,quotes:[{mint:'M',pair,observedAt:now,priceUsd:usd}]});
 const clock=()=>now;
 const save=()=>capture(db,1,quotes,async()=>({state:'watch'}),clock);
 await save();await save();
 const rows=()=>quickSummary(db,now);
 assert.equal(rows().length,2);
 assert.equal(rows()[1].checks[0].state,'no baseline');
 const tick=()=>followQuick(db,quotes,clock);
 now+=60000;pair='wrong';await tick();assert.equal(rows()[0].checks[0].state,'due');
 now=t+480000;pair='P';usd=15;await tick();usd=1;await tick();
 assert.equal(rows()[0].checks[0].state,'missed');
 assert.equal(rows()[0].checks[1].pct,50);
 now=t+1080001;await tick();assert.equal(rows()[0].checks[2].state,'missed');
 db.close();
});
