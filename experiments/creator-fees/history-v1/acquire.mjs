import {key,makePda,from58} from './codec.mjs';
import {parseTransaction} from './parser.mjs';
import {summarize} from './summary.mjs';
export const LIMITS=Object.freeze({maxCalls:80,maxBytes:16*1024*1024,maxMillis:180000,minInterval:750,pageSize:25,pagesPerAddress:2,maxTransactions:60,maxTargets:8});
// Transport is injected for deterministic tests; production rpc.mjs has a fixed public endpoint.
export async function acquireHistory({mint,PublicKey,snapshot=null,rpc,now=()=>new Date().toISOString(),sourceType='public-rpc',derive=makePda}){
 if(!key(mint))throw Error('Invalid mint');
 const pda=derive(PublicKey),config=pda.sharing(mint);
 const targets=[{address:config,scope:'sharing-config'},{address:pda.curve(mint),scope:'curve'},
  {address:pda.pool(mint),scope:'pool'},{address:pda.vault(config),scope:'sharing-native-vault'},
  {address:pda.ata(pda.authority(config)),scope:'sharing-WSOL-vault'}];
 if(snapshot&&snapshot.mint!==mint)throw Error('Snapshot mint mismatch');
 // Current state discovers addresses only; it cannot attribute past creator-wide fees to this mint.
 if(snapshot?.kind==='creator'&&key(snapshot.creator)){
  targets.push({address:pda.vault(snapshot.creator),scope:'current-creator-wide-native'},
   {address:pda.ata(pda.authority(snapshot.creator)),scope:'current-creator-wide-WSOL'});
 }
 if(key(snapshot?.beneficiary?.config))targets.push({address:pda.relay(mint,snapshot.beneficiary.config),scope:'current-donation-relay'});
 const unique=[...new Map(targets.map(t=>[t.address,t])).values()].slice(0,LIMITS.maxTargets);
 const coverage={requestedAt:now(),finalizedCeiling:null,targets:[],transactionsRequested:0,transactionsParsed:0,
  excludedFailed:0,allAddressesExhausted:false,missingEvidence:[]};
 const parsed=[],signatures=new Map(),failedSignatures=new Set();let halted=false;
 const gap=reason=>coverage.missingEvidence.push({reason});
 try{
  const anchor=await rpc('getSlot',[{commitment:'finalized'}]);
  if(!Number.isSafeInteger(anchor.result)||anchor.result<=0)throw Error('Invalid finalized anchor');
  coverage.finalizedCeiling=anchor.result;
  for(const target of unique){
   const info={...target,pages:0,listed:0,exhausted:false,cursor:null,responseHashes:[]};coverage.targets.push(info);
   for(let page=0;page<LIMITS.pagesPerAddress;page++){
    const r=await rpc('getSignaturesForAddress',[target.address,{commitment:'finalized',limit:LIMITS.pageSize,...(info.cursor?{before:info.cursor}:{})}]);
    const rows=r.result;if(!Array.isArray(rows)||rows.length>LIMITS.pageSize)throw Error('Invalid signature page');
    info.pages++;info.listed+=rows.length;info.responseHashes.push(r.sha256);
    for(const row of rows){
     if(from58(row.signature,64).length!==64)throw Error('Invalid signature encoding');
     if(row.confirmationStatus!=='finalized'||!Number.isSafeInteger(row.slot)||row.slot>anchor.result){gap('Unfinalized or beyond-anchor signature excluded');continue;}
     if(row.err!==null){failedSignatures.add(row.signature);coverage.excludedFailed=failedSignatures.size;continue;}
     if(typeof row.signature!=='string')throw Error('Invalid signature');
     const old=signatures.get(row.signature);if(old&&old.slot!==row.slot)throw Error('Conflicting signature slots');
     signatures.set(row.signature,row);
    }
    if(rows.length<LIMITS.pageSize){info.exhausted=true;break;}
    const cursor=rows.at(-1).signature;if(cursor===info.cursor)throw Error('Nonadvancing history cursor');info.cursor=cursor;
   }
  }
  coverage.allAddressesExhausted=coverage.targets.length===unique.length&&coverage.targets.every(x=>x.exhausted);
  const selected=[...signatures.values()].sort((a,b)=>b.slot-a.slot).slice(0,LIMITS.maxTransactions);
  if(signatures.size>selected.length)gap('Transaction cap: listed signatures exceed retained transaction budget');
  for(const row of selected){
   coverage.transactionsRequested++;
   const r=await rpc('getTransaction',[row.signature,{encoding:'json',commitment:'finalized',maxSupportedTransactionVersion:0}]);
   if(!r.result){gap('RPC returned unavailable/pruned transaction '+row.signature);continue;}
   if(r.result.slot!==row.slot){gap('Listed/transaction slot mismatch '+row.signature);continue;}
   const envelope={signature:row.signature,transaction:r.result,commitment:'finalized',finalizedCeiling:anchor.result,
    responseSha256:r.sha256,provider:r.provider,sourceType};
   parsed.push(parseTransaction(envelope,{mint,pda}));coverage.transactionsParsed++;
  }
 }catch(e){halted=true;gap('Acquisition stopped: '+e.message);}
 if(halted)coverage.allAddressesExhausted=false;
 if(!coverage.allAddressesExhausted)gap('Address history pagination incomplete');
 return summarize({mint,parsed,coverage,nowUTC:now(),sourceType});
}
