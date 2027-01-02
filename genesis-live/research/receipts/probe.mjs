// One public STD pool, 1 signature query and up to 3 jsonParsed lookups. Node 22+.
import {receipt} from './receipt.mjs';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
const sha=x=>createHash('sha256').update(x).digest('hex');
const receiptSHA256=sha(readFileSync(new URL('./receipt.mjs',import.meta.url)));
if(receiptSHA256!=='cfaf76c4111146957fd841209c1259f93c7a5df380d93fddd32875c726340bae')throw Error('Unexpected receipt version');
const mint='4GKiQSEWPvEdHq9jtHgECk9ttHxMvrLEwmbArQBH1Gpw';
const pool='62rU73xaJFW62UjXVZWdUqHr8AYKjuUEuqM7jxmLEaF1';
const vault='CQXAw5bJL3Xv1sYoQrSkjDfzqNWhn66cnCbkHXzyxjcF';
const rpcURL='https://api.mainnet-beta.solana.com';
const start=performance.now(), elapsed=t=>Math.round(performance.now()-t);
const out={started:new Date().toISOString(),mint,pool,vault,receiptSHA256,rpcURL,commitment:'finalized',
  calls:[],candidates:[],throttled:0,validatedTransactions:0,receiptCalls:0,netReceipts:0,
  scope:'Bounded pool sample only. Net receipts cannot establish buys, control or retention.'};
async function rpc(method,params){
 const t=performance.now(), id=out.calls.length+1, log={method};
 out.calls.push(log);
 try{
   const res=await fetch(rpcURL,{method:'POST',redirect:'error',headers:{'content-type':'application/json'},
    body:JSON.stringify({jsonrpc:'2.0',method,params,id}),signal:AbortSignal.timeout(12500)});
   log.http=res.status;
   const bytes=Buffer.from(await res.arrayBuffer());
   log.responseSHA256=sha(bytes);
   if(!res.ok){log.error='http';return null;}
   const data=JSON.parse(bytes);
   if(data.error){log.rpcCode=data.error.code;log.error='rpc';return null;}
   if(data.id!==id||data.jsonrpc!=='2.0'||data.result==null){log.error='invalid or missing result';return null;}
   return data.result;
 }catch(e){log.error=e.name;return null;}
 finally{
   if(log.http===429||log.rpcCode===429)out.throttled++;
   log.received=new Date().toISOString();
   log.latencyMs=elapsed(t);
 }
}
const listing=await rpc('getSignaturesForAddress',[pool,{limit:100,commitment:'finalized'}]);
out.listed=Array.isArray(listing)?listing.length:null;
out.listedFailures=Array.isArray(listing)?listing.filter(s=>s?.err!==null).length:null;
const unique=new Set(), owners=new Set();
for(const s of (Array.isArray(listing)?listing:[]).slice(0,100)){
 if(unique.size>=3)break;
 if(s?.err!==null||(s.confirmationStatus!=null&&s.confirmationStatus!=='finalized')||!Number.isSafeInteger(s.slot)||s.slot<1||
 !/^[1-9A-HJ-NP-Za-km-z]{64,88}$/.test(s.signature)||unique.has(s.signature))continue;
 unique.add(s.signature);
 const item={signature:s.signature,slot:s.slot,state:'unavailable'};
 out.candidates.push(item);
 const tx=await rpc('getTransaction',[s.signature,{commitment:'finalized',encoding:'jsonParsed',maxSupportedTransactionVersion:0}]);
 if(!tx){if(out.throttled)break; continue;}
 const keys=tx.transaction?.message?.accountKeys;
 if(tx.transaction?.signatures?.[0]!==s.signature||tx.slot!==s.slot||tx.meta?.err!==null||
    !Array.isArray(keys)||!keys.some(k=>k.pubkey===pool)||
    ![tx.meta.preTokenBalances,tx.meta.postTokenBalances].every(rows=>Array.isArray(rows)&&rows.some(r=>
      r.mint===mint&&r.owner===pool&&r.uiTokenAmount?.decimals===6&&keys[r.accountIndex]?.pubkey===vault))){
    item.state='missing or mismatched evidence';continue;
 }
 out.validatedTransactions++;
 const result=receipt(tx,mint,pool);
 out.receiptCalls++;
 item.state=result.state;
 if(result.state==='net receipt'){out.netReceipts++;owners.add(result.recipient);}
 else item.reason=result.reason;
}
out.distinctNetRecipients=owners.size;
out.elapsedMs=elapsed(start);
console.log(JSON.stringify(out,null,2));
