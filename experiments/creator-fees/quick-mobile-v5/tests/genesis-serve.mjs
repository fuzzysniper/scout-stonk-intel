// LOCAL/SYNTHETIC browser integration only. Real B HTTP/PG/TLS/source parser/worker.
// All provider bytes below are fictional. No provider transport is installed.
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {join} from 'node:path';
import assert from 'node:assert/strict';
import {bootFixture} from './genesis-pg-fixture.mjs';
const root=process.env.SCOUT_B_CONTRACT,origin='http://127.0.0.1:4182';
assert(root);const fromB=path=>import(pathToFileURL(join(root,path)));
const [{composeBackend},{sourceAdapter},{codec},{open},{report}]=await Promise.all([fromB('lib/scout-tracking/runtime.mjs'),fromB('lib/scout-tracking/sources.mjs'),fromB('tests/scout-tracking/fixtures.mjs'),fromB('radar-ops/new-pairs/journal.mjs'),fromB('radar-ops/new-pairs/report.mjs')]);
const fixture=await bootFixture(),{db,stores}=fixture;
await db.owner.query("UPDATE scout_tracking.control SET enabled=true,source_enabled=true,source_expires=clock_timestamp()+interval '1 hour'");
const pool='11111111111111111111111111111113',quote='So11111111111111111111111111111111111111112';
let currentMint=null,sourceCalls=0;
const pair=m=>({chainId:'solana',pairAddress:pool,baseToken:{address:m},quoteToken:{address:quote},marketCap:25000,liquidity:{usd:20000},priceUsd:'1',volume:{m5:1200},txns:{m5:{buys:20,sells:10}}});
const source=sourceAdapter({read:async(kind,key)=>{
 sourceCalls++;const at=Date.now();currentMint=key.mint;
 const data=kind==='asset'?[{id:key.mint,name:'LOCAL SYNTHETIC · B329',symbol:'PG DEMO',updatedAt:new Date(at).toISOString(),createdAt:new Date(at-120000).toISOString(),liquidity:20000,mcap:25000,audit:{mintAuthorityDisabled:true,freezeAuthorityDisabled:true,botHoldersPercentage:5},stats5m:{buyVolume:800,sellVolume:400,numBuys:20,numSells:10}}]:kind==='pools'?[pair(key.mint)]:kind==='quote'?{pairs:[pair(key.mint)]}:null;
 assert(data,'unexpected synthetic source operation');return {state:'ok',data,source:{provider:kind==='asset'?'jupiter':'dexscreener',receivedAt:at,sourceAt:null,responseHash:'a'.repeat(64)}};
}});
const journal=open(':memory:',{id:'synthetic-empty-public-report',mode:'public-research'});
const backend=composeBackend({installation:{storageEnabled:true,sourceEnabled:true,origin,ownerSubject:'synthetic-owner',journalOwnerId:'synthetic-owner',issuer:'synthetic-issuer'},ownerIssuer:{session:async r=>r.headers.get('cookie')?.includes('scout_synthetic_owner=local-only')?{ownerSubject:'synthetic-owner',journalOwnerId:'synthetic-owner',issuer:'synthetic-issuer',audience:origin,sessionId:'synthetic-session-12345',authenticatedAt:Date.now()-1000,expiresAt:Date.now()+60000}:null},codec,stores,publicStore:{read:async()=>report(journal,Date.now())},source});
const publicRoot=new URL('../../private-preview/public/',import.meta.url);
const routes={'/api/scout-tracking':r=>backend[r.method==='POST'?'check':'tracking'](r),'/api/scout-tracking/health':backend.health,'/api/scout-tracking/performance':backend.performance,'/api/scout-tracking/stop':backend.stop,'/api/radar-new-pairs':backend.newPairs};
const server=createServer(async(req,res)=>{
 try{
  const url=new URL(req.url,origin),path=url.pathname;assert(url.origin===origin);
  if(path==='/__synthetic_worker'&&req.method==='POST'){
   // Test driver only, not served by the product or bundled in review HTML.
   const result=await backend.tick();res.setHeader('Content-Type','application/json');res.end(JSON.stringify({synthetic:true,result,sourceCalls,mint:currentMint}));return;
  }
  if(routes[path]){
   const chunks=[];for await(const b of req){chunks.push(b);assert(Buffer.concat(chunks).length<=512);}
   const body=Buffer.concat(chunks),r=new Request(url,{method:req.method,headers:req.headers,...(body.length?{body}:{} )}),out=await routes[path](r);
   res.writeHead(out.status,Object.fromEntries(out.headers));res.end(Buffer.from(await out.arrayBuffer()));return;
  }
  const file=/^\/(scout-mobile-c3|scout-forensics)\/(?:[a-z-]+\.mjs)?$/.test(path)?new URL(path.slice(1)+(path.endsWith('/')?'index.html':''),publicRoot):null;
  if(!file){res.writeHead(404);res.end('Unavailable');return;}
  let body=await readFile(file,'utf8');if(path.endsWith('/'))body=body.replace('</head>','<style>#demo-banner[hidden]{display:block!important}</style></head>');
  res.setHeader('Content-Type',path.endsWith('.mjs')?'text/javascript':'text/html');res.setHeader('Cache-Control','no-store');res.end(body);
 }catch{res.writeHead(503,{'Content-Type':'application/json'});res.end('{"status":"unavailable","synthetic":true}');}
});
server.listen(4182,'127.0.0.1');
let closing=false;async function close(){if(closing)return;closing=true;server.close();journal.close();await fixture.close();process.exit(0);}
process.on('SIGTERM',close);process.on('SIGINT',close);
