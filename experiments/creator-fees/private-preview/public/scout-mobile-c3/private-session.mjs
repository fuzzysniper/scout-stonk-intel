import {readPrivateReport,readPrivatePerformance,readHealth} from './tracking-report.mjs';
export function createPrivateSession({port=null,changed=()=>{}}={}){
 let epoch=0,controller=null;const state={report:null,health:null,performance:null,loading:false,error:null};
 return {state,async refresh(){
  const ticket=++epoch;controller?.abort();controller=new AbortController();const signal=controller.signal;state.loading=true;state.error=null;changed();
  if(!port||typeof port.tracking!=='function'){state.loading=false;state.error='Private history unavailable.';changed();return;}
  try{
   const values=await Promise.allSettled([port.tracking({signal}),port.health({signal})]);if(ticket!==epoch)return;
   let report=null,health=null;
   try{if(values[0].status==='fulfilled')report=readPrivateReport(values[0].value);}catch{/* reject malformed private data */}
   try{if(values[1].status==='fulfilled')health=readHealth(values[1].value);}catch{/* never infer activity from a save */}
   state.health=health;
   if(report){if(state.report&&report.asOf<state.report.asOf)throw Error('Older private report refused.');state.report=report;state.performance=null;
    try{const value=await port.performance({signal});if(ticket!==epoch)return;state.performance=readPrivatePerformance(value,report);}catch{state.error='Performance changed or is unavailable. Refresh to compare the same cohort.';}
   }else {state.error='Private history unavailable. Previous receipts are last known.';state.performance=null;}
  }catch{if(ticket===epoch){state.error='Private history unavailable.';state.health=null;}}
  finally{if(ticket===epoch){state.loading=false;changed();}}
 },cancel(){epoch++;controller?.abort();state.loading=false;},clear(){epoch++;controller?.abort();Object.assign(state,{report:null,health:null,performance:null,loading:false,error:null});changed();}};
}
