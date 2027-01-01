// Bounded native sampler for provider acceptance, independent of the phone UI.
import {verifyPump} from './protocol.mjs';
import {getFlow} from './trades.mjs';
import {setTimeout as wait} from 'node:timers/promises';
const t0 = Date.now();
for(const seconds of [0,15,30,60,180,300]){
  await wait(Math.max(0,t0+seconds*1000-Date.now()));
  const snapshot=await verifyPump(process.argv[2]);
  const receivedAt=Date.parse(snapshot.observedAt);
  const flow=snapshot.pool?await getFlow(snapshot.mint,snapshot.pool):null;
  console.log(JSON.stringify({seconds,t0,lateBy:receivedAt-t0-seconds*1000,snapshot,flow}));
}
