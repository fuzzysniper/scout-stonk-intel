// Read-only Pump launch-stage inspection. Protocol references in protocol-pins.md.
import { PublicKey } from '@solana/web3.js';
import { createHash } from 'node:crypto';

export const revision='e244b35ba70864c029411e81ed1bbd4dee4d2926';
export const PUMP='6EF8rrecthR5Dkzon8Nwu78hRvfCKubJ14M5uBEwF6P';
export const AMM='pAMMBay6oceH9fJKBRHGP5D4bD4sWpmSwMn52FMfXEA';
export const WSOL='So11111111111111111111111111111111111111112';
const SPL='TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA';
const TOKEN22='TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb';
const ATA='ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL';
const NULL=PublicKey.default.toBase58();
const hash=b=>createHash('sha256').update(b).digest('hex');
const key=s=>new PublicKey(s);
const keyAt=(b,i)=>key(b.subarray(i,i+32)).toBase58();
const u=(b,i)=>b.readBigUInt64LE(i);
const need=(cond,reason)=>{if(!cond)throw new Error('pump:'+reason)};
const derive=(program,...seeds)=>PublicKey.findProgramAddressSync(seeds,key(program));
const ata=(wallet,tokenProgram,mint)=>derive(ATA,wallet.toBuffer(),key(tokenProgram).toBuffer(),key(mint).toBuffer())[0];

export function pumpKeys(mint){
  need(typeof mint==='string'&&/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(mint),'invalid_mint');
  const base=key(mint).toBuffer();
  const [curve]=derive(PUMP,Buffer.from('bonding-curve'),base);
  const [authority]=derive(PUMP,Buffer.from('pool-authority'),base);
  const [pool,bump]=derive(AMM,Buffer.from('pool'),Buffer.alloc(2),authority.toBuffer(),base,key(WSOL).toBuffer());
  const [global]=derive(PUMP,Buffer.from('global'));
  const [lp]=derive(AMM,Buffer.from('pool_lp_mint'),pool.toBuffer());
  const addresses=[key(mint),curve,pool,global,ata(pool,SPL,mint),ata(pool,TOKEN22,mint),ata(pool,SPL,WSOL)].map(v=>v.toBase58());
  return {addresses,bump,authority:authority.toBase58(),lp:lp.toBase58()};
}

function bytes(a,owner){
  need(a&&a.owner===owner&&a.executable===false,'wrong_account_owner');
  need(a.data?.[1]==='base64'&&typeof a.data[0]==='string'&&a.data[0].length<65536,'invalid_encoding');
  const b=Buffer.from(a.data[0],'base64');
  need(b.toString('base64')===a.data[0]&&(a.space==null||a.space===b.length),'invalid_data');
  return b;
}
function vault(a,owner,mint,pool){
  const b=bytes(a,owner);
  need((b.length===165||(owner===TOKEN22&&b.length>=166&&b[165]===2))&&b[108]===1&&
    keyAt(b,0)===mint&&keyAt(b,32)===pool,'invalid_vault');
  return b;
}

