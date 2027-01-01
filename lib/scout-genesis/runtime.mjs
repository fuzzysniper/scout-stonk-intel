import {privateHandler,inactive} from './http.mjs';
import {ownerBoundary} from '../scout-tracking/owner.mjs';
import {genesisCodec,need} from './crypto.mjs';
import {A_CONTRACT} from './protocol.mjs';
export const INSTALLATION=Object.freeze({storageEnabled:false,sourceEnabled:false,project:'prj_OaA9snVrMUkpXuz6cMSKfSZ6fx5Q',origin:null,gitSha:null,ownerSubject:null,journalOwnerId:null,issuer:null});

export function composeBackend({installation,ownerIssuer,codec,stores,clock=Date.now}){
 const owner=ownerBoundary(ownerIssuer,installation,clock),options={enabled:installation.storageEnabled,owner,codec,stores,clock};
 return Object.freeze(Object.fromEntries(['check','tracking','performance','health','stop','index','detail'].map(k=>[k,privateHandler(k,options)])));
}
export function installBackend({ownerIssuer,key,stores,env=process.env}){
 need(INSTALLATION.storageEnabled&&A_CONTRACT.commit!==null,'genesis_installation_off');
 need(env.VERCEL==='1'&&env.VERCEL_ENV==='preview'&&env.VERCEL_PROJECT_ID===INSTALLATION.project&&env.VERCEL_GIT_COMMIT_SHA===INSTALLATION.gitSha&&'https://'+env.VERCEL_URL===INSTALLATION.origin,'genesis_host_hold');
 need(['ingest','reader','worker','stopper'].every(k=>typeof stores[k]?.step==='function'));
 return composeBackend({installation:INSTALLATION,ownerIssuer,codec:genesisCodec(key),stores});
}
let backend=null;
export function bindBackend(value){need(INSTALLATION.storageEnabled&&backend===null&&value&&typeof value.check==='function','genesis_binding_off');backend=value;}
export const route=kind=>req=>!INSTALLATION.storageEnabled||!backend?inactive(kind):backend[kind](req);
