import test from 'node:test';import assert from 'node:assert/strict';import {capacity} from '../capacity.mjs';
for(const n of [100,1000,10000])test('bounded capacity arithmetic '+n,()=>{
 const r=capacity(n);assert.equal(r.solanaRpcReadsUpperBound,n*3);assert.equal(r.donateGetsUpperBound,n*2);
 assert.equal(r.dailyUsd,null);assert.equal(r.measuredCacheHitRate,null);assert.equal(r.continuousOperationApproved,false);
 assert.equal(r.fitsEvenSpreadRateOnly,n<10000);assert.equal(r.chainTransactionFeeSol,'0');
});
test('cache scenario remains assumption; hits still incur shared admission',()=>{const r=capacity(1000,.4);assert.equal(r.coldMisses,600);assert.equal(r.sharedAdmissionGets,1000);assert.equal(r.providerUsdPerLookup,null)});
for(const n of [0,-1,10001,1.5,NaN,Infinity])test('reject unsupported capacity '+n,()=>assert.throws(()=>capacity(n)));
