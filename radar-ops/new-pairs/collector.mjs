import {claim,complete,expire,duePools,stopped} from './journal.mjs';
import {check} from './contract.mjs';
import {read} from './source.mjs';

// Explicit finite one-shot runner; not wired into a schedule or the existing Radar collector.
// Request planning and durable admission precede each individual GET; no automatic retries.
export async function collectOnce(db,{enabled=false,runId,clock=Date.now,source=read,pause=ms=>new Promise(r=>setTimeout(r,ms))}={}){
  if(!enabled)return {state:'inactive',calls:0};
  check(/^[a-z0-9-]{1,80}$/.test(runId??''),'run identity');
  if(stopped(db))return {state:'stopped',calls:0};
  let calls=0,halt=null;
  const request=async(kind,ids,suffix)=>{
    const c=claim(db,runId+'/'+suffix,clock());
    if(c.state!=='reserved'){halt=c.state;return null;}
    calls++;let result;
    try{result=await source(kind,ids);}catch{result={state:'unavailable',reason:'read failure'};}
    const f=complete(db,c.id,result,clock(),{discovery:kind==='tokens'});
    if(f.state!=='complete'||result.state!=='ok'){halt=f.state!=='complete'?f.state:result.state;return null;}
    return result;
  };
  expire(db,clock());
  // Outcomes first; hard finite cap, missing work retained rather than silently dropped from denominator.
  const pools=duePools(db,clock());
  for(let i=0;i<Math.min(pools.length,50);i+=25){
    if(!await request('pairs',pools.slice(i,i+25),'follow-'+i))return {state:halt,calls};
    await pause(2000);
  }
  const profile=await request('profiles',[],'profiles');
  if(!profile)return {state:halt,calls};
  if(!profile.ids.length)return {state:'complete',calls,added:0};
  await pause(2000);
  const batch=await request('tokens',profile.ids,'tokens');
  if(!batch)return {state:halt,calls};
  return {state:'complete',calls}; // Decision + request acknowledgement committed in the same transaction.
}
