
import {isMint} from './model.mjs';
export function createClient({fetcher=globalThis.fetch,clock=Date.now,offline=false,protocol=globalThis.location?.protocol}={}){
 const allowed=new Set(['radar','discover','market','intel','lookup','profile','wave']);
 let active=0,calls=0,bytes=0;const last=new Map(),idleWaiters=new Set();
 return {
  idle(signal){
   if(signal?.aborted)return Promise.reject(Error('Canceled'));
   if(active===0)return Promise.resolve();
   return new Promise((resolve,reject)=>{
    const finish=error=>{clearTimeout(timer);idleWaiters.delete(wake);signal?.removeEventListener('abort',abort);error?reject(error):resolve();};
    const wake=()=>finish(),abort=()=>finish(Error('Canceled'));
    const timer=setTimeout(()=>finish(Error('Previous reads did not settle. Retry manually.')),35000);
    idleWaiters.add(wake);signal?.addEventListener('abort',abort,{once:true});
   });
  },
  async get(route,mint=null,signal){
   if(offline||!['https:','http:'].includes(protocol))throw Error('Offline review: no source request was made.');
   if(!allowed.has(route)||(!['radar','discover'].includes(route)&&!isMint(mint)))throw Error('Unsupported read');
   const id=route+':'+(mint||''),now=clock();
   if(last.has(id)&&now-last.get(id)<10000)throw Error('Wait ten seconds before repeating this read.');
   if(active>=2||calls>=40||bytes>=10485760)throw Error('Read budget reached. No automatic retry.');
   if(signal?.aborted)throw Error('Canceled');
   active++;calls++;last.set(id,now);
   const controller=new AbortController(),abort=()=>controller.abort();
   signal?.addEventListener('abort',abort,{once:true});
   const timer=setTimeout(abort,35000);
   try{
    const response=await fetcher('/api/'+route+(mint?'?mint='+encodeURIComponent(mint):''),{method:'GET',headers:{'X-Scout':'inspect'},credentials:'same-origin',cache:'no-store',redirect:'error',signal:controller.signal});
    if(!response.ok)throw Error(response.status===401||response.status===403?'Protected preview access required.':response.status===429?'Provider busy. Retry manually later.':'Evidence unavailable ('+response.status+').');
    if(!response.headers.get('content-type')?.includes('application/json'))throw Error('Expected protected JSON response.');
    const reader=response.body.getReader(),parts=[];let size=0;
    try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;bytes+=value.length;if(size>2097152||bytes>10485760)throw Error('Evidence response too large.');parts.push(value);}}finally{await reader.cancel().catch(()=>{});}
    const buffer=new Uint8Array(size);let pos=0;for(const part of parts){buffer.set(part,pos);pos+=part.length;}
    const data=JSON.parse(new TextDecoder().decode(buffer));
    if(signal?.aborted)throw Error('Canceled');
    if(mint&&data.mint!==mint)throw Error('Response mint mismatch.');
    return data;
   }finally{controller.abort();clearTimeout(timer);signal?.removeEventListener('abort',abort);active--;if(active===0)for(const wake of [...idleWaiters])wake();}
  },
  budget(){return {calls,bytes,active,maxCalls:40};}
 };
}
