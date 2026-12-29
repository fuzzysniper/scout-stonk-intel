
export const DEMO_TIME=Date.UTC(2031,0,7,12,0);
const mint1='4vJ9JU1bJJE96FWSJKvHsmmFADCg4gpZQff4P3bkLKi',mint2='8qbHbw2BbbTHBW1sbeqakYXVKRQM8Ne7pLK7m6CVfeR';
// Fictional base58 identifiers from repeated bytes, never fetched. No actual token claim.
export function demoScan(quiet=false){
 const row={version:'radar-discovery-2',baselineEligible:false,mint:mint1,pair:mint2,name:'Fictional Paper Fox',symbol:'DEMO FOX',
  marketCap:146000,liquidity:18200,ageMs:5*3600000,change5m:-2.4,pace:3.2,volume5m:7400,traders:28,net:1200,
  observedAt:DEMO_TIME,jupiterAt:DEMO_TIME-30000,mode:'Accumulation',venue:'demo venue',misses:[],priceUsd:.000146,sources:['synthetic-wire'],early:false};
 return {version:'radar-discovery-2',asOf:DEMO_TIME,universe:40,screened:12,checked:8,passed:quiet?0:2,failedBatches:0,feeds:[{source:'SYNTHETIC',failed:false}],
  matches:quiet?[]:[row,{...row,mint:mint2,pair:mint1,name:'Fictional Glass Bird',symbol:'DEMO BIRD',marketCap:92000,liquidity:35000,ageMs:1200000,pace:null,change5m:5.3,mode:'Ignition',early:true}]};
}
export function demoIntel(mint=mint1){
 return {mint,source:'Jupiter',fetched:DEMO_TIME,updatedAt:new Date(DEMO_TIME-30000).toISOString(),stale:false,
 dev:mint2,devMints:3,devMigrations:1,holders:247,topHoldersPct:37.2,holdings:{owner:mint2,slot:1000,accounts:1,raw:'1500000000',decimals:6},
 windows:{m5:{traders:28,netBuyers:11,holderChangePct:4.2}},trace:{jupiter:{utc:new Date(DEMO_TIME).toISOString(),sha256:'SYNTHETIC-NOT-A-HASH'}}};
}
export function demoFees(mint=mint1){return {mint,kind:'split',fetched:new Date(DEMO_TIME).toISOString(),slot:1000,adminRevoked:false,
 recipients:[{address:mint1,bps:1000},{address:mint2,bps:9000}],sol:'0',wrapped:null,trace:{synthetic:{utc:new Date(DEMO_TIME).toISOString(),sha256:'SYNTHETIC'}}};}
export function demoPerformance(){
 const horizons=['5m','15m','30m','1h','3h','6h','12h','24h','48h'];
 const group=(observed,missed,pending,medianPct)=>({total:3,observed,missed,pending,medianPct});
 return {version:'radar-pilot-1',asOf:DEMO_TIME,signals:3,controls:3,unmatched:0,scans:2,
 score:Object.fromEntries(horizons.map((h,i)=>[h,{signals:i===0?group(2,1,0,-4):group(0,0,3,null),controls:i===0?group(2,1,0,-1):group(0,0,3,null),paired:i===0?2:0,medianSpreadPoints:i===0?-3:null}]))};
}
