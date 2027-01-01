// Actual browser -> authenticated local HTTP -> PG18/TLS -> independent worker after browser closure.
// All observations/identities/session are explicitly synthetic; no provider traffic/artifact uploads.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {fork} from 'node:child_process';
import {once} from 'node:events';
import {setTimeout as wait} from 'node:timers/promises';
import {chromium} from '../../radar-ops/new-pairs/node_modules/playwright/index.mjs';
import {fixture} from './pg-fixture.mjs';
import {M,codec,owner} from './fixtures.mjs';
import {composeBackend} from '../../lib/scout-genesis/runtime.mjs';
import {tracking,performance} from '../../lib/scout-genesis/report.mjs';
test('browser closed; 5s entry / 15s followup survive separate process and PG restart; 30s continues', {timeout:65000},async()=>{
 const f=await fixture();let browser,server,child;
 const spawn=()=>{const p=fork(new URL('./worker-child.mjs',import.meta.url),{env:{PATH:process.env.PATH,NODE_ENV:'test'},stdio:['ignore','pipe','pipe','ipc']});p.on('message',r=>{if(r.status!=='idle')console.log(JSON.stringify({syntheticWorker:r.status,at:Date.now()}));});p.stderr.on('data',()=>console.log('synthetic worker stderr present; suppressed'));p.send(f.config('worker'));return p;};
 const committed=(p,deadline)=>new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('synthetic_worker_timeout')),Math.max(1,deadline-Date.now()));const handler=r=>{if(r.status==='committed'){clearTimeout(timer);p.off('message',handler);resolve(r);}if(['uncertain','stopped','store_unavailable'].includes(r.status)){clearTimeout(timer);reject(Error(r.status));}};p.on('message',handler);});
 const stop=async p=>{const exit=once(p,'exit');p.kill('SIGTERM');await exit;};
 try{
  await f.db.owner.query("UPDATE scout_genesis.control SET enabled=true,source_enabled=true,source_expires=clock_timestamp()+interval '2 days'");
  let origin,backend;
  server=createServer(async(req,res)=>{
   if(req.url==='/'){
    res.setHeader('Content-Type','text/html');res.setHeader('Set-Cookie','synthetic_session=yes; HttpOnly; SameSite=Strict; Path=/');res.end(`<!doctype html><html lang="en"><title>Synthetic GENESIS test</title><button id="check">Synthetic explicit check</button><output id="result"></output><script>check.onclick=async()=>{const r=await fetch('/api/scout-genesis',{method:'POST',headers:{'content-type':'application/json','x-scout-intent':'GENESIS_CHECK_AND_TRACK'},body:JSON.stringify({version:'genesis-check/1',requestId:crypto.randomUUID(),mint:'${M}'})});result.textContent=JSON.stringify(await r.json());}</script></html>`);return;
   }
   const chunks=[];for await(const c of req)chunks.push(c);const request=new Request(origin+req.url,{method:req.method,headers:req.headers,...(chunks.length?{body:Buffer.concat(chunks)}:{})});const r=await backend.check(request);res.writeHead(r.status,Object.fromEntries(r.headers));res.end(await r.text());
  });
  await new Promise(r=>server.listen(0,'127.0.0.1',r));origin='http://127.0.0.1:'+server.address().port;
  const pins={storageEnabled:true,origin,ownerSubject:'synthetic-owner',journalOwnerId:'synthetic-owner',issuer:'synthetic-test'},ownerIssuer={session:async req=>req.headers.get('cookie')==='synthetic_session=yes'?{ownerSubject:pins.ownerSubject,journalOwnerId:pins.journalOwnerId,issuer:pins.issuer,audience:origin,sessionId:'synthetic-session-1234',authenticatedAt:Date.now()-1000,expiresAt:Date.now()+60000}:null};
  backend=composeBackend({installation:pins,ownerIssuer,codec,stores:f.stores});
  browser=await chromium.launch({...(process.env.NEW_PAIRS_CHROMIUM?{executablePath:process.env.NEW_PAIRS_CHROMIUM}:{}),args:['--no-sandbox']});const page=await browser.newPage({viewport:{width:390,height:844}});await page.goto(origin);await page.click('#check');await page.waitForFunction(()=>document.querySelector('#result').textContent.includes('acceptedAt'));
  const ack=JSON.parse(await page.locator('#result').textContent());assert.equal(ack.status,'accepted');assert.equal(ack.primary,true);await browser.close();browser=null;const closedAt=Date.now();
  child=spawn();await committed(child,ack.acceptedAt+12000);await stop(child);child=null;
  let v=tracking(await f.stores.reader.step('view',{owner}),owner,codec);const r=v.rows[0];assert.equal(r.id,ack.observationId);assert(r.initial.receivedAt>closedAt);assert(r.initial.receivedAt>=ack.acceptedAt+5000&&r.initial.receivedAt<=ack.acceptedAt+10000);
  const before=(await f.db.owner.query('SELECT credits FROM scout_genesis.control')).rows[0].credits;
  await f.db.crashRestart();assert.equal((await f.db.owner.query('SELECT credits FROM scout_genesis.control')).rows[0].credits,before);
  child=spawn();await committed(child,ack.acceptedAt+22000);await stop(child);child=null;
  v=tracking(await f.stores.reader.step('view',{owner}),owner,codec);assert.equal(v.rows[0].checkpoints.find(j=>j.kind==='e0/15s').state,'done');assert.equal(v.rows[0].checkpoints.find(j=>j.kind==='e0/30s').state,'pending');
  child=spawn();await committed(child,ack.acceptedAt+37000);await stop(child);child=null;
  v=tracking(await f.stores.reader.step('view',{owner}),owner,codec);assert.equal(v.rows[0].checkpoints.find(j=>j.kind==='e0/30s').state,'done');assert.equal(v.rows[0].initial.receivedAt,r.initial.receivedAt);assert.equal(v.rows[0].checkpoints.filter(j=>j.state==='done').length,3);assert.equal(performance(v).genuinePrimaryCount,0);
  console.log(JSON.stringify({demo:'SYNTHETIC_LOCAL_ONLY',browserClosedBeforeCapture:true,workerProcesses:3,postgresRestart:true,entryDelayMs:r.initial.receivedAt-ack.acceptedAt,completedKinds:v.rows[0].checkpoints.filter(j=>j.state==='done').map(j=>j.kind),genuineN:0,sourceGo:false}));
 }finally{if(child){await stop(child).catch(()=>{});}if(browser)await browser.close();if(server){server.closeAllConnections();await new Promise(r=>server.close(r));}await wait(10);await f.close();}
});
