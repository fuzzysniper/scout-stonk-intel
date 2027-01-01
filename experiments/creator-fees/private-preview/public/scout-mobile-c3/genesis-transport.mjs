import {genesisPort} from './genesis-client.mjs';
import {isMint} from '../scout-forensics/model.mjs';
export const uuid=x=>typeof x==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(x);
export function genesisReceipt(r,x){
 if(r?.version!=='genesis-check/1'||r.status!=='accepted'||!uuid(x.checkId)||r.requestId!==x.checkId||r.mint!==x.mint||!isMint(r.mint)||!uuid(r.observationId)||!Number.isSafeInteger(r.acceptedAt)||r.acceptedAt<=0||r.acceptedAt>253402300799999||typeof r.primary!=='boolean'||typeof r.duplicate!=='boolean'||r.background!=='not-verified'||r.sourceGo!==false)throw Error('Server acceptance could not be verified.');
 return {contractVersion:r.version,checkId:r.requestId,mint:r.mint,receiptId:r.observationId,savedAt:r.acceptedAt,durable:true,primary:r.primary,duplicate:r.duplicate,background:r.background,backgroundVerified:false};
}
export function createGenesisPort({enabled=false,fetcher=globalThis.fetch,timeoutMs=10000,maxBytes=2000000}={}){
 if(!enabled)return null;
 let active=0,total=0;
 async function request(path,o,signal,capture=()=>{}){
  if(globalThis.navigator?.onLine===false)throw Error('Offline. Previous receipts are last known.');
  if(!/^\/api\/scout-genesis(?:\/(?:index|health|performance)|\/check\/[a-f0-9-]{36})?$/.test(path)||o.credentials!=='same-origin'||o.redirect!=='error'||(o.method==='POST'&&path!=='/api/scout-genesis'))throw Error('Unsupported private request.');
  if(active>=2||total>=160)throw Error('Private request limit reached.');
  active++;total++;const controller=new AbortController(),abort=()=>controller.abort();
  signal?.addEventListener('abort',abort,{once:true});if(signal?.aborted)abort();
  let reader,timer;
  try{
   return await Promise.race([(async()=>{
    const r=await fetcher(path,{...o,signal:controller.signal});
    if(r.redirected||!r.headers.get('content-type')?.toLowerCase().startsWith('application/json'))throw Error('Private response unavailable.');
    if(Number(r.headers.get('content-length'))>maxBytes)throw Error('Private response too large.');
    reader=r.body?.getReader();if(!reader)throw Error('Private response missing.');
    let size=0;const chunks=[];
    for(;;){const v=await reader.read();if(v.done)break;size+=v.value.byteLength;if(size>maxBytes)throw Error('Private response too large.');chunks.push(v.value);}
    const bytes=new Uint8Array(size);let n=0;for(const c of chunks){bytes.set(c,n);n+=c.length;}
    const value=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));if(controller.signal.aborted)throw Error('Cancelled.');
    capture(value,r.status);return {ok:r.ok,status:r.status,json:async()=>value};
   })(),new Promise((_,reject)=>{timer=setTimeout(()=>{abort();reject(Error('Private request timed out.'));},timeoutMs);})]);
  }finally{active--;clearTimeout(timer);signal?.removeEventListener('abort',abort);abort();void reader?.cancel().catch(()=>{});}
 }
 const client=(signal,capture)=>genesisPort({enabled:true,fetcher:(path,o)=>request(path,o,signal,capture)});
 return Object.freeze({uiVersion:'scout-private-ui/1',contractVersion:'genesis-check/1',
  async save(x){let wire,status;try{await client(x.signal,(v,s)=>{wire=v;status=s;}).save({mint:x.mint,requestId:x.checkId,signal:x.signal});}
   catch{const error=Error('Tracking unavailable — retry');error.serviceInactive=status===503&&wire?.version==='genesis-tracking/1'&&wire.status==='inactive'&&wire.sourceGo===false&&wire.activation===false;throw error;}
   if(status!==202)throw Error('Server acceptance could not be verified.');return genesisReceipt(wire,x);
  },
  index:({signal}={})=>client(signal).index(),
  detail:({id,signal}={})=>client(signal).detail({id}),
  health:({signal}={})=>client(signal).health(),
  performance:({signal}={})=>client(signal).performance()
 });
}
