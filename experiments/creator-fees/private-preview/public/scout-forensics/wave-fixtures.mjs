import {demoScan,DEMO_TIME} from './fixtures.mjs';
// Independent C presentation fixtures, NOT A acquisition or B analytical acceptance.
export function demoWave(mint,state='REAWAKENING',at=DEMO_TIME){
 const proof={id:'demo-window',kind:'provider',source:'SYNTHETIC C fixture',sourceType:'synthetic',scope:'Fictional 10-minute pool window, not a source or real wallet.',observedAt:at,slot:null};
 const item=(id,value,unit,summary)=>({id,value,unit,status:'REPORTED',summary,scope:'SYNTHETIC supplied fixture only.',evidenceIds:['demo-window']});
 return {version:'scout-wave-response/1',mode:'synthetic',mint,
 snapshot:{version:'wave-v1',mint,pool:demoScan().matches.find(r=>r.mint===mint)?.pair??demoScan().matches[0].pair,quoteMint:'So11111111111111111111111111111111111111112',
 asOf:at,coverage:{complete:false,windowStart:at-600000,windowEnd:at,missing:['Independent wallet control','Executable exit depth'],scope:'SYNTHETIC 10-minute sample'},trades:[],wallets:[],evidence:[proof]},
 evaluation:{version:'wave-v1',mint,asOf:at,state,stateEvidenceIds:['demo-window'],summary:state==='DISTRIBUTING'?'Selling rose while the sampled pool lost liquidity.':'Repeat buying returned; sampled sell volume fell.',
 findings:[item('drawdown',-77.54,'%', 'Below an observed high, not the all-time high.'),
 item('repeatAccumulators',6,'addresses','Six addresses bought repeatedly in the fictional sample.'),
 item('sellPressureChange',-34,'%', 'Sell volume versus the prior equal-length window.'),
 item('retainedAccumulators',4,'addresses','Four sampled accumulators retained a balance.'),
 item('earlyWhaleExits',2,'addresses','Two labeled fixture wallets sold; no real identity claimed.'),
 {id:'creatorSales',value:null,status:'UNKNOWN',evidenceIds:[],summary:'Creator attribution is missing.'},
 {id:'walletConvergence',value:null,status:'UNKNOWN',evidenceIds:[],summary:'Independent wallet control is unestablished.'}],
 risks:['Thin liquidity; an executable exit is unproven.'],unknowns:['Creator sales and independent wallet control are unverified.'],
 invalidation:['Renewed selling or declining liquidity would weaken this observation.']}};
}
