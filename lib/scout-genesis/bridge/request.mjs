import {mint} from '../protocol.mjs';
import {need} from '../crypto.mjs';
import {READ_PROFILE} from './read-profile.mjs';

// Same public host as pinned A. No endpoint, key, headers or URL may come from a browser.
export const PUBLIC_RPC='https://api.mainnet-beta.solana.com';
const exact=(x,ks)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).sort().join()===ks.slice().sort().join();
export function publicRpcRequest({enabled=false,fetcher=globalThis.fetch}={}){
 return async(plan,signal)=>{
  need(enabled===true&&typeof fetcher==='function','genesis_rpc_off');
  need(signal instanceof AbortSignal&&!signal.aborted,'genesis_rpc_aborted');
  need(exact(plan,['method','params'])&&plan.method==='getMultipleAccounts'&&Array.isArray(plan.params)&&plan.params.length===2,'genesis_rpc_plan');
  const [addresses,options]=plan.params;
  need(Array.isArray(addresses)&&addresses.length===7&&addresses.every(mint)&&new Set(addresses).size===7,'genesis_rpc_accounts');
  need(exact(options,['encoding','commitment'])&&options.encoding==='base64'&&options.commitment==='finalized','genesis_rpc_finality');
  try{
   return await fetcher(PUBLIC_RPC,{method:'POST',credentials:'omit',redirect:'error',cache:'no-store',
    headers:{'content-type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:1,method:plan.method,params:plan.params}),
    signal:AbortSignal.any([signal,AbortSignal.timeout(READ_PROFILE.timeoutMs)])});
  }catch{throw Error('genesis_rpc_unavailable');}
 };
}
