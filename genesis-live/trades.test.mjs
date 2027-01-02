import {test} from 'node:test';
import assert from 'node:assert/strict';
import {parseFlow,getFlow} from './trades.mjs';

const pk = i=>'1'.repeat(31)+'23456789'[i];
const mint=pk(0),pool=pk(1);
const clock=Date.parse('2027-01-01T00:00:00Z');
function row(s,ix,props={}) {
  return {asset:mint,poolId:pool,traderAddress:pk(2),txHash:'1'.repeat(63)+'23456789ABCDEFGHJKLMNPQRSTUVWXYZ'[ix],actionId:String(100-ix),
    timestamp:new Date(clock-1000*s).toISOString(),type:'buy',nativeVolume:1,usdVolume:2,isValidPrice:true,...props};
}
const sample=()=>[row(-.2,0),row(0,1),row(1,2),row(3,3,{nativeVolume:4}),row(4,4,{poolId:pk(5)}),
  row(15,5,{type:'sell',traderAddress:pk(3)}),row(16,6),row(45,7),row(300,8),row(301,9)];
const parse=(txs=sample(),t=clock+900)=>parseFlow(mint,pool,Buffer.from(JSON.stringify({txs,next:'opaque'})),t);
test('same-pool brackets and full end-exclusive seconds, retaining exact boundary',()=>{
  const got=parse();assert.equal(got.state,'observed');assert.equal(got.sourceAt,clock+200);
  assert.match(got.responseHash,/^[0-9a-f]{64}$/);
  const w=got.windows['15s']; assert.equal(w.startAt,clock-15000);assert.equal(w.endAt,clock);
  assert.equal(w.uniqueBuyers,1);assert.equal(w.repeatBuyers,1);assert.equal(w.uniqueSellers,1);
  assert.equal(w.buys,2);assert.equal(w.sells,1);assert.equal(w.netNative,4);
  assert.equal(w.netExLargestNative,-1);assert.equal(w.netUsd,2);
  assert.equal(got.windows['30s'].buys,3);assert.equal(got.windows['300s'].buys,5);
});
test('cuts off spans lacking strict prior same-pool boundary, ambiguous or empty stays null',()=>{
  const a=sample().slice(0,7);assert.equal(parse(a).windows['30s'],null);
  assert.equal(parse(a.slice(0,-1)).windows['15s'],null);
  assert.equal(parse([a[0],a.at(-1)]).windows['15s'],null);
  a.at(-1).poolId=pk(6);assert.equal(parse(a).state,'unavailable');
  assert.equal(parse(sample().map(r=>({...r,poolId:pk(6)}))).reason,'no_exact_pool');
});
test('invalid or missing price/volume is never replaced by a zero',()=>{
  const a=sample();a[2].isValidPrice=false;
  let w=parse(a).windows['15s'];assert.equal(w.buyUsd,null);assert.equal(w.netUsd,null);assert.equal(w.netNative,4);
  delete a[3].nativeVolume;w=parse(a).windows['15s'];assert.equal(w.netNative,null);assert.equal(w.buyNative,null);
});
test('net-largest removes an address including its sells',()=>{
  const a=sample();a[2].traderAddress=pk(3);a[3].traderAddress=pk(4);
  assert.equal(parse(a).windows['15s'].netExLargestNative,0);
});
test('stale, future, unordered, malformed or duplicate actions never count',()=>{
  for (const prop of [{timestamp:'2027-01-01T00:00:02Z'},{timestamp:'2026-02-31T00:00:00Z'},
    {type:'transfer'},{actionId:'100'},{txHash:'abc'},{actionId:7},{asset:pk(3)},{traderAddress:'wrong'}]){
    const a=sample();Object.assign(a[2],prop);assert.equal(parse(a).state,'unavailable');
  }
  assert.equal(parse(sample(),clock+15001).reason,'stale_index');
  const a=sample();a[2].txHash=a[3].txHash;assert.equal(parse(a).state,'unavailable');
});
test('one public GET only, no observer identity, no fetch for bad inputs',async()=>{
  let count=0;
  const fetcher=async(url,opts)=>{
    count++;assert.equal(url,'https://datapi.jup.ag/v1/txs/'+mint+'?limit=30');
    assert.equal(opts.redirect,'error');assert.equal(opts.credentials,'omit');return new Response(null,{status:429});};
  assert.equal((await getFlow(mint,mint,{fetcher})).reason,'invalid_pair');
  assert.equal((await getFlow('../evil',pool,{fetcher})).reason,'invalid_pair');
  assert.equal((await getFlow(mint,pool,{fetcher,signal:AbortSignal.abort()})).reason,'aborted');
  assert.equal((await getFlow(mint,pool,{fetcher})).state,'rate_limited');assert.equal(count,1);
});
test('transport fails closed and returns no provider exception, oversized body or raw addresses',async()=>{
  for (const fetcher of [async()=>{throw Error('provider-secret')},async()=>new Response('Z'.repeat(131073)),async()=>new Response('invalid JSON')]){
    const out=await getFlow(mint,pool,{fetcher});assert.equal(out.state,'unavailable');assert.doesNotMatch(JSON.stringify(out),/provider-secret/);
  }
  assert.doesNotMatch(JSON.stringify(parse()),new RegExp(pk(2)));
});
