
import test from 'node:test';
import assert from 'node:assert/strict';
import {createClient} from '../../private-preview/public/scout-v4/client.mjs';
const json=(body={})=>new Response(JSON.stringify(body),{headers:{'content-type':'application/json'}});
test('client permits only bounded same-origin authenticated reads, not automatic requests',async()=>{
 const calls=[];const c=createClient({protocol:'https:',fetcher:async(...args)=>{calls.push(args);return json({});}});
 assert.equal(calls.length,0);await c.get('radar');
 assert.equal(calls[0][0],'/api/radar');assert.equal(calls[0][1].method,'GET');
 assert.equal(calls[0][1].headers['X-Scout'],'inspect');assert.equal(calls[0][1].credentials,'same-origin');assert.equal(calls[0][1].redirect,'error');
 await assert.rejects(c.get('radar'),/ten seconds/);await assert.rejects(c.get('wallet'),/Unsupported/);assert.equal(calls.length,1);
});
test('provider denial does not retry or become empty success',async()=>{
 let calls=0;const c=createClient({protocol:'https:',fetcher:async()=>{calls++;return new Response('{}',{status:403,headers:{'content-type':'application/json'}});}});
 await assert.rejects(c.get('radar'),/Protected preview/);assert.equal(calls,1);
});
test('at most two active reads',async()=>{
 const pending=[];const c=createClient({protocol:'https:',fetcher:()=>new Promise(resolve=>pending.push(resolve))});
 const a=c.get('radar'),b=c.get('discover');
 await assert.rejects(c.get('intel','4vJ9JU1bJJE96FWSJKvHsmmFADCg4gpZQff4P3bkLKi'),/budget/);
 pending.forEach(r=>r(json()));await Promise.all([a,b]);assert.equal(c.budget().active,0);
});
test('forty attempted reads exhaust session budget',async()=>{
 let clock=1;const c=createClient({protocol:'https:',clock:()=>clock,fetcher:async()=>json()});
 for(let i=0;i<40;i++){await c.get('radar');clock+=11000;}
 await assert.rejects(c.get('radar'),/budget/);assert.equal(c.budget().calls,40);
});
test('oversized body fails closed',async()=>{
 const c=createClient({protocol:'https:',fetcher:async()=>json({large:'a'.repeat(2097152)})});
 await assert.rejects(c.get('radar'),/too large/);
});
test('mismatched mint and protected HTML fail closed',async()=>{
 const mint='4vJ9JU1bJJE96FWSJKvHsmmFADCg4gpZQff4P3bkLKi';
 const a=createClient({protocol:'https:',fetcher:async()=>json({mint:'wrong'})});
 await assert.rejects(a.get('intel',mint),/mint mismatch/);
 const b=createClient({protocol:'https:',fetcher:async()=>new Response('<html>sign in</html>',{headers:{'content-type':'text/html'}})});
 await assert.rejects(b.get('radar'),/JSON/);
});
test('pre-cancelled navigation performs no read',async()=>{
 let n=0;const ctrl=new AbortController();ctrl.abort();
 const c=createClient({protocol:'https:',fetcher:async()=>{n++;return json();}});
 await assert.rejects(c.get('radar',null,ctrl.signal),/Canceled/);assert.equal(n,0);
});

test('canceled transport settles before a new investigation, without raising concurrency or bypassing budgets',async()=>{
 const external=new AbortController();let started=0;
 const client=createClient({protocol:'https:',fetcher:async(url,{signal})=>{
  started++;if(started<=2)return new Promise((_,reject)=>signal.addEventListener('abort',()=>setTimeout(()=>reject(Error('Canceled old transport')),5),{once:true}));
  return new Response(JSON.stringify({mint:'11111111111111111111111111111111'}),{headers:{'Content-Type':'application/json'}});
 }});
 const pending=[client.get('radar',null,external.signal).catch(()=>{}),client.get('discover',null,external.signal).catch(()=>{})];
 assert.equal(client.budget().active,2);external.abort();await assert.rejects(client.get('profile','11111111111111111111111111111111'),/Read budget reached/);await client.idle();
 assert.equal(client.budget().active,0);await Promise.all(pending);assert.equal((await client.get('profile','11111111111111111111111111111111')).mint,'11111111111111111111111111111111');
 assert.equal(client.budget().calls,3);assert.equal(started,3);
});
