import {clientPorts} from './tracking-client.mjs';
import {isMint} from '../scout-forensics/model.mjs';
const paths=new Set(['/api/scout-tracking','/api/scout-tracking/health','/api/scout-tracking/performance','/api/scout-tracking/stop','/api/radar-new-pairs']);
const uuid=x=>typeof x==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(x);
export function receipt329(r,request){
 if(r?.version!=='scout-private-check/1'||r.status!=='accepted'||!uuid(request.checkId)||r.requestId!==request.checkId||r.mint!==request.mint||!isMint(r.mint)||!uuid(r.observationId)||!Number.isSafeInteger(r.acceptedAt)||r.acceptedAt<=0||r.acceptedAt>253402300799999||typeof r.primary!=='boolean'||typeof r.duplicate!=='boolean'||!['queued','blocked'].includes(r.background)||r.sourceGo!==false)throw Error('Durable save was not confirmed.');
 return {contractVersion:r.version,checkId:r.requestId,mint:r.mint,durable:true,receiptId:r.observationId,savedAt:r.acceptedAt,primary:r.primary,duplicate:r.duplicate,background:r.background,backgroundVerified:false};
}
export function createTrackingPorts({enabled=false,fetcher=globalThis.fetch,timeoutMs=10000,maxBytes=2000000}={}){
 if(!enabled)return clientPorts();
 let active=0,total=0;
 async function request(path,options={},capture=()=>{}){
  if(!paths.has(path)||options.credentials!=='same-origin'||options.redirect!=='error')throw Error('Unsupported private request.');
  if(active>=2||total>=120)throw Error('Private request limit reached.');active++;total++;
  const ctrl=new AbortController(),abort=()=>ctrl.abort();options.signal?.addEventListener('abort',abort,{once:true});if(options.signal?.aborted)ctrl.abort();
  const timer=setTimeout(abort,timeoutMs);let reader;
  try{
   const r=await fetcher(path,{...options,signal:ctrl.signal});
   if(r.redirected||!r.headers.get('content-type')?.toLowerCase().startsWith('application/json'))throw Error('Private service unavailable.');
   if(Number(r.headers.get('content-length'))>maxBytes)throw Error('Report exceeds the display limit.');
   reader=r.body?.getReader();if(!reader)throw Error('Private service unavailable.');
   let size=0;const chunks=[];
   for(;;){const v=await reader.read();if(v.done)break;size+=v.value.byteLength;if(size>maxBytes)throw Error('Report exceeds the display limit.');chunks.push(v.value);}
   const bytes=new Uint8Array(size);let n=0;for(const chunk of chunks){bytes.set(chunk,n);n+=chunk.length;}
   const data=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));capture(data,r.status);
   if(ctrl.signal.aborted)throw Error('Request cancelled.');
   return {ok:r.ok,status:r.status,json:async()=>data};
  }catch{throw Error('Private service unavailable. Refresh or retry explicitly.');}
  finally{active--;clearTimeout(timer);options.signal?.removeEventListener('abort',abort);void reader?.cancel().catch(()=>{});}
 }
 const ports=clientPorts({enabled:true,fetcher:request});
 const original=ports.privatePort;
 return {newPairsPort:ports.newPairsPort,privatePort:{...original,
  async save(input){
   let wire=null,status=null;
   const bound=clientPorts({enabled:true,fetcher:(path,o)=>request(path,o,(v,s)=>{wire=v;status=s;})});
   try{await bound.privatePort.save(input);}
   catch{
    // B accepts a durable queued OR blocked row; its v1 browser helper only maps queued.
    // Preserve the accepted blocked receipt without treating it as worker availability.
    if(status!==202||wire?.background!=='blocked'){
     const error=Error('Tracking unavailable — retry');
     error.serviceInactive=status===503&&wire?.version==='scout-private-tracking/1'&&wire.status==='inactive'&&wire.sourceGo===false&&wire.activation===false;
     throw error;
    }
   }
   if(status!==202)throw Error('Durable save was not confirmed.');
   return receipt329(wire,input);
  }
 }};
}
