
// Separate, opt-in Node command. No hosted handler, scheduling, wallet or secrets.
import {writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {setTimeout as delay} from 'node:timers/promises';
import {isMint} from '../private-preview/public/scout-v3/model.mjs';
import {nativeRelationships,decode58} from '../private-preview/public/scout-v3/relationships.mjs';
const [flag,owner,output]=process.argv.slice(2);
if(flag!=='--read-public'||!isMint(owner)||!output||process.argv.length!==5)throw Error('Usage: node wallet-read.mjs --read-public ADDRESS NEW_LOCAL_JSON');
const started=Date.now(),captures=[];let calls=0,bytes=0;
async function rpc(method,params){
 if(++calls>12||Date.now()-started>60000)throw Error('Bounded read budget exhausted');
 if(calls>1)await delay(750);
 if(Date.now()-started>=60000)throw Error('Elapsed read budget exhausted');
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),Math.min(8000,60000-(Date.now()-started)));
 try{
  const r=await fetch('https://api.mainnet-beta.solana.com',{method:'POST',redirect:'error',credentials:'omit',signal:controller.signal,
   headers:{'Content-Type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:calls,method,params})});
  if(!r.ok)throw Error('Provider unavailable '+r.status+'; no retry');
  const chunks=[];for await(const b of r.body){bytes+=b.length;if(bytes>4194304)throw Error('4 MiB limit');chunks.push(b);}
  const raw=Buffer.concat(chunks),sha256=createHash('sha256').update(raw).digest('hex'),data=JSON.parse(raw.toString());
  captures.push({method,params,utc:new Date().toISOString(),sha256,raw:raw.toString()});
  if(data.error||data.id!==calls||data.jsonrpc!=='2.0')throw Error('RPC rejected');
  return {data:data.result,sha256};
 }finally{controller.abort();clearTimeout(timer);}
}
const reports=[],missing=[];let ceiling=null;
try{
 ceiling=(await rpc('getSlot',[{commitment:'finalized'}])).data;
 if(!Number.isSafeInteger(ceiling)||ceiling<=0)throw Error('Invalid slot');
 const rows=(await rpc('getSignaturesForAddress',[owner,{commitment:'finalized',limit:10}])).data;
 if(!Array.isArray(rows)||rows.length>10)throw Error('Invalid signature window');
 const seen=new Set();
 for(const row of rows){
  if(seen.has(row.signature))continue;seen.add(row.signature);
  if(decode58(row.signature,64).length!==64||row.confirmationStatus!=='finalized'||!Number.isSafeInteger(row.slot)||row.slot>ceiling){missing.push('Unfinalized/invalid row');continue;}
  if(row.err!==null)continue;
  const tx=await rpc('getTransaction',[row.signature,{commitment:'finalized',encoding:'json',maxSupportedTransactionVersion:0}]);
  if(!tx.data||tx.data.slot!==row.slot){missing.push('Pruned or mismatched transaction '+row.signature);continue;}
  reports.push(nativeRelationships({signature:row.signature,transaction:tx.data,commitment:'finalized',ceiling,responseSha256:tx.sha256},owner));
 }
}catch(e){missing.push(e.message);}
writeFileSync(output,JSON.stringify({version:'scout-wallet-window/1',owner,ceiling,observedAt:new Date().toISOString(),
 coverage:'At most ten recent signatures; incomplete history. Failed transactions excluded.',calls,bytes,reports,missing,captures,
 commonControl:'UNKNOWN',creatorSales:'UNKNOWN',identity:'UNKNOWN'},null,2)+'\n',{flag:'wx'});
