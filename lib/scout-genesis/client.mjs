// C-owned UI composes this NEW port explicitly; no mutation of legacy privatePort or local storage.
export function genesisPort({enabled=false,fetcher=globalThis.fetch}={}){
 if(!enabled)return null;
 const read=async(path,options={})=>{const r=await fetcher(path,{credentials:'same-origin',cache:'no-store',redirect:'error',...options});if(!r.ok)throw Error('Private GENESIS unavailable');return r.json();};
 return Object.freeze({version:'genesis-ui/1',async save({mint,requestId,signal}){
  const r=await read('/api/scout-genesis',{method:'POST',signal,headers:{'Content-Type':'application/json','X-Scout-Intent':'GENESIS_CHECK_AND_TRACK'},body:JSON.stringify({version:'genesis-check/1',requestId,mint})});
  if(r.version!=='genesis-check/1'||r.status!=='accepted'||r.requestId!==requestId||r.mint!==mint||!Number.isSafeInteger(r.acceptedAt)||typeof r.observationId!=='string')throw Error('Durable GENESIS save unconfirmed');return {...r,durable:true,backgroundVerified:false};
 },tracking:()=>read('/api/scout-genesis'),index:()=>read('/api/scout-genesis/index'),detail:({id})=>{if(!/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(id))throw Error('Invalid observation');return read('/api/scout-genesis/check/'+id);},health:()=>read('/api/scout-genesis/health'),performance:()=>read('/api/scout-genesis/performance'),stop:()=>read('/api/scout-genesis/stop',{method:'POST',headers:{'X-Scout-Intent':'STOP_GENESIS_TRACKING'}})});
}
