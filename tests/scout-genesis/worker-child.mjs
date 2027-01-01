// Synthetic subprocess only: refuses non-loopback DB, receives no environment/provider credential.
import {checkServerIdentity} from 'node:tls';
import {StrictTrackingClient} from '../../lib/scout-tracking/native.mjs';
import {postgresStore,attest} from '../../lib/scout-genesis/store.mjs';
import {runWorker} from '../../lib/scout-genesis/worker.mjs';
import {codec,syntheticSource,syntheticTransport} from './fixtures.mjs';
const abort=new AbortController();process.on('SIGTERM',()=>abort.abort());
process.once('message',async x=>{
 if(process.env.NODE_ENV!=='test'||x.host!=='localhost'||x.database!=='postgres'||x.password!=='SYNTHETIC_GENESIS_ONLY')throw Error('synthetic_only');
 const config={...x,ssl:{...x.ssl,checkServerIdentity}};
 const store=postgresStore({role:'worker',open:async()=>{const c=new StrictTrackingClient(config);await c.connect();return c;},verify:c=>attest(c,'worker','postgres')});
 try{await runWorker({enabled:true,store,codec,source:syntheticSource,transport:syntheticTransport,synthetic:true,signal:abort.signal,maxTicks:100,onStatus:r=>process.send?.(r)});process.exitCode=0;}catch{process.exitCode=1;}finally{process.disconnect();}
});
