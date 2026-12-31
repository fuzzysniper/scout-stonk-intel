import {randomUUID} from 'node:crypto';
import {mint} from '../../radar-ops/new-pairs/contract.mjs';
import {decodeView,performance,health} from './performance.mjs';
const headers={'Content-Type':'application/json','Cache-Control':'private, no-store, max-age=0','Vary':'Cookie, Origin','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff'};
const reply=(status,value)=>new Response(JSON.stringify(value),{status,headers});
export const inactive=kind=>reply(503,{version:kind==='new-pairs'?'scout-new-pairs-api/1':kind==='health'?'scout-tracking-health/1':kind==='performance'?'scout-private-performance/1':'scout-private-tracking/1',status:'inactive',asOf:Date.now(),sourceGo:false,activation:false});
const uuid=x=>typeof x==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(x);
async function body(req){
 if(req.headers.get('content-type')!=='application/json'||req.headers.has('content-encoding')||Number(req.headers.get('content-length')??0)>512||!req.body)throw Error();
 const reader=req.body.getReader();let length=0;const parts=[];let timer;
 try{return await Promise.race([(async()=>{for(;;){const r=await reader.read();if(r.done)break;length+=r.value.length;if(length>512)throw Error();parts.push(r.value);}const raw=new TextDecoder('utf8',{fatal:true}).decode(Buffer.concat(parts));const x=JSON.parse(raw);if(!x||Array.isArray(x)||Object.keys(x).sort().join()!=='mint,requestId,version'||x.version!=='scout-private-check/1'||!mint(x.mint)||!uuid(x.requestId))throw Error();return x;})(),new Promise((_r,reject)=>{timer=setTimeout(()=>reject(Error()),1000);})]);}finally{clearTimeout(timer);reader.cancel().catch(()=>{});}
}
export function privateHandler(kind,{enabled=false,owner,codec,stores,clock=Date.now}={}){
 return async req=>{
  if(!enabled)return inactive(kind);
  const method=kind==='check'?'POST':kind==='stop'?'POST':'GET';
  if(req.method!==method)return reply(405,{error:'method_not_allowed'});
  const cap=await owner.verify(req),context=owner.inspect(cap,req);if(!context)return reply(403,{error:'owner_session_required'});
  try{
   const ownerTag=codec.tag('owner',context.subject);
   if(kind==='check'){
    let x;try{x=await body(req);}catch{return reply(400,{error:'invalid_check'});}
    if(req.headers.get('x-scout-intent')!=='CHECK_AND_TRACK'||!owner.inspect(cap,req))return reply(403,{error:'intent_or_session_required'});
    const id=randomUUID();const result=await stores.ingest.step('enqueue',{id,owner:ownerTag,requestId:x.requestId,mintTag:codec.tag('mint',ownerTag,x.mint),sealed:codec.seal(ownerTag,id,'input',{mint:x.mint})});
    if(result.status!=='accepted')return reply(result.status==='conflict'?409:503,{status:result.status});
    return reply(202,{version:'scout-private-check/1',status:'accepted',requestId:x.requestId,mint:x.mint,observationId:result.id,acceptedAt:Date.parse(result.at),primary:result.primary,duplicate:result.duplicate,background:result.background,sourceGo:false});
   }
   if(kind==='stop'){
    if(req.headers.get('x-scout-intent')!=='STOP_PRIVATE_TRACKING'||req.body!==null||req.headers.has('content-encoding'))return reply(400,{error:'intent_required'});
    return reply(200,await stores.stopper.step('stop',{}));
   }
   if(kind==='health')return reply(200,health(await stores.reader.step('health',{owner:ownerTag}),clock()));
   const result=decodeView(await stores.reader.step('view',{owner:ownerTag}),ownerTag,codec,clock());
   return reply(200,kind==='performance'?performance(result):result);
  }catch{return reply(503,{status:'unavailable',sourceGo:false});}
 };
}
