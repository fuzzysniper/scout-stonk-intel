import {open,ingest,follow,report} from '../pilot/experiments/creator-fees/radar-worker/journal.mjs';
import {scan,quotes} from '../pilot/experiments/creator-fees/private-preview/api/radar.js';
import {flow} from './flow.mjs';
import {appendFileSync,writeFileSync} from 'node:fs';
import {setTimeout as sleep} from 'node:timers/promises';
import {capture,followQuick,quickSummary} from './quick.mjs';
const db=open('state/radar.sqlite');
const start=Date.now(), stop=start+182*60000;
let scans=0,wallets=0,errors=0,next=db.prepare('SELECT max(at) AS t FROM scans').get().t+300000;
do {
 const tick=Date.now();
 try {
  await follow(db,quotes);
  try {await followQuick(db,quotes)} catch {errors++; console.warn('Quick follow incomplete')}
  if(tick>=next){
   const s=await scan({includeRows:true});
   const r=ingest(db,s);next=s.asOf+300000;scans++;
   console.log(new Date(s.asOf),s.checked,'checked',r.signals,'new',s.failedBatches,'failed batches');
   try {await capture(db,s.asOf,quotes)} catch {errors++; console.warn('Quick capture incomplete')}
   for (const row of s.matches){
    let sample;
    try{sample=await flow(row.mint,row.pair);wallets++}catch{sample={mint:row.mint,pair:row.pair,status:'unavailable'}}
    appendFileSync('state/wallets.ndjson',JSON.stringify({scan:s.asOf,sample})+'\n');
   }
  }
 }catch(e){console.warn('Cycle incomplete',e.message.slice(0,80));errors++}
 if(process.argv.includes('--once'))break;
 await sleep(Math.max(1000,Math.min(stop-Date.now(),60000-(Date.now()-tick))));
}while(Date.now()<stop);
const summary=report(db);
writeFileSync('state/report.json',JSON.stringify({run:{start,scans,wallets,errors},...summary,quick:quickSummary(db)},null,2));
db.close();console.log({scans,wallets,errors});
if(!scans&&errors)process.exitCode=1;
