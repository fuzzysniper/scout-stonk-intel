import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {capture} from '../../quick.mjs';
test('preserve exact #325 Quick, collector, resume and original Radar flow bytes',()=>{
  const expected={'quick.mjs':'736d1c9cc3d48e847037a854352342ada854689906371597a2801bd166c6539c',
    'quick.test.mjs':'00f3f079f2cfb08ab781522844be79153ae2adec3992264e28e474f8a794e369',
    'collect.mjs':'e85d432fc7b78ddfff4a18b72bb57e8076f46fc0947989fd5cf90c594b3b03f9',
    'flow.mjs':'e799d041e151d56c8f5549e3e1c634071352217c8d545a75f5d2323c745d7b6d',
    'flow.test.mjs':'00c45d3419d78ab69e33966cbc2e97ba8669e38349ca68c9e02bab95d76e02b1',
    'resume.mjs':'37f661b76b3ff7f4ee9eadc5e7331415fa373e6476a4f6eb955a039c6bdb85f4'};
  for(const [p,hash] of Object.entries(expected))assert.equal(createHash('sha256').update(readFileSync(new URL('../../'+p,import.meta.url))).digest('hex'),hash,p);
  assert.equal(createHash('sha256').update(readFileSync(new URL('../../../.github/workflows/radar-continuous.yml',import.meta.url))).digest('hex'),'c7fc2056ecc2c586121d6bf7848957f41e84f77b2e13ab8defa18941a6b610c0');
});
test('reproduce #325 delayed durable decision and overlap duplication without altering its assertions',async()=>{
  const db=new DatabaseSync(':memory:');db.exec("CREATE TABLE entries(scan,mint,pair,kind);CREATE TABLE audits(at,raw);INSERT INTO entries VALUES(1,'M','P','signal')");
  let release;const barrier=new Promise(r=>release=r);let checked=0;let quotesReached=0;let signal;const reached=new Promise(r=>signal=r);
  const inspect=async()=>{checked++;return {state:'watch'};};
  const quotes=async()=>{quotesReached++;if(quotesReached===2)signal();await barrier;return {asOf:1800000000000,quotes:[]};};
  const a=capture(db,1,quotes,inspect,()=>1800000000000),b=capture(db,1,quotes,inspect,()=>1800000000000);
  await reached;assert.equal(checked,2);assert.equal(db.prepare('SELECT count(*) n FROM audits').get().n,0);
  release();await Promise.all([a,b]);assert.equal(db.prepare('SELECT count(*) n FROM audits').get().n,2);db.close();
});
