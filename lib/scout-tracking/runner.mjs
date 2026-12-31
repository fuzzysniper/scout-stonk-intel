import {need} from './crypto.mjs';
/** A long-lived server process or finite scheduled invocation. Never a browser timer.
 * No retries of a source attempt. Only new durable jobs may be claimed on later ticks.
 * Failed database/uncertain/STOP ends this process. Restart cannot reset SQL history. */
export async function runWorker({backend,enabled=false,signal,maxTicks=360,intervalMs=10000,
 pause=ms=>new Promise(resolve=>setTimeout(resolve,ms)),observe=()=>{}}={}){
 if(!enabled)return {status:'inactive',ticks:0};
 need(backend&&typeof backend.tick==='function'&&Number.isInteger(maxTicks)&&maxTicks>0&&maxTicks<=8640&&intervalMs>=2000&&intervalMs<=30000);
 let ticks=0;
 while(ticks<maxTicks&&!signal?.aborted){
  let r;try{r=await backend.tick();}catch{r={status:'database_unavailable'};}
  ticks++;const status=['inactive','stopped','uncertain','database_unavailable','committed','failed','idle','busy','rate_limited','budget','fenced'].includes(r.status)?r.status:'invalid';
  observe({version:'scout-worker-tick/1',status,ticks}); // No mint, owner, observation ID, URL or raw error.
  if(['inactive','stopped','uncertain','database_unavailable','invalid','fenced'].includes(status))return {status,ticks};
  if(ticks<maxTicks&&!signal?.aborted)await pause(intervalMs);
 }
 return {status:signal?.aborted?'interrupted':'bounded-complete',ticks};
}
