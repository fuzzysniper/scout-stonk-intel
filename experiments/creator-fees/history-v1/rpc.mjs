import {createHash} from 'node:crypto';
import {setTimeout as delay} from 'node:timers/promises';
import {ReadBudget,parseLossless} from './budget.mjs';
export const PUBLIC_RPC='https://api.mainnet-beta.solana.com';
const DONATE='https://api.donate.gg/api/v2/';
const METHODS=new Set(['getSlot','getSignaturesForAddress','getTransaction']);
export function createPublicRpc({signal,onCapture=()=>{}}={}){
 const budget=new ReadBudget();let id=0;
 async function read(url,options,tag){
  if(signal?.aborted)throw Error('Canceled');
  const wait=budget.reserve();
  try{
   if(wait)await delay(wait,undefined,{signal});budget.checkTime();
   const controller=new AbortController(),abort=()=>controller.abort();
   signal?.addEventListener('abort',abort,{once:true});
   const timer=setTimeout(abort,Math.min(12000,180000-(Date.now()-budget.started)));
   let bytes;
   try{
    const response=await fetch(url,{...options,redirect:'error',credentials:'omit',signal:controller.signal});
    if(!response.ok)throw Error('Public provider HTTP '+response.status+'; no retry');
    const reader=response.body.getReader(),parts=[];
    while(true){const {done,value}=await reader.read();if(done)break;budget.addBytes(value.length);parts.push(value);}
    bytes=Buffer.concat(parts);
   }finally{controller.abort();clearTimeout(timer);signal?.removeEventListener('abort',abort);}
   budget.checkTime();
   const raw=bytes.toString('utf8'),sha256=createHash('sha256').update(bytes).digest('hex'),value=parseLossless(raw);
   await onCapture({provider:url,...tag,observedAt:new Date().toISOString(),sha256,raw});
   return {value,sha256,provider:url};
  }finally{budget.finish();}
 }
 async function request(method,params){
  if(!METHODS.has(method))throw Error('Method outside historical read allowlist');
  const requestId=++id;
  const r=await read(PUBLIC_RPC,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:requestId,method,params})},{method,params});
  if(r.value.id!==requestId||r.value.error)throw Error('RPC response rejected; no retry');
  return {result:r.value.result,sha256:r.sha256,provider:r.provider};
 }
 request.processor=async path=>{
  if(!/^coins\/101\/[1-9A-HJ-NP-Za-km-z]{32,44}\?statsMode=(net|gross)$/.test(path)&&!/^charities\/[0-9a-f-]{36}$/.test(path))throw Error('Processor path outside allowlist');
  const r=await read(DONATE+path,{method:'GET'},{method:'GET',path});return {result:r.value,sha256:r.sha256,provider:r.provider};
 };
 request.budget=budget;return request;
}
