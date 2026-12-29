import {CATALOG,SOURCE_PIN,LEGACY_CATALOG,LEGACY_PIN} from './catalog.mjs';
import {PROGRAM,WSOL,from58,key,integer,uintLE,equalPrefix,decodeFields,validShares} from './codec.mjs';
const EMIT=[228,69,165,46,81,203,154,29];
const check=(v,m)=>{if(!v)throw Error(m);};
export function normalize(tx){
 check(tx&&tx.meta&&tx.transaction?.message,'Missing transaction metadata');
 check(tx.version==='legacy'||tx.version===0||tx.version===undefined,'Unsupported transaction version');
 const m=tx.transaction.message;
 check(Array.isArray(m.accountKeys)&&m.accountKeys.every(key),'Raw JSON static keys required');
 const loaded=tx.meta.loadedAddresses;
 if(m.addressTableLookups?.length)check(loaded&&Array.isArray(loaded.writable)&&Array.isArray(loaded.readonly),'Loaded addresses missing');
 const keys=[...m.accountKeys,...(loaded?.writable||[]),...(loaded?.readonly||[])];
 check(keys.length<=256&&keys.every(key),'Invalid account keys');
 const groups=new Map();
 for(const g of tx.meta.innerInstructions||[]){check(Number.isInteger(g.index)&&!groups.has(g.index),'Ambiguous inner group');groups.set(g.index,g.instructions);}
 const nodes=[];const missing=[];
 function node(ix,id,depth,parent,outer){
  check(Number.isInteger(ix.programIdIndex)&&key(keys[ix.programIdIndex]),'Invalid program index');
  check(Array.isArray(ix.accounts)&&ix.accounts.every(i=>Number.isInteger(i)&&key(keys[i])),'Invalid account index');
  const n={id,depth,parent,outer,program:keys[ix.programIdIndex],accounts:ix.accounts.map(i=>keys[i]),data:from58(ix.data),order:nodes.length};
  nodes.push(n);check(nodes.length<=512,'Instruction ceiling');return n;
 }
 check(Array.isArray(m.instructions)&&m.instructions.length<=128,'Invalid outer instructions');
 m.instructions.forEach((ix,i)=>{
  const root=node(ix,i+':outer',1,null,i),stack=[null,root];
  for(const [j,inner] of (groups.get(i)||[]).entries()){
   const d=inner.stackHeight;
   if(!Number.isInteger(d)||d<2||d>16||!stack[d-1]){missing.push('CPI stack unavailable at '+i+':'+j);stack.length=2;continue;}
   const n=node(inner,i+':'+j,d,stack[d-1],i);stack.length=d;stack[d]=n;
  }
 });
 for(const i of groups.keys())check(i<m.instructions.length,'Orphan CPI group');
 return {keys,nodes,missing};
}
function tokenInfo(meta,keys,address){
 const index=keys.indexOf(address),rows=[...(meta.preTokenBalances||[]),...(meta.postTokenBalances||[])].filter(r=>r.accountIndex===index);
 if(!rows.length||rows.some(r=>r.mint!==WSOL||r.uiTokenAmount?.decimals!==9))return null;
 const owners=[...new Set(rows.map(r=>r.owner).filter(Boolean))];if(owners.length>1)return null;
 for(const r of rows)integer(r.uiTokenAmount.amount);
 return {owner:owners[0]??null,mint:WSOL,rows};
}
function movement(n,meta,keys){
 if(n.program===PROGRAM.system&&n.data.length===12&&uintLE(n.data,0,4)===2n&&n.accounts.length===2)
  return {id:n.id,source:n.accounts[0],destination:n.accounts[1],asset:'SOL',amount:uintLE(n.data,4,8).toString()};
 if(n.program===PROGRAM.token&&(n.data[0]===3||n.data[0]===12)){
  const checked=n.data[0]===12;check(n.data.length===(checked?10:9),'Token transfer length');
  const source=n.accounts[0],destination=n.accounts[checked?2:1];
  if(checked)check(n.accounts[1]===WSOL&&n.data[9]===9,'Unsupported checked quote');
  const src=tokenInfo(meta,keys,source),dst=tokenInfo(meta,keys,destination);
  check(src&&dst,'Missing historical WSOL token balances');
  return {id:n.id,source,destination,asset:'WSOL',amount:uintLE(n.data,1,8).toString(),destinationOwner:dst.owner};
 }
 return null;
}
function nearest(n){let p=n.parent;while(p){if(p.instruction)return p;p=p.parent;}return null;}
function descendant(n,parent){for(let p=n.parent;p;p=p.parent)if(p===parent)return true;return false;}
function balanceEvidence(tx,keys,move){
 const get=(list,address)=>{const i=keys.indexOf(address);return i<0||list?.[i]===undefined?null:integer(list[i]).toString();};
 return {nativePre:{source:get(tx.meta.preBalances,move.source),destination:get(tx.meta.preBalances,move.destination)},
 nativePost:{source:get(tx.meta.postBalances,move.source),destination:get(tx.meta.postBalances,move.destination)},
 tokenPre:(tx.meta.preTokenBalances||[]).filter(r=>[move.source,move.destination].includes(keys[r.accountIndex])),
 tokenPost:(tx.meta.postTokenBalances||[]).filter(r=>[move.source,move.destination].includes(keys[r.accountIndex])),
 note:'Balances are corroborating context. Transaction-level deltas alone are not inferred payouts.'};
}
export function parseTransaction(envelope,{mint,pda}){
 const out={entries:[],routing:[],observations:[],missingEvidence:[],excludedFailed:false};
 const miss=(reason,node=null)=>out.missingEvidence.push({signature:envelope.signature,instruction:node?.id??null,reason});
 try{
  check(key(mint),'Invalid requested mint');const tx=envelope.transaction;
  check(envelope.commitment==='finalized'&&Number.isSafeInteger(envelope.finalizedCeiling),'Finalized acquisition context missing');
  check(from58(envelope.signature,64).length===64,'Invalid transaction signature');
  check(tx&&Number.isSafeInteger(tx.slot)&&tx.slot>0&&tx.slot<=envelope.finalizedCeiling,'Unanchored transaction slot');
  check(tx.transaction?.signatures?.[0]===envelope.signature,'Signature mismatch');
  check(tx.meta&&Object.hasOwn(tx.meta,'err'),'Failure status unavailable');
  if(tx.meta.err!==null){out.excludedFailed=true;return out;}
  const {keys,nodes,missing}=normalize(tx);missing.forEach(x=>miss(x));
  for(const n of nodes){
   const group=CATALOG[n.program];if(!group)continue;
   if(equalPrefix(n.data,EMIT)){
    if(!n.parent||n.parent.program!==n.program||n.accounts[0]!==pda.event(n.program)){miss('Unbound event CPI',n);continue;}
    const variants=[[group,SOURCE_PIN],[LEGACY_CATALOG[n.program],LEGACY_PIN]];
    let recognized=false;
    for(const [variant,revision] of variants){
     const e=variant?.events.find(e=>equalPrefix(n.data,e.discriminator,8));if(!e)continue;recognized=true;
     try{
      const type=variant.types.find(t=>t.name===e.name);check(type,'Missing event type');
      const fields=decodeFields(n.data,type.type.fields,variant.types,16);
      if(revision===LEGACY_PIN&&!Object.hasOwn(fields,'quote_mint')&&
       ['CollectCreatorFeeEvent','DistributeCreatorFeesEvent'].includes(e.name)&&
       ['collect_creator_fee','distribute_creator_fees'].includes(n.parent.instruction?.name))fields.quote_mint=WSOL;
      n.event={name:e.name,fields,revision};break;
     }catch{/* Only exact separately pinned layouts may be attempted. */}
    }
    if(recognized&&!n.event)miss('Unsupported event layout in both pinned revisions',n);
    continue;
   }
   let ix=group.instructions.find(i=>equalPrefix(n.data,i.discriminator)),revision=SOURCE_PIN;
   if(!ix||!ix.accounts.length){ix=LEGACY_CATALOG[n.program]?.instructions.find(i=>equalPrefix(n.data,i.discriminator));revision=LEGACY_PIN;}
   if(!ix)continue;
   try{
    check(ix.accounts.length>0&&n.accounts.length>=ix.accounts.length,'Unsupported legacy/stub account layout');
    const accounts=Object.fromEntries(ix.accounts.map((name,i)=>[name,n.accounts[i]]));
    check(Object.entries(ix.fixed).every(([k,v])=>accounts[k]===v),'Fixed program mismatch');
    if(accounts.program)check(accounts.program===n.program,'Program account mismatch');
    if(accounts.event_authority)check(accounts.event_authority===pda.event(n.program),'Event authority mismatch');
    const args=decodeFields(n.data,ix.args,(revision===LEGACY_PIN?LEGACY_CATALOG[n.program]:group).types,8);
    n.instruction={name:ix.name,accounts,args,revision};
   }catch(e){miss('Unsupported instruction: '+e.message,n);}
  }
  const used=new Set();
  const ctxEvent=(ctx,name)=>{
   const rows=nodes.filter(n=>n.event?.name===name&&n.parent===ctx);
   check(rows.length===1,'Missing or ambiguous '+name);return rows[0];
  };
  const transfers=ctx=>{
   const list=[];
   for(const n of nodes.filter(n=>descendant(n,ctx)&&!n.event)){
    // Child protocol instructions own their own transfers; no parent double-counting.
    if(nearest(n)!==ctx)continue;
    try{const m=movement(n,tx.meta,keys);if(m)list.push(m);}catch(e){miss(e.message,n);}
   }
   return list;
  };
  const record=(ctx,move,kind,scope,recipient,event)=>{
   check(!used.has(move.id),'Duplicate economic movement');used.add(move.id);
   out.entries.push({
    mint:scope==='creator-wide-unallocated'?null:mint,requestedMint:mint,
    transactionSignature:envelope.signature,finalizedSlot:tx.slot,
    blockTimeUTC:Number.isSafeInteger(tx.blockTime)?new Date(tx.blockTime*1000).toISOString():null,
    instructionType:ctx.instruction.name,instructionIndex:ctx.id,movementIndex:move.id,
    sourceAccount:move.source,destinationAccount:move.destination,asset:move.asset,exactAmountBaseUnits:move.amount,
    economicKind:kind,recipientClassification:recipient,attributionScope:scope,
    allocationBpsAtEvent:event?.event?.fields?.shareholders?.find(r=>r.address===move.destination)?.share_bps??null,
    evidenceReferences:[{type:'rpc-body',sha256:envelope.responseSha256??null,provider:envelope.provider??null},
     {type:'transaction',signature:envelope.signature,instruction:ctx.id,transfer:move.id,event:event?.id??null},
     {type:'idl',revision:ctx.instruction.revision,eventRevision:event?.event?.revision??null,program:ctx.program}],
    verificationStatus:envelope.sourceType==='synthetic'?'SYNTHETIC':'VERIFIED_RPC_FINALIZED',
    balanceEvidence:balanceEvidence(tx,keys,move)
   });
  };
  const bindMint=(a,ev)=>check((a.mint||a.base_mint)===mint&&(!ev||(!ev.mint||ev.mint===mint)),'Mint binding mismatch');
  for(const ctx of nodes.filter(n=>n.instruction)){
   const {name,accounts:a,args}=ctx.instruction;
   try{
    if(name==='distribute_creator_fees'||name==='distribute_creator_fees_v2'){
     const event=ctxEvent(ctx,'DistributeCreatorFeesEvent'),v=event.event.fields;bindMint(a,v);
     check(a.sharing_config===pda.sharing(mint)&&v.sharing_config===a.sharing_config&&
      a.bonding_curve===pda.curve(mint)&&v.bonding_curve===a.bonding_curve&&a.creator_vault===pda.vault(a.sharing_config),'Distribution identity mismatch');
     check(v.quote_mint===WSOL&&(!a.quote_mint||a.quote_mint===WSOL)&&validShares(v.shareholders),'Unsupported quote or shareholders');
     const moves=transfers(ctx).filter(m=>m.source===a.creator_vault&&m.asset==='SOL');
     check(moves.every(m=>v.shareholders.some(r=>r.address===m.destination)),'Unexpected distribution recipient');
     check(moves.reduce((n,m)=>n+BigInt(m.amount),0n)===BigInt(v.distributed),'Event/transfer amount mismatch');
     for(const m of moves)if(BigInt(m.amount)>0n)record(ctx,m,'recipient-payout','mint-specific','wallet-unidentified',event);
     out.observations.push({type:'distribution-allocation',signature:envelope.signature,slot:tx.slot,instruction:ctx.id,shareholders:v.shareholders,scope:'Allocation in this event only, not current or lifetime allocation'});
    }else if(name==='collect_creator_fee'||name==='collect_creator_fee_v2'){
     const event=ctxEvent(ctx,'CollectCreatorFeeEvent'),v=event.event.fields;
     check(a.creator===v.creator&&a.creator_vault===pda.vault(a.creator)&&v.quote_mint===WSOL&&(!a.quote_mint||a.quote_mint===WSOL),'Creator collection mismatch');
     const moves=transfers(ctx).filter(m=>m.source===a.creator_vault&&m.destination===a.creator&&m.asset==='SOL');
     check(moves.reduce((n,m)=>n+BigInt(m.amount),0n)===BigInt(v.creator_fee),'Creator collection amount mismatch');
     for(const m of moves)if(BigInt(m.amount)>0n)record(ctx,m,'creator-collection','creator-wide-unallocated','creator-wallet',event);
    }else if(name==='collect_coin_creator_fee'){
     const event=ctxEvent(ctx,'CollectCoinCreatorFeeEvent'),v=event.event.fields;
     check(a.quote_mint===WSOL&&a.quote_token_program===PROGRAM.token&&a.coin_creator===v.coin_creator&&
      a.coin_creator_vault_authority===pda.authority(a.coin_creator)&&a.coin_creator_vault_ata===pda.ata(a.coin_creator_vault_authority)&&
      v.coin_creator_vault_ata===a.coin_creator_vault_ata&&v.coin_creator_token_account===a.coin_creator_token_account,'AMM collection mismatch');
     const moves=transfers(ctx).filter(m=>m.source===a.coin_creator_vault_ata&&m.destination===a.coin_creator_token_account&&m.asset==='WSOL');
     check(moves.every(m=>m.destinationOwner===a.coin_creator)&&moves.reduce((n,m)=>n+BigInt(m.amount),0n)===BigInt(v.coin_creator_fee),'AMM collection movement mismatch');
     for(const m of moves)if(BigInt(m.amount)>0n)record(ctx,m,'creator-collection','creator-wide-unallocated','creator-token-account',event);
    }else if(name.startsWith('transfer_creator_fees_to_pump')){
     check(a.coin_creator===pda.sharing(mint)&&a.pump_creator_vault===pda.vault(a.coin_creator)&&
      a.coin_creator_vault_authority===pda.authority(a.coin_creator)&&a.coin_creator_vault_ata===pda.ata(a.coin_creator_vault_authority),'Internal vault identity mismatch');
     out.observations.push({type:'internal-vault-sweep',signature:envelope.signature,slot:tx.slot,instruction:ctx.id,source:a.coin_creator_vault_ata,destination:a.pump_creator_vault,amount:null,scope:'Movement only; WSOL close/rent recreation not treated as a payout.'});
    }else if(name==='sweep_creator_fee'){
     const event=ctxEvent(ctx,ctx.program===PROGRAM.pump?'SweepBondingCurveFeeEvent':'SweepPoolFeeEvent'),v=event.event.fields;
     check((v.mint||v.base_mint)===mint&&v.quote_mint===WSOL&&v.bucket===1,'Sweep mint/quote/bucket mismatch');
     if(ctx.program===PROGRAM.pump)check(a.base_mint===mint&&a.bonding_curve===pda.curve(mint)&&v.bonding_curve===a.bonding_curve,'Curve sweep binding');
     else check(a.pool===pda.pool(mint)&&v.pool===a.pool,'Pool sweep binding');
     check(v.recipient===a.recipient,'Sweep recipient mismatch');
     out.observations.push({type:'fee-to-vault-sweep',signature:envelope.signature,slot:tx.slot,instruction:ctx.id,recipient:v.recipient,eventAmount:v.amount,scope:'Accrual moved to vault; excluded from recipient distributions.'});
    }else if(name==='crank_donation_fee_pda'){
     const event=ctxEvent(ctx,'DonationFeePdaCranked'),v=event.event.fields;
     check(v.base_mint===mint&&v.quote_mint===WSOL&&a.quote_mint===WSOL&&v.donation_fee_pda===pda.relay(mint,v.config_id)&&a.donation_fee_pda===v.donation_fee_pda,'Donation mint/config binding');
     out.observations.push({type:'donation-crank-event',signature:envelope.signature,slot:tx.slot,instruction:ctx.id,configId:v.config_id,amount:v.amount,scope:'Program event only; downstream movement must reconcile separately.'});
     const allowedSources=[a.donation_fee_pda,a.donation_fee_pda_ata],allowedDestinations=[a.debouncer,a.debouncer_ata];
     const moves=transfers(ctx).filter(m=>allowedSources.includes(m.source)&&allowedDestinations.includes(m.destination));
     check(moves.reduce((n,m)=>n+BigInt(m.amount),0n)===BigInt(v.amount),'Crank event lacks matching explicit transfer; direct account mutation unsupported');
     for(const m of moves)if(BigInt(m.amount)>0n)record(ctx,m,'donation-relay','mint-specific','relay-account-not-beneficiary',event);
    }else{
     const events=nodes.filter(n=>n.event&&n.parent===ctx);
     for(const event of events){
      const v=event.event.fields;
      if((v.mint||v.base_mint)!==mint)continue;
      if(a.mint||a.base_mint)check((a.mint||a.base_mint)===mint,'Routing instruction mint mismatch');
      if(a.sharing_config)check(a.sharing_config===pda.sharing(mint),'Routing instruction config mismatch');
      if(a.bonding_curve)check(a.bonding_curve===pda.curve(mint),'Routing instruction curve mismatch');
      if(a.pool)check(a.pool===pda.pool(mint),'Routing instruction pool mismatch');
      if(v.sharing_config)check(v.sharing_config===pda.sharing(mint),'Routing config mismatch');
      if(v.bonding_curve)check(v.bonding_curve===pda.curve(mint),'Routing curve mismatch');
      if(v.pool)check(v.pool===pda.pool(mint),'Routing pool mismatch');
      for(const rows of [v.shareholders,v.new_shareholders,v.old_shareholders,v.initial_shareholders])if(rows)check(validShares(rows),'Invalid historical allocation');
      out.routing.push({mint,transactionSignature:envelope.signature,finalizedSlot:tx.slot,blockTimeUTC:Number.isSafeInteger(tx.blockTime)?new Date(tx.blockTime*1000).toISOString():null,
       instructionType:name,eventType:event.event.name,instructionIndex:ctx.id,fields:v,verificationStatus:envelope.sourceType==='synthetic'?'SYNTHETIC':'VERIFIED_RPC_FINALIZED',
       evidenceReferences:[{type:'event-cpi',instruction:event.id,revision:event.event.revision}],scope:'Observed event fields; absent previous allocation/authority stays unknown.'});
     }
     if(!events.length)miss('Recognized routing instruction without supported bound event',ctx);
    }
   }catch(e){miss(e.message,ctx);}
  }
  if((tx.meta.logMessages||[]).some(s=>s.startsWith('Program data: ')))out.observations.push({type:'log-events-not-used',scope:'Legacy log-only events are not promoted to verified payout evidence.'});
 }catch(e){miss(e.message);}
 return out;
}
