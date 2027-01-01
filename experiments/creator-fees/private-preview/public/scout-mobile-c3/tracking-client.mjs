// Optional B→C browser transport only. No storage, private keys, source access or auto-enrollment.
// C owns installation in private-port.mjs; that file remains untouched in this PR.
export function clientPorts({enabled=false,fetcher=globalThis.fetch}={}){
 if(!enabled)return {privatePort:null,newPairsPort:null};
 const read=async(path,options={})=>{
  const r=await fetcher(path,{credentials:'same-origin',cache:'no-store',redirect:'error',...options});
  if(!r.ok)throw Error('Private service unavailable');const value=await r.json();return value;
 };
 return {privatePort:{uiVersion:'scout-private-ui/1',contractVersion:'scout-private-check/1',
  async save({mint,checkId,signal}){
   const r=await read('/api/scout-tracking',{method:'POST',signal,headers:{'Content-Type':'application/json','X-Scout-Intent':'CHECK_AND_TRACK'},body:JSON.stringify({version:'scout-private-check/1',requestId:checkId,mint})});
   if(r.version!=='scout-private-check/1'||r.status!=='accepted'||r.requestId!==checkId||r.mint!==mint||r.background!=='queued'||!Number.isSafeInteger(r.acceptedAt)||typeof r.observationId!=='string')throw Error('Durable save was not confirmed');
   return {contractVersion:r.version,checkId,mint,durable:true,receiptId:r.observationId,savedAt:r.acceptedAt,backgroundVerified:false};
  },tracking:({signal}={})=>read('/api/scout-tracking',{signal}),health:({signal}={})=>read('/api/scout-tracking/health',{signal}),performance:({signal}={})=>read('/api/scout-tracking/performance',{signal}),
  stop:({signal}={})=>read('/api/scout-tracking/stop',{method:'POST',signal,headers:{'X-Scout-Intent':'STOP_PRIVATE_TRACKING'}})},
  newPairsPort:{async read({signal}={}){const r=await read('/api/radar-new-pairs',{signal});if(r.version!=='scout-new-pairs-api/1'||r.status!=='available'||r.report?.mode!=='public-research')throw Error('Public research unavailable');return r.report;}}};
}
