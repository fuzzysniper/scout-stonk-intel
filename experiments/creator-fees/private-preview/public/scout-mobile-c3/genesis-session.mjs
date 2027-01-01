import {readGenesisIndex,readGenesisDetail,readGenesisHealth,readGenesisPerformance} from './genesis-model.mjs';
export function createGenesisSession({port=null,changed=()=>{}}={}){
 let epoch=0,controller,settling=Promise.resolve();const state={version:'genesis-ui/1',index:null,details:{},health:null,performance:null,loading:false,error:null,limit:5,selected:null};
 async function refresh({id=null,mint=null,performance=false}={}){
  const ticket=++epoch;controller?.abort();controller=new AbortController();const signal=controller.signal;
  const previous=settling;let release;settling=new Promise(resolve=>{release=resolve;});
  state.loading=true;state.error=null;state.health=null;if(id)state.selected=id;changed();
  if(!port){state.loading=false;state.error='Private history unavailable.';changed();release();return;}
  try{
   // Abort drains before replacement reads, preserving the transport's two-request bound.
   await previous;if(ticket!==epoch)return;
   const values=await Promise.allSettled([port.index({signal}),port.health({signal})]);if(ticket!==epoch)return;
   try{if(values[1].status==='fulfilled')state.health=readGenesisHealth(values[1].value);}catch{/* health never inferred */}
   const index=readGenesisIndex(values[0].status==='fulfilled'?values[0].value:null);
   if(state.index&&index.asOf<state.index.asOf)throw Error('Older index refused.');
   state.index=index;
   // Purged or omitted rows cannot retain old payloads in memory.
   for(const key of Object.keys(state.details))if(!index.rows.some(r=>r.id===key&&!r.purged))delete state.details[key];
   const ids=id?[id]:[...index.rows].sort((a,b)=>b.acceptedAt-a.acceptedAt).slice(0,state.limit).filter(r=>!r.purged).map(r=>r.id);
   for(const key of ids){
    const row=index.rows.find(r=>r.id===key);if(!row||row.purged)continue;
    try{const detail=readGenesisDetail(await port.detail({id:key,signal}),{id:key,mint:mint||row.mint});if(ticket!==epoch)return;
     if(detail.row.acceptedAt!==row.acceptedAt||detail.row.primary!==row.primary||detail.row.purged!==row.purged)throw Error('Index/detail identity mismatch.');
     if(state.details[key]&&detail.asOf<state.details[key].asOf)throw Error('Older detail refused.');state.details[key]=detail;
    }catch{if(ticket!==epoch)return;state.error='Some evidence could not be refreshed. Previous receipts are last known.';}
   }
   if(performance){try{const v=readGenesisPerformance(await port.performance({signal}));if(ticket!==epoch)return;if(state.performance&&v.asOf<state.performance.asOf)throw Error();state.performance=v;}catch{if(ticket===epoch){state.performance=null;state.error='Performance unavailable.';}}}
  }catch{if(ticket===epoch){state.error='Private history unavailable. Previous receipts are last known.';state.health=null;}}
  finally{release();if(ticket===epoch){state.loading=false;changed();}}
 }
 return {state,refresh,cancel(){epoch++;controller?.abort();state.loading=false;},clear(){epoch++;controller?.abort();Object.assign(state,{index:null,details:{},health:null,performance:null,loading:false,error:null,limit:5,selected:null});changed();}};
}
