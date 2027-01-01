// Synthetic isolated subprocess; no environment/provider credentials and no external fetch.
import {checkServerIdentity} from 'node:tls';
import {setTimeout as wait} from 'node:timers/promises';
import {StrictTrackingClient} from '../../lib/scout-tracking/native.mjs';
import {postgresStore,attest} from '../../lib/scout-genesis/store.mjs';
import {runWorker} from '../../lib/scout-genesis/worker.mjs';
import {loadPinnedAdapter,createBridgeBinding} from '../../lib/scout-genesis/bridge/adapter.mjs';
import {codec} from '../scout-genesis/fixtures.mjs';
import {rpcFixture} from './fixtures.mjs';
const abort=new AbortController();process.on('SIGTERM',()=>abort.abort());
globalThis.fetch=async()=>{throw Error('external_fetch_forbidden_in_synthetic_test');};
process.once('message',async({config:x,directory,stage,fail=false})=>{
 if(process.env.NODE_ENV!=='test'||x.host!=='localhost'||x.database!=='postgres'||x.password!=='SYNTHETIC_GENESIS_ONLY')throw Error('synthetic_only');
 const published=await loadPinnedAdapter(directory),config={...x,ssl:{...x.ssl,checkServerIdentity}};
 const store=postgresStore({role:'worker',open:async()=>{const c=new StrictTrackingClient(config);await c.connect();return c;},verify:c=>attest(c,'worker','postgres')});
 const binding=createBridgeBinding({published,enabled:true,synthetic:true,rights:'synthetic',request:async(_plan,signal)=>{
  // Longer than the parent's 750ms cap; remains within the selected 4500ms profile and SQL window.
  await wait(1000,undefined,{signal});return fail?new Response('',{status:503}):Response.json(rpcFixture(published,{stage,slot:stage==='POST_BOND'?201:200}));
 }});
 try{await runWorker({enabled:true,store,codec,...binding,synthetic:true,signal:abort.signal,maxTicks:100,onStatus:r=>process.send?.(r)});process.exitCode=0;}catch{process.exitCode=1;}finally{process.disconnect();}
});
