
// Public finalized SOL transfer relationships only. This is NOT a swap/sale classifier.
import {isMint,count} from './model.mjs';
const SYSTEM='11111111111111111111111111111111',B58='123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
export function decode58(s,max=1232){
 if(typeof s!=='string'||s.length>max*2)throw Error('Invalid base58 data');
 let n=0n;for(const c of s){const i=B58.indexOf(c);if(i<0)throw Error('Invalid base58');n=n*58n+BigInt(i);}
 const a=[];while(n){a.push(Number(n&255n));n>>=8n;}
 const out=[...Array(s.match(/^1*/)[0].length).fill(0),...a.reverse()];if(out.length>max)throw Error('Oversized instruction');return out;
}
export function nativeRelationships(envelope,owner){
 const result={version:'scout-wallet-relations/1',owner,movements:[],missing:[],saleConclusion:'UNKNOWN',controlConclusion:'UNKNOWN'};
 try{
  if(!isMint(owner)||envelope.commitment!=='finalized'||!count(envelope.ceiling)||envelope.ceiling<=0)throw Error('Finalized context required');
  const t=envelope.transaction;
  if(!t||!count(t.slot)||t.slot<=0||t.slot>envelope.ceiling||t.transaction?.signatures?.[0]!==envelope.signature||decode58(envelope.signature,64).length!==64)throw Error('Transaction binding failed');
  if(!t.meta||!Object.hasOwn(t.meta,'err'))throw Error('Failure status unknown');
  if(t.meta.err!==null)return {...result,failed:true};
  if(!['legacy',0,undefined].includes(t.version))throw Error('Unsupported transaction version');
  const m=t.transaction.message;
  if(!Array.isArray(m?.accountKeys)||!m.accountKeys.every(isMint))throw Error('Raw account keys required');
  if(m.addressTableLookups?.length&&(!Array.isArray(t.meta.loadedAddresses?.writable)||!Array.isArray(t.meta.loadedAddresses?.readonly)))throw Error('Loaded addresses missing');
  const keys=[...m.accountKeys,...(t.meta.loadedAddresses?.writable||[]),...(t.meta.loadedAddresses?.readonly||[])];
  if(keys.length>256||!keys.every(isMint))throw Error('Invalid key table');
  const nodes=(m.instructions||[]).map((ix,i)=>({ix,id:i+':outer'}));
  for(const group of t.meta.innerInstructions||[]){
   if(!count(group.index)||group.index>=(m.instructions||[]).length)throw Error('Orphan CPI group');
   for(const [i,ix] of (group.instructions||[]).entries())nodes.push({ix,id:group.index+':'+i});
  }
  if(nodes.length>512)throw Error('Instruction limit');
  const seen=new Set();
  for(const {ix,id} of nodes){
   if(seen.has(id))throw Error('Duplicate instruction position');seen.add(id);
   if(keys[ix.programIdIndex]!==SYSTEM)continue;
   if(!Array.isArray(ix.accounts)||ix.accounts.some(i=>!count(i)||!keys[i]))throw Error('Invalid account index');
   const b=decode58(ix.data);
   if(b.length!==12||b[0]!==2||b[1]||b[2]||b[3]||ix.accounts.length!==2)continue;
   const from=keys[ix.accounts[0]],to=keys[ix.accounts[1]];
   if(from!==owner&&to!==owner)continue;
   let amount=0n;for(let i=11;i>=4;i--)amount=(amount<<8n)+BigInt(b[i]);
   result.movements.push({signature:envelope.signature,slot:t.slot,blockTimeUTC:count(t.blockTime)?new Date(t.blockTime*1000).toISOString():null,
    instruction:id,from,to,asset:'SOL',amountBaseUnits:amount.toString(),
    scope:'Explicit successful System transfer involving the address; not proof of source of funds, common control, token purchase or sale.',
    evidence:{responseSha256:envelope.responseSha256||null,commitment:'finalized'},status:envelope.synthetic?'SYNTHETIC':'RPC_REPORTED_FINALIZED'});
  }
 }catch(e){result.movements=[];result.missing.push(e.message);}
 return result;
}
