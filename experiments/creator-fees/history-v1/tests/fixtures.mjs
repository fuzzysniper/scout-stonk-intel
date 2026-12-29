// Unmistakably synthetic wire records. No genuine transaction signature is asserted.
import {PROGRAM,WSOL,to58,from58} from '../codec.mjs';
const address=n=>to58(Uint8Array.from({length:32},()=>n));
export const K={mint:address(1),config:address(2),curve:address(3),vault:address(4),payer:address(5),
 a:address(6),b:address(7),event:address(8),pool:address(9),authority:address(10),ata:address(11),destinationAta:address(12),feesEvent:address(13),configId:address(14),relay:address(15),debouncer:address(16)};
export const PDA={
 sharing:()=>K.config,curve:()=>K.curve,vault:()=>K.vault,pool:()=>K.pool,
 event:p=>p===PROGRAM.fees?K.feesEvent:K.event,authority:()=>K.authority,ata:()=>K.ata,relay:()=>K.relay
};
export const le=(n,size)=>{let v=BigInt(n);const b=[];for(let i=0;i<size;i++){b.push(Number(v&255n));v>>=8n;}return b;};
export const pk=s=>[...from58(s,32)];
const emit=[228,69,165,46,81,203,154,29];
export function distribution({legacy=false,amount=100,versioned=false,nested=false}={}){
 const sig=to58(Uint8Array.from({length:64},()=>21));
 const keys=[K.payer,K.mint,K.curve,K.config,K.vault,PROGRAM.system,K.event,PROGRAM.pump,K.a,K.b,PROGRAM.fees,K.feesEvent,WSOL,K.authority,K.ata,PROGRAM.amm,PROGRAM.token,PROGRAM.ata];
 const index=s=>keys.indexOf(s);
 const ix=(program,accounts,data,stackHeight)=>({programIdIndex:index(program),accounts:accounts.map(index),data:to58(Uint8Array.from(data)),...(stackHeight?{stackHeight}:{})});
 const dist=ix(PROGRAM.pump,[K.mint,K.curve,K.config,K.vault,PROGRAM.system,K.event,PROGRAM.pump],[165,114,103,0,121,206,247,81],nested?2:undefined);
 const transfer=(dest,n)=>ix(PROGRAM.system,[K.vault,dest],[2,0,0,0,...le(n,8)],nested?3:2);
 // Hand encoded current/legacy distribution event, with independent literal 40/60 allocation and amounts.
 const event=[...emit,165,55,129,112,4,179,202,40,...le(1893585600,8),
 ...pk(K.mint),...pk(K.curve),...pk(K.config),...pk(K.payer),...le(2,4),...pk(K.a),...le(4000,2),...pk(K.b),...le(6000,2),...le(amount,8),...(legacy?[]:pk(WSOL))];
 const eventIx=ix(PROGRAM.pump,[K.event],event,nested?3:2);
 let root=dist,inner=[transfer(K.a,40),transfer(K.b,60),eventIx];
 if(nested){
  root=ix(PROGRAM.fees,[K.feesEvent,PROGRAM.fees,K.payer,K.payer,K.mint,K.config,K.curve,K.vault,PROGRAM.system,PROGRAM.pump,K.event,PROGRAM.amm,K.event,WSOL,PROGRAM.token,PROGRAM.ata,K.authority,K.ata],
   [189,13,136,99,187,164,237,35,...le(2,4),...pk(K.a),...le(4000,2),...pk(K.b),...le(6000,2)]);
  inner=[dist,...inner];
 }
 const tx={slot:400,blockTime:1893585600,version:versioned?0:'legacy',transaction:{signatures:[sig],message:{accountKeys:keys,instructions:[root]}},
 meta:{err:null,fee:5000,preBalances:keys.map(()=>100000),postBalances:keys.map(()=>100000),preTokenBalances:[],postTokenBalances:[],
 innerInstructions:[{index:0,instructions:inner}],logMessages:[]}};
 if(versioned){tx.transaction.message.accountKeys=keys.slice(0,8);tx.transaction.message.addressTableLookups=[{accountKey:K.pool,writableIndexes:[0],readonlyIndexes:[]}];tx.meta.loadedAddresses={writable:keys.slice(8),readonly:[]};}
 return {signature:sig,transaction:tx,commitment:'finalized',finalizedCeiling:500,responseSha256:'SYNTHETIC-NOT-A-HASH',provider:'synthetic://fixture',sourceType:'synthetic'};
}
export function creatorCollection(){
 const e=distribution();e.signature=e.transaction.transaction.signatures[0]=to58(Uint8Array.from({length:64},()=>22));
 const t=e.transaction,k=t.transaction.message.accountKeys;
 const idx=s=>k.indexOf(s);
 t.transaction.message.instructions=[{programIdIndex:idx(PROGRAM.pump),accounts:[idx(K.a),idx(K.vault),idx(PROGRAM.system),idx(K.event),idx(PROGRAM.pump)],data:to58(Uint8Array.from([20,22,86,123,198,28,219,132]))}];
 t.meta.innerInstructions[0].instructions=[
  {programIdIndex:idx(PROGRAM.system),accounts:[idx(K.vault),idx(K.a)],data:to58(Uint8Array.from([2,0,0,0,...le(55,8)])),stackHeight:2},
  {programIdIndex:idx(PROGRAM.pump),accounts:[idx(K.event)],data:to58(Uint8Array.from([...emit,122,2,127,1,14,191,12,175,...le(1893585600,8),...pk(K.a),...le(55,8)])),stackHeight:2}
 ];
 return e;
}
export function ammCollection(){
 const e=distribution();e.signature=e.transaction.transaction.signatures[0]=to58(Uint8Array.from({length:64},()=>23));
 const t=e.transaction,k=[K.payer,WSOL,PROGRAM.token,K.a,K.authority,K.ata,K.destinationAta,K.event,PROGRAM.amm];
 t.transaction.message.accountKeys=k;
 t.transaction.message.instructions=[{programIdIndex:8,accounts:[1,2,3,4,5,6,7,8],data:to58(Uint8Array.from([160,57,89,42,181,139,43,66]))}];
 t.meta.innerInstructions[0].instructions=[
 {programIdIndex:2,accounts:[5,6,4],data:to58(Uint8Array.from([3,...le(77,8)])),stackHeight:2},
 {programIdIndex:8,accounts:[7],data:to58(Uint8Array.from([...emit,232,245,194,238,234,218,58,89,...le(1893585600,8),...pk(K.a),...le(77,8),...pk(K.ata),...pk(K.destinationAta)])),stackHeight:2}];
 const bal=(i,amount,owner)=>({accountIndex:i,mint:WSOL,owner,uiTokenAmount:{amount,decimals:9}});
 t.meta.preTokenBalances=[bal(5,'77',K.authority),bal(6,'0',K.a)];t.meta.postTokenBalances=[bal(5,'0',K.authority),bal(6,'77',K.a)];
 t.meta.preBalances=k.map(()=>1000);t.meta.postBalances=k.map(()=>1000);return e;
}
export function revoke(){
 const e=distribution();e.signature=e.transaction.transaction.signatures[0]=to58(Uint8Array.from({length:64},()=>24));
 const t=e.transaction,k=[K.payer,K.mint,K.config,K.feesEvent,PROGRAM.fees];
 t.transaction.message.accountKeys=k;t.transaction.message.instructions=[{programIdIndex:4,accounts:[0,0,1,2,3,4],data:to58(Uint8Array.from([18,233,158,39,185,207,58,104]))}];
 t.meta.innerInstructions[0].instructions=[{programIdIndex:4,accounts:[3],data:to58(Uint8Array.from([...emit,114,23,101,60,14,190,153,62,...le(1893585600,8),...pk(K.mint),...pk(K.config),...pk(K.payer)])),stackHeight:2}];
 return e;
}
export function crank(){
 const e=distribution();e.signature=e.transaction.transaction.signatures[0]=to58(Uint8Array.from({length:64},()=>25));
 const t=e.transaction;
 const relayProgram='RLAYHr9TRFcKB2ubYQhspcnXiaGpaVzNQvHytt47RZu';
 const k=[K.feesEvent,PROGRAM.fees,K.payer,PROGRAM.system,PROGRAM.token,PROGRAM.ata,'SysvarRent111111111111111111111111111111111',K.config,K.relay,WSOL,K.ata,relayProgram,K.event,K.a,K.b,K.debouncer,K.destinationAta,K.configId,K.mint];
 t.transaction.message.accountKeys=k;
 t.transaction.message.instructions=[{programIdIndex:1,accounts:Array.from({length:17},(_,i)=>i),data:to58(Uint8Array.from([220,10,189,167,169,17,25,69]))}];
 t.meta.innerInstructions[0].instructions=[
 {programIdIndex:3,accounts:[8,15],data:to58(Uint8Array.from([2,0,0,0,...le(99,8)])),stackHeight:2},
 {programIdIndex:1,accounts:[0],data:to58(Uint8Array.from([...emit,30,208,107,93,177,0,223,78,...le(1893585600,8),...pk(K.payer),...pk(K.relay),...pk(K.configId),...pk(K.mint),...pk(WSOL),...pk(K.a),...le(99,8)])),stackHeight:2}];
 t.meta.preBalances=k.map(()=>1000);t.meta.postBalances=k.map(()=>1000);return e;
}
export const SYNTHETIC_COVERAGE={transactionsParsed:1,transactionsRequested:1,allAddressesExhausted:false,targets:[],missingEvidence:[]};
