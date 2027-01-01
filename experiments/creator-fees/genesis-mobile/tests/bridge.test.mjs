import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {resolve} from 'node:path';
import {bridgeFixture} from './bridge-fixtures.mjs';import {fixture,ID,M} from './fixtures.mjs';
import {readGenesisDetail,genesisTrackingState} from '../../private-preview/public/scout-mobile-c3/genesis-model.mjs';
import {genesisCard} from '../../private-preview/public/scout-mobile-c3/genesis-view.mjs';
import {genesisDisplay} from '../../private-preview/public/scout-mobile-c3/genesis-display.mjs';
test('published B333 contract exact; B330 client remains unchanged',()=>{
 assert.equal(readFileSync('experiments/creator-fees/genesis-mobile/bridge/contracts.ts','utf8'),readFileSync(resolve(process.env.SCOUT_B_BRIDGE,'lib/scout-genesis/bridge/contracts.ts'),'utf8'));
});
test('real A parser -> real B bridge/report -> C displays unknowns, receipts and separate venues',async()=>{
 const v=await bridgeFixture({post:true}),d=readGenesisDetail(v.report,{id:ID,mint:M});
 assert.equal(d.row.episodes.length,1);assert.deepEqual(d.row.venueRecords.groups.map(x=>x.stage),['PRE_BOND','POST_BOND']);
 const s=genesisDisplay({genesis:d,row:{}},v.report.asOf);assert.equal(s.label,'INSUFFICIENT DATA');assert.equal(s.sourceAge,'unknown');assert.equal(s.age,'Unknown');assert.equal(s.cap,null);assert.equal(s.liquidity,null);assert.equal(s.flow.at,null);
 const html=genesisCard({genesis:d,row:{}},v.report.asOf);assert.match(html,/post-bond pool was verified/);assert.match(html,/Buying \/ selling/);assert.match(html,/DEMO \/ SYNTHETIC/);assert.match(html,/Source time unknown/);assert(!html.includes('Graduation · separate episode'));assert(!html.includes('Actively tracking'));
 assert(d.row.checkpoints.every(c=>c.economics.every(e=>e.netReturn===null)));
});
test('wrong bridge identity, slot, clocks, source and invented economics fail closed',async()=>{
 const v=await bridgeFixture();
 for(const mutate of [e=>e.adapterEvidence.adapterCommit='0'.repeat(40),e=>e.adapterEvidence.mint='11111111111111111111111111111113',e=>e.adapterEvidence.slot=0,e=>e.adapterEvidence.sourceAt=1,e=>e.adapterEvidence.finalizedReceivedAt=e.receivedAt+1,e=>e.adapterEvidence.responseHash='0'.repeat(64),e=>e.priceUsd=1,e=>e.liquidityUsd=0,e=>e.classification='MOMENTUM',e=>e.adapterEvidence.accounts[0].raw='private']){
 const bad=structuredClone(v.report);mutate(bad.rows[0].initial);assert.throws(()=>readGenesisDetail(bad,{id:ID,mint:M}));
 }
});
test('venue groups cannot contradict checkpoint identities or invent a graduation time',async()=>{
 const v=await bridgeFixture({post:true});
 for(const mutate of [r=>r.venueRecords.groups[1].verifiedTransitionAt=1,r=>r.venueRecords.groups[1].records[0].slot++,r=>r.venueRecords.missingCount++,r=>delete r.venueRecords]){
 const bad=structuredClone(v.report);mutate(bad.rows[0]);assert.throws(()=>readGenesisDetail(bad,{id:ID,mint:M}));
 }
});
test('saved, active, delayed, missed, unavailable and stopped are independent of acknowledgement',()=>{
 const v=fixture(),row=v.report.rows[0],now=v.report.asOf,entry={status:'confirmed'};
 assert.equal(genesisTrackingState({entry,now}).state,'saved');
 assert.equal(genesisTrackingState({row,health:v.health,now}).state,'active');
 assert.equal(genesisTrackingState({row,health:{...v.health,status:'delayed'},now}).state,'delayed');
 assert.equal(genesisTrackingState({row,health:v.health,online:false,now}).state,'unavailable');
 assert.equal(genesisTrackingState({row,health:v.health,error:'failed',now}).state,'unavailable');
 assert.equal(genesisTrackingState({row,health:{...v.health,status:'stopped'},now}).state,'stopped');
 row.checkpoints.forEach(c=>c.state='missing');assert.equal(genesisTrackingState({row,now}).state,'missed');
 assert.equal(genesisTrackingState({entry:{status:'saving'},now}).state,'saving');
 assert.equal(genesisTrackingState({now}).state,'unavailable');
});
test('old healthy reports and future heartbeats never imply active collection',()=>{
 const v=fixture(),now=v.report.asOf;
 for(const health of [{...v.health,asOf:now+1},{...v.health,lastTick:new Date(now+1).toISOString()},{...v.health,lastTick:null}])assert.notEqual(genesisTrackingState({row:v.report.rows[0],health,now}).state,'active');
});
test('exact-pool prior context is labeled, mismatched flow stays unknown and zero is retained',async()=>{
 const v=await bridgeFixture(),d=readGenesisDetail(v.report,{id:ID,mint:M}),now=v.report.asOf,item={genesis:d,row:{mint:M,symbol:'SYNTHETIC',marketCap:0,observedAt:now},market:{mint:M,pair:d.row.initial.pool,fetched:now,buys:0,sells:0,liquidity:0}};
 const x=genesisDisplay(item,now);assert.equal(x.cap,0);assert.equal(x.liquidity,0);assert.match(x.flow.text,/0 buys · 0 sells/);assert.match(genesisCard(item,now),/prior receipt/);
 item.market.pair='11111111111111111111111111111113';assert.equal(genesisDisplay(item,now).flow.at,null);assert.equal(genesisDisplay(item,now).liquidity,null);
});

test('failed or uncertain terminal checkpoints never read as successfully completed',()=>{
 const v=fixture();for(const state of ['failed','uncertain']){const row=structuredClone(v.report.rows[0]);row.checkpoints.forEach(c=>c.state=state);const s=genesisTrackingState({row,now:v.report.asOf});assert.equal(s.state,'unavailable');assert.match(s.label,/checkpoints unavailable/);assert(!s.label.includes('checks complete'));}
});
