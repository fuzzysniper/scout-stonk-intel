// Load C's exact published bytes from an isolated git archive, never modify C's files.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {join} from 'node:path';
import {clientPorts} from '../../lib/scout-tracking/client.mjs';
import {open} from '../../radar-ops/new-pairs/journal.mjs';
import {report} from '../../radar-ops/new-pairs/report.mjs';
import {newPairsView} from '../../lib/scout-tracking/radar.mjs';
import {M,NOW} from './fixtures.mjs';
const root=process.env.SCOUT_C_CONTRACT;
assert(root,'exact C archive required; no silent skip');
const base=join(root,'experiments/creator-fees/private-preview/public/scout-mobile-c3');
const {readNewPairsReport}=await import(pathToFileURL(join(base,'new-pairs-adapter.mjs')));
const {createPrivateChecks}=await import(pathToFileURL(join(base,'private-checks.mjs')));
test('actual C #327 accepts unchanged raw public new-pairs/1 through B API projection',async()=>{
 const db=open(':memory:',{id:'synthetic-empty-test',mode:'public-research'});
 try{const raw=report(db,NOW),projection=newPairsView(raw,NOW);
 const p=clientPorts({enabled:true,fetcher:async url=>{assert.equal(url,'/api/radar-new-pairs');return Response.json(projection);}});
 const accepted=readNewPairsReport(await p.newPairsPort.read(),NOW);assert.equal(accepted.genuineSampleCount,0);assert.equal(accepted.authenticated,false);assert.equal(accepted.health.background,'unconfirmed');
 }finally{db.close();}
});
test('actual C private-save port accepts bound durable ack; retries keep request UUID',async()=>{
 let hits=0,notify;const once=()=>new Promise(r=>notify=r);let done=once();const id='00000000-0000-4000-8000-000000000001';
 const p=clientPorts({enabled:true,fetcher:async(url,o)=>{hits++;assert.equal(url,'/api/scout-tracking');assert.equal(o.method,'POST');assert.equal(o.credentials,'same-origin');const body=JSON.parse(o.body);assert.deepEqual(body,{version:'scout-private-check/1',requestId:id,mint:M});
 if(hits===1)return Response.json({status:'unavailable'},{status:503});return Response.json({version:body.version,status:'accepted',mint:M,requestId:id,observationId:'synthetic-durable-id',acceptedAt:NOW,background:'queued'});}});
 const c=createPrivateChecks({port:p.privatePort,clock:()=>NOW,id:()=>id,changed:()=>{if(['unavailable','confirmed'].includes(c.get(id)?.status))notify();}});
 c.begin(M);await done;assert.equal(c.get(id).status,'unavailable');done=once();c.retry(id);await done;assert.equal(c.get(id).status,'confirmed');assert.equal(c.get(id).ack.backgroundVerified,false);assert.equal(hits,2);
});
test('OFF and wrong acknowledgements never claim persistence; no client localStorage/CA query',async()=>{
 assert.equal(clientPorts().privatePort,null);
 const p=clientPorts({enabled:true,fetcher:async()=>Response.json({version:'scout-private-check/1',status:'accepted',requestId:'other',mint:M,background:'queued'})});await assert.rejects(p.privatePort.save({mint:M,checkId:'expected'}),/not confirmed/);
});
