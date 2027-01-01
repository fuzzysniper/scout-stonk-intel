// Disposable local-only integration. No hosted DB, owner credential or provider traffic.
import {createServer} from 'node:http';import {readFile} from 'node:fs/promises';import {pathToFileURL} from 'node:url';import {resolve} from 'node:path';
const B=process.env.SCOUT_B_GENESIS;if(!B)throw Error('Pinned B checkout required');const load=p=>import(pathToFileURL(resolve(B,p)));
const {fixture}=await load('tests/scout-genesis/pg-fixture.mjs'),{codec,evidence,P,P2}=await load('tests/scout-genesis/fixtures.mjs'),{composeBackend}=await load('lib/scout-genesis/runtime.mjs'),{tick,notifyGraduation}=await load('lib/scout-genesis/worker.mjs');
const f=await fixture(),origin='http://127.0.0.1:4184',root=new URL('../../private-preview/public/',import.meta.url);
await f.db.owner.query("UPDATE scout_genesis.control SET enabled=true,source_enabled=true,source_expires=clock_timestamp()+interval '2 days'");
const pins={storageEnabled:true,origin,ownerSubject:'synthetic-owner',journalOwnerId:'synthetic-owner',issuer:'synthetic-test'};
const ownerIssuer={session:async req=>req.headers.get('cookie')?.includes('scout_synthetic_owner=local-only')?{ownerSubject:pins.ownerSubject,journalOwnerId:pins.journalOwnerId,issuer:pins.issuer,audience:origin,sessionId:'synthetic-session-1234',authenticatedAt:Date.now()-1000,expiresAt:Date.now()+60000}:null};
const backend=composeBackend({installation:pins,ownerIssuer,codec,stores:f.stores});
let work=Promise.resolve();
const bridgeMode=process.env.SCOUT_BRIDGE==='true';let binding=null,wirePhase='PRE_BOND';
if(bridgeMode){const {loadPinnedAdapter,createBridgeBinding}=await load('lib/scout-genesis/bridge/adapter.mjs'),{rpcFixture}=await load('tests/scout-genesis-bridge/fixtures.mjs');const published=await loadPinnedAdapter(process.env.SCOUT_GENESIS_A);binding=createBridgeBinding({published,enabled:true,synthetic:true,rights:'synthetic',request:async()=>Response.json(rpcFixture(published,{stage:wirePhase,slot:wirePhase==='PRE_BOND'?200:201}))});}
const source={capture:async(ctx,read)=>{if(binding){wirePhase=ctx.kind==='e0/initial'?'PRE_BOND':'POST_BOND';return binding.source.capture(ctx,read);}await read('state');const now=Date.now(),graduated=ctx.kind==='e0/event'||ctx.kind.startsWith('e1/');return evidence(now,{mint:ctx.mint,classification:'WATCH',...(graduated?{pool:P2,stage:'POST_BOND',graduation:{mint:ctx.mint,fromPool:P,toPool:P2,identityVerified:true,occurredAt:now,responseHash:'a'.repeat(64)}}:{})});}};
const server=createServer(async(req,res)=>{
 try{
 const path=new URL(req.url,origin).pathname;
 if(path==='/__synthetic_worker'&&req.method==='POST'&&req.headers['x-local-synthetic']==='1'){
  work=work.then(()=>tick({enabled:true,store:f.stores.worker,codec,source,transport:binding?.transport||{read:async()=>({synthetic:true})},...(binding?{readTimeoutMs:binding.readTimeoutMs}:{}),synthetic:true}));const r=await work;res.setHeader('Content-Type','application/json');res.end(JSON.stringify(r));return;
 }
 if(path.startsWith('/__synthetic_graduation/')&&req.method==='POST'&&req.headers['x-local-synthetic']==='1'){
  const id=path.split('/').at(-1),r=await notifyGraduation({enabled:true,store:f.stores.worker,id,verifiedEvent:true});res.setHeader('Content-Type','application/json');res.end(JSON.stringify(r));return;
 }
 if(path.startsWith('/api/scout-genesis')){
  const chunks=[];for await(const c of req)chunks.push(c);const request=new Request(origin+req.url,{method:req.method,headers:req.headers,...(chunks.length?{body:Buffer.concat(chunks)}:{})});
  const kind=path==='/api/scout-genesis'?(req.method==='POST'?'check':'tracking'):path.includes('/check/')?'detail':path.split('/').at(-1);
  if(!backend[kind]){res.writeHead(404);res.end();return;}const r=await backend[kind](request);res.writeHead(r.status,Object.fromEntries(r.headers));res.end(await r.text());return;
 }
 const file=/^\/(scout-mobile-c3|scout-forensics)\/(?:[a-z-]+\.mjs)?$/.test(path)?new URL(path.slice(1)+(path.endsWith('/')?'index.html':''),root):null;
 if(!file){res.writeHead(404);res.end('Unavailable');return;}
 let body=await readFile(file,'utf8');if(path.endsWith('/'))body=body.replace('</head>','<style>#demo-banner{display:block!important}</style></head>');
 res.setHeader('Content-Type',path.endsWith('.mjs')?'text/javascript':'text/html');res.setHeader('Cache-Control','no-store');res.end(body);
 }catch{res.writeHead(503,{'Content-Type':'application/json'});res.end('{"status":"local_synthetic_unavailable"}');}
});
server.listen(4184,'127.0.0.1');
async function close(){server.closeAllConnections();await new Promise(r=>server.close(r));await work.catch(()=>{});await f.close();process.exit(0);}
process.on('SIGTERM',close);process.on('SIGINT',close);
