
import {isMint} from '../scout-forensics/model.mjs';
export const PRIVATE_UI='scout-private-ui/1'; // Frontend interface; actual B /1 transport is bound separately.
const validText=x=>typeof x==='string'&&x.length>0&&x.length<=160;
export function createPrivateChecks({port=null,clock=Date.now,id=()=>crypto.randomUUID(),changed=()=>{},timeoutMs=10000}={}){
 const entries=new Map();let active=0,generation=0;
 const set=(r,patch)=>{Object.assign(r,patch);changed();};
 async function attempt(r){
  if(r.status==='saving'||r.status==='confirmed')return;
  if(active>=2){set(r,{status:'unavailable',reason:'Another check is still saving. Retry when it finishes.'});return;}
  const g=generation;set(r,{status:'saving',reason:null});active++;let timer;const controller=new AbortController();
  try{
   if(!port||port.uiVersion!==PRIVATE_UI||!validText(port.contractVersion)||typeof port.save!=='function')throw Error('Private tracking is not connected.');
   const ack=await Promise.race([port.save({mint:r.mint,checkId:r.checkId,requestedAt:r.at,signal:controller.signal}),new Promise((_,reject)=>{timer=setTimeout(()=>{controller.abort();reject(Error('Save was not confirmed. Retry uses the same check identity.'));},timeoutMs);})]);
   if(g!==generation)return;
   if(ack?.checkId!==r.checkId||ack.mint!==r.mint||ack.contractVersion!==port.contractVersion||ack.durable!==true||!validText(ack.receiptId)||!Number.isSafeInteger(ack.savedAt)||ack.savedAt<=0||ack.savedAt>253402300799999)throw Error('Server confirmation could not be verified.');
   set(r,{status:'confirmed',ack,reason:null});
  }catch(e){if(g===generation)set(r,{status:'unavailable',reason:e.message||'Save unavailable.',serviceInactive:e.serviceInactive===true});}
  finally{clearTimeout(timer);controller.abort();active--;}
 }
 return {
  begin(mint,{origin='manual',name=null}={}){
   if(!isMint(mint))throw Error('Invalid mint');
   if(entries.size>=100)throw Error('This tab has reached its check limit.');
   const r={checkId:id(),mint,at:clock(),origin,name,status:'queued',reason:null,ack:null};
   entries.set(r.checkId,r);r.pending=attempt(r);return r.checkId;
  },
  retry(checkId){const r=entries.get(checkId);if(r)r.pending=attempt(r);},
  enrich(checkId,item){const r=entries.get(checkId);if(r&&r.mint===item.mint){r.name=item.row?.symbol;r.item=item;changed();}},
  settled(checkId){return entries.get(checkId)?.pending||Promise.resolve();},
  rows(){return [...entries.values()];},get(checkId){return entries.get(checkId)||null;},
  clear(){generation++;entries.clear();changed();}
 };
}
export function trackingLabel(entry,active=false){if(entry?.status==='confirmed'&&entry.ack?.contractVersion==='genesis-check/1')return 'Saved ✓ · server accepted tracking; worker unconfirmed';return entry?.status==='confirmed'?(entry.ack?.background==='blocked'?'Saved · collection blocked':active?'Tracking automatically ✓':'Saved ✓ · collection unconfirmed'):entry?.status==='saving'?'Saving…':'Tracking unavailable — retry';}
export function radarPreference(storage){
 const key='scout.radar.mode.v1';
 return {read(){try{const value=storage.getItem(key);return ['second','graduation'].includes(value)?value:'new';}catch{return 'new';}},
 write(value){if(!['new','graduation','second'].includes(value))return;try{storage.setItem(key,value);}catch{/* private browsing: keep the in-memory selection */}}};
}
