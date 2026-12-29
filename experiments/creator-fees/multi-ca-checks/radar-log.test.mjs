import test from 'node:test';
import assert from 'node:assert/strict';
import '../private-preview/public/radar-log.js';
const {record, observe} = globalThis.radarLog;
const t = 1798560000000, m = 60000, day = 1440*m;
const signal = {mint:'A', pair:'A-1', priceUsd:10, symbol:'ABC', observedAt:t, extra:{score:8}};
const quote = (offset, priceUsd, other = {}) => ({...signal, observedAt:t+offset, priceUsd, ...other});
const log = record([], [signal], t);

test('immutable signals, exact 24h duplicate boundary regardless of pair', () => {
  const source = structuredClone(signal);
  const next = record([], [source, quote(1,5,{pair:'A-2'}), quote(day-1,7), quote(day,8)], t+day);
  source.extra.score = 0;
  assert.equal(next.length,2);
  assert.deepEqual(next[0], {...signal, checkpoints:{}});
  assert.throws(()=>{next[0].extra.score=2},TypeError);
  assert.equal(next[1].observedAt,t+day);
  assert.deepEqual(record([], [quote(1,10), quote(0,0), quote(0,NaN),quote(0,1,{pair:''})], t), []);
});
test('capacity retains earliest 500 without rotating or mutating the source', () => {
  const data=Array.from({length:501},(_,i)=>({...signal,mint:String(i)}));
  const saved=record([],data,t);
  assert.equal(saved.length,500);
  assert.equal(saved[0].mint,'0');
  assert.equal(saved.at(-1).mint,'499');
  assert.deepEqual(record(saved,[signal],t),saved);
});
test('earliest exact-pair observation, no future quotes, immutable outcomes', () => {
  const quotes=[quote(16*m,12),quote(15*m,15,{mint:'B'}),quote(15*m,13,{pair:'A-2'}),
    quote(15*m-1,20),quote(15*m,NaN),quote(15*m+1,11)];
  assert.deepEqual(observe(log,quotes,t+15*m)[0].checkpoints,{'5m':null});
  const done=observe(log,quotes,t+16*m);
  assert.deepEqual(done[0].checkpoints,{'5m':null,'15m':{observedAt:t+15*m+1,priceUsd:11,returnPct:10}});
  assert.deepEqual(observe(done,[quote(15*m,99)],t+17*m),done);
  assert.deepEqual(log[0].checkpoints,{});
  assert.equal(quotes[0].priceUsd,12);
});
test('inclusive final millisecond, permanent missed windows and 24h followup', () => {
  assert.deepEqual(observe(log,[],t+18*m)[0].checkpoints,{'5m':null});
  const missed=observe(log,[quote(18*m+1,20)],t+18*m+1);
  assert.deepEqual(missed[0].checkpoints,{'5m':null,'15m':null});
  const done=observe(missed,[quote(15*m,11),quote(63*m,8),quote(day,15)],t+day);
  assert.deepEqual(done[0].checkpoints,{'5m':null,'15m':null,'1h':{priceUsd:8,observedAt:t+63*m,returnPct:-20},
    '6h':null,'24h':{priceUsd:15,observedAt:t+day,returnPct:50}});
  assert.deepEqual(observe(log,[],t+day+3*m+1)[0].checkpoints,{'5m':null,'15m':null,'1h':null,'6h':null,'24h':null});
});
test('five minute observations and per-screen deduplication keep parallel cohorts separate',()=>{
 const A={...signal,version:'radar-pilot-1'},B={...signal,version:'radar-discovery-2',observedAt:t+m};
 const list=record([], [A,B,A,B],t+m);
 assert.equal(list.length,2);
 const done=observe(list,[quote(5*m,12)],t+5*m);
 assert.equal(done[0].checkpoints['5m'].returnPct,20);
 assert.equal(done[1].checkpoints['5m'],undefined);
});
