// One successful, finalized jsonParsed getTransaction result. The caller must
// establish finality and derive ctx from an independently checked pool snapshot.
// Raydium SDK V2 0.2.89-alpha, src/raydium/cpmm/instruction.ts. Both variants
// place vault A/B at 4/5, mints at 6/7, destination ATAs at 8/9 and programs at 10/11.
import {isMint,uint} from '../contract.mjs';

const CPMM='CPMMoo8L3F4NbTegBCKVNunggL7H1ZpdTHKxQB5qKP1C';
const AUTH='GpMZbSM2GgvTKHJirzeGfMFoaZ8UR2X7F4v8vHTvxFbL';
const TOKEN=['TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA','TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb'];
const requireProof=ok=>{if(!ok)throw Error('Incomplete or inconsistent collection evidence')};
function raw(t,decimals){
  requireProof(t.decimals===decimals && t.amount.length<=20);
  const n=uint(t.amount);
  requireProof(n<2n**64n);
  return n;
}

export function decodeCollection(tx,ctx){
 try{
  const {pool,creator,ata,vault,asset,decimals,program,signature}=ctx;
  const {slot,blockTime,transaction,meta}=tx;
  requireProof(meta.err===null && /^[1-9A-HJ-NP-Za-km-z]{64,88}$/.test(signature) &&
    transaction.signatures[0]===signature && Number.isSafeInteger(slot) && slot>0 &&
    Number.isSafeInteger(blockTime) && blockTime>0 && TOKEN.includes(program) &&
    Number.isInteger(decimals) && decimals>=0 && decimals<=255);
  requireProof([pool,creator,ata,vault,asset].every(isMint) && ata!==vault);

  // Restrict to a single collection and one token flow. Reject swaps, mixed
  // actions or unparsed token instructions rather than ascribing them to fees.
  const {instructions,accountKeys}=transaction.message;
  const groups=new Map();
  for(const row of meta.innerInstructions){
   requireProof(Number.isInteger(row.index)&&instructions[row.index]&&!groups.has(row.index));
   groups.set(row.index,row.instructions);
  }
  const trace=instructions.flatMap((outer,index)=>[outer,...(groups.get(index)||[])].map(i=>({i,index})));
  const collections=trace.filter(t=>t.i.programId===CPMM);
  requireProof(collections.length===1);
  const {i:claim,index}=collections[0];
  const a=claim.accounts,plain=claim.data==='4MsYv8onxfd';
  requireProof(Array.isArray(a) && (plain?a.length===15:claim.data==='avK9yL92wN4'&&a.length===16));
  requireProof(a[plain?0:1]===creator && a[plain?1:2]===AUTH && a[plain?2:3]===pool);
  const side=a[6]===asset?0:1;
  requireProof(a[6]!==a[7] && a[side+6]===asset && a[side+4]===vault &&
    a[side+8]===ata && a[side+10]===program);
  const tokens=trace.filter(t=>TOKEN.includes(t.i.programId));
  const at=trace.indexOf(collections[0]);
  requireProof(tokens.length>0 && trace[at+1]===tokens[0]);
  const transfers=[],seen=new Set([ata,vault]);
  let gross=0n,remaining=0n;
  const keys=accountKeys.map(k=>k.pubkey);
  requireProof(new Set(keys).size===keys.length);
  function balance(account){
   const ix=keys.indexOf(account);
   requireProof(ix>=0&&accountKeys[ix].writable===true);
   const [pre,post]=[meta.preTokenBalances,meta.postTokenBalances].map(list=>{
    const found=list.filter(row=>row.accountIndex===ix);
    requireProof(found.length===1&&found[0].mint===asset&&found[0].programId===program);
    return found[0];
   });
   requireProof(pre.owner===post.owner&&isMint(post.owner));
   return {owner:post.owner,delta:raw(post.uiTokenAmount,decimals)-raw(pre.uiTokenAmount,decimals)};
  }
  for(const [j,t] of tokens.entries()){
   requireProof(t.index===index && trace[at+1+j]===t && t.i.programId===program && t.i.parsed.type==='transferChecked');
   const info=t.i.parsed.info,n=raw(info.tokenAmount,decimals);
   requireProof(info.mint===asset&&n>0n);
   if(j===0){
    requireProof(t.i.stackHeight===claim.stackHeight+1 && info.source===vault &&
      info.authority===AUTH && info.destination===ata);
    gross=remaining=n;
    continue;
   }
   // Only immediate transfers by the same parent invocation are supported.
   const account=info.destination;
   requireProof(t.i.stackHeight===claim.stackHeight && claim.stackHeight>=2 &&
      info.source===ata && info.authority===creator && !seen.has(account) && isMint(account));
   const {owner,delta}=balance(account);
   requireProof(owner!==creator&&owner!==AUTH&&delta===n&&remaining>=n);
   seen.add(account);remaining-=n;
   transfers.push({owner,account,raw:String(n)});
  }
  const source=balance(vault),credit=balance(ata);
  requireProof(source.owner===AUTH && source.delta===-gross && credit.owner===creator && credit.delta===remaining);
  return {signature,slot,utc:new Date(blockTime*1000).toISOString(),grossRaw:String(gross),retainedRaw:String(remaining),transfers};
 }catch{return null}
}