export function readSnapshot(mint,snapshot){
  const {addresses,bump,authority,lp}=pumpKeys(mint);
  const [,curve,pool]=addresses;
  const slot=snapshot?.context?.slot, values=snapshot?.value;
  need(Number.isSafeInteger(slot)&&slot>0&&Array.isArray(values)&&values.length===addresses.length,'invalid_snapshot');
  need([SPL,TOKEN22].includes(values[0]?.owner),'unknown_mint');
  const program=values[0].owner, m=bytes(values[0],program);
  need((m.length===82||(program===TOKEN22&&m.length>=166&&m[165]===1))&&m[45]===1&&m[44]===6,'invalid_mint_layout');
  need(values[1]!=null,'no_pump_curve');
  const c=bytes(values[1],PUMP);
  need(c.length===206&&c.subarray(0,8).toString('hex')==='17b7f83760d8ac60','unsupported_curve_layout');
  need([48,81,82,123,124].every(i=>c[i]<=1)&&u(c,40)>0n&&u(c,166)<=BigInt(slot),'invalid_curve');
  const g=bytes(values[3],PUMP);
  need(g.length===1104&&g.subarray(0,8).toString('hex')==='a7e8e8b1c86c727f'&&g[8]===1,'unsupported_global_layout');
  const native=keyAt(c,83)===NULL;
  need(native,'non_native_quote_unsupported');
  const proof={revision,commitment:'finalized',accounts:[]};
  function checked(index,b){
    proof.accounts.push({address:addresses[index],owner:values[index].owner,size:b.length,sha256:hash(b)});
  }
  checked(0,m);checked(1,c);checked(3,g);
  const result={mint,curve,pool:null,quote:WSOL,creator:keyAt(c,49),slot,proof,reason:null,
    taxExemptCreator:keyAt(c,174)===NULL?null:keyAt(c,174),createdSlot:Number(u(c,166))||null,
    block0TaxBps:String(u(g,1096)),mintAuthorityDisabled:m.readUInt32LE(0)===0,freezeAuthorityDisabled:m.readUInt32LE(46)===0,
    mayhem:!!c[81],holderRewards:!!c[124],supplyRaw:String(u(m,36)),tokenDecimals:m[44],quoteDecimals:9,
    progressBps:null,reserves:null,execution:null};
  if(c[48]===0){
    need(values[2]===null&&u(c,24)>0n&&u(c,8)>=u(c,24)&&u(c,16)>0n,'inconsistent_curve');
    // Only quote a current-global-relative estimate on standard curves with matching invariants.
    const initial=u(g,89);
    if(!c[81]&&initial>0n&&u(c,24)<=initial&&u(c,40)===u(g,97)&&u(c,8)-u(c,24)===u(g,73)-initial&&u(c,142)===u(g,81)){
      result.progressBps=Number(10000n*(initial-u(c,24))/initial);
    }
    return {...result,stage:'PRE_BOND',reserves:{realBase:String(u(c,24)),realQuote:String(u(c,32)),virtualBase:String(u(c,8)),virtualQuote:String(u(c,16))}};
  }
  need(u(c,24)===0n,'inconsistent_complete_curve');
  if(values[2]===null){
    need(u(c,8)>0n&&u(c,16)>0n,'completed_pool_unresolved');
    return {...result,stage:'MIGRATING',reason:'complete_pool_not_observed'};
  }
  need(u(c,8)===0n&&u(c,16)===0n&&u(c,32)===0n,'inconsistent_migrated_curve');
  const p=bytes(values[2],AMM);
  need((p.length===287||p.length===301)&&p.subarray(0,8).toString('hex')==='f19a6d0411b16dbc'
    &&p.subarray(287).every(v=>v===0),'unsupported_pool_layout');
  const bi=program===SPL?4:5;
  need(p[8]===bump&&p.readUInt16LE(9)===0&&keyAt(p,11)===authority&&keyAt(p,43)===mint&&
    keyAt(p,75)===WSOL&&keyAt(p,107)===lp&&keyAt(p,139)===addresses[bi]&&keyAt(p,171)===addresses[6],'invalid_pool');
  const base=vault(values[bi],program,mint,pool),quote=vault(values[6],SPL,WSOL,pool);
  checked(2,p);checked(bi,base);checked(6,quote);
  const offset=(p.readBigInt64LE(253)<<64n)+u(p,245), effective=u(quote,64)+offset;
  need(effective>=0n&&effective<1n<<64n,'invalid_effective_reserve');
  return {...result,pool,stage:'POST_BOND',poolCoinCreator:keyAt(p,211),
    reserves:{vaultBase:String(u(base,64)),vaultQuote:String(u(quote,64)),virtualQuote:String(offset),effectiveQuote:String(effective)}};
}

async function publicRead(method,params,signal){
  const r=await fetch('https://api.mainnet-beta.solana.com',{method:'POST',redirect:'error',
    headers:{'content-type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:1,method,params}),signal});
  need(r.ok,r.status===429?'throttled':'rpc_failure');
  const raw=Buffer.from(await r.arrayBuffer());
  need(raw.length<=262144,'oversized_response');
  const body=JSON.parse(raw.toString());
  need(body.id===1&&body.jsonrpc==='2.0'&&!body.error,body.error?.code===429?'throttled':'rpc_error');
  return {snapshot:body.result,responseHash:hash(raw)};
}

export async function verifyPump(mint,{rpc,signal,timeoutMs=6500}={}){
  const start=Date.now();
  try{
    const {addresses}=pumpKeys(mint);
    const method='getMultipleAccounts',params=[addresses,{encoding:'base64',commitment:'finalized'}];
    const stop=AbortSignal.timeout(timeoutMs);
    const abort=signal?AbortSignal.any([signal,stop]):stop;
    abort.throwIfAborted();
    const {snapshot,responseHash}=rpc?{snapshot:await rpc(method,params,abort)}:await publicRead(method,params,abort);
    abort.throwIfAborted();
    const value=readSnapshot(mint,snapshot);
    if(responseHash)value.proof.responseSha256=responseHash;
    return {...value,observedAt:new Date().toISOString(),elapsedMs:Date.now()-start};
  }catch(e){
    return {mint,stage:'UNKNOWN',curve:null,pool:null,quote:null,creator:null,slot:null,reserves:null,proof:null,execution:null,progressBps:null,
      reason:e?.message?.startsWith('pump:')?e.message.slice(5):['TimeoutError','AbortError'].includes(e?.name)?'aborted':'unavailable',
      observedAt:new Date().toISOString(),elapsedMs:Date.now()-start};
  }
}
