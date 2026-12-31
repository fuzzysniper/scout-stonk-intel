
import {classify} from './quick-classifier.mjs';
export const QUICK_DEMO_TIME=Date.UTC(2031,0,7,12,0);
export const DEMO_MINT='4vJ9JU1bJJE96FWSJKvHsmmFADCg4gpZQff4P3bkLKi';
export const DEMO_PAIR='8qbHbw2BbbTHBW1sbeqakYXVKRQM8Ne7pLK7m6CVfeR';
export function demoCheck(kind='watch'){
 const t=QUICK_DEMO_TIME,mint=DEMO_MINT,pair=DEMO_PAIR;
 const j={id:mint,dev:pair,updatedAt:new Date(t).toISOString(),createdAt:new Date(t-7200000).toISOString(),liquidity:28000,mcap:175000,
  audit:{mintAuthorityDisabled:true,freezeAuthorityDisabled:true,botHoldersPercentage:21,topHoldersPercentage:20,bundlerStats:{holdingPct:kind==='watch'?7:2}},
  stats5m:{buyVolume:12000,sellVolume:9000,buyOrganicVolume:9000,sellOrganicVolume:4000}};
 if(kind==='pass')j.audit.botHoldersPercentage=75;
 const trade={type:'buy',timestamp:j.createdAt,amount:5,traderAddress:pair,asset:mint,actionId:'SYNTHETIC'};
 const decision=classify(j,{txs:[trade]},t);
 return {mint,quickMint:mint,quickDecision:decision,row:{mint,pair,name:'Fictional Paper Fox',symbol:'DEMO FOX',marketCap:175000,liquidity:28000,observedAt:t,logo:null},
 market:{mint,pair,name:'Fictional Paper Fox',symbol:'DEMO FOX',marketCap:175000,liquidity:28000,volume5m:21000,buys:18,sells:7,change5m:2,fetched:t},
 profile:{mint,createdAt:t-7200000,fetched:t},errors:{},synthetic:true};
}
export function demoReport(){
 const t=QUICK_DEMO_TIME,at=t+480000,decision=demoCheck().quickDecision;
 const key=t+'/'+DEMO_MINT;
 return {version:'radar-pilot-1',asOf:at,run:{start:t,scans:1,errors:0},quick:[
  {quick:'quick/1',mint:DEMO_MINT,pair:DEMO_PAIR,kind:'signal',key,scan:t,decided:t,at:t,decision,entry:10,t,
   checks:[{h:1,due:t+60000,end:t+120000,state:'missed'},{quick:'quick/1',key,h:5,due:t+300000,at,price:15,pct:50,state:'seen'},
   ...[15,60,360,1440].map(h=>({h,due:t+h*60000,end:t+h*60000+180000,state:'pending'}))]}
 ]};
}
