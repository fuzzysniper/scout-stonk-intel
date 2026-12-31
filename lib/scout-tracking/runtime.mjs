import {privateHandler,inactive} from './http.mjs';
import {ownerBoundary} from './owner.mjs';
import {privateCodec,need} from './crypto.mjs';
import {tick} from './worker.mjs';
import {sourceAdapter} from './sources.mjs';
import {newPairsView} from './radar.mjs';
export const INSTALLATION=Object.freeze({storageEnabled:false,sourceEnabled:false,project:'prj_OaA9snVrMUkpXuz6cMSKfSZ6fx5Q',origin:null,gitSha:null,ownerSubject:null,journalOwnerId:null,issuer:null});
const headers={'Content-Type':'application/json','Cache-Control':'private, no-store','Vary':'Cookie, Origin','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff'};
/** Explicit server composition: reuse existing genuine issuer.session and verified native ports.
 * No header/body/env variable can install this backend. No new login or signer is created here. */
export function composeBackend({installation,ownerIssuer,codec,stores,publicStore,source=sourceAdapter(),clock=Date.now}){
 const owner=ownerBoundary(ownerIssuer,installation,clock);
 const options={enabled:installation.storageEnabled,owner,codec,stores,clock};
 return Object.freeze({check:privateHandler('check',options),tracking:privateHandler('tracking',options),performance:privateHandler('performance',options),health:privateHandler('health',options),stop:privateHandler('stop',options),
  async newPairs(req){if(!installation.storageEnabled)return inactive('new-pairs');if(req.method!=='GET')return new Response('{}',{status:405,headers});const cap=await owner.verify(req);if(!owner.inspect(cap,req))return new Response('{}',{status:403,headers});try{const r=await publicStore.read();return new Response(JSON.stringify(newPairsView(r,clock())),{headers});}catch{return new Response(JSON.stringify({version:'scout-new-pairs-api/1',status:'unavailable',shortlist:[]}),{status:503,headers});}},
  tick:()=>tick({enabled:installation.storageEnabled&&installation.sourceEnabled,store:stores.worker,codec,source,clock})});
}
/** Concrete wiring helper for the approved host bootstrap. It accepts no browser input.
 * Creating credentials/issuer/database ports and enabling either code flag are separate owner decisions. */
export function installBackend({ownerIssuer,key,stores,publicStore,env=process.env}){
 need(INSTALLATION.storageEnabled,'tracking_installation_off');
 need(env.VERCEL==='1'&&env.VERCEL_ENV==='preview'&&env.VERCEL_PROJECT_ID===INSTALLATION.project&&env.VERCEL_GIT_COMMIT_SHA===INSTALLATION.gitSha&&'https://'+env.VERCEL_URL===INSTALLATION.origin,'tracking_host_hold');
 need(stores&&['ingest','reader','worker','stopper'].every(k=>typeof stores[k]?.step==='function'));
 return composeBackend({installation:INSTALLATION,ownerIssuer,codec:privateCodec(key),stores,publicStore});
}
// A reviewed host bootstrap must explicitly supply an already-authenticated issuer and native ports.
// Until that integration is installed, endpoints cannot manufacture an authenticated owner.
let backend=null;
export function bindBackend(value){need(INSTALLATION.storageEnabled&&backend===null&&value&&typeof value.check==='function','tracking_binding_off');backend=value;}
export const route=kind=>req=>!INSTALLATION.storageEnabled||!backend?inactive(kind):backend[kind](req);
