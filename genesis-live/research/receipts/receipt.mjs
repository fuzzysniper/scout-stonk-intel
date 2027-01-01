// Input: finalized jsonParsed getTransaction result plus independently selected pool owner.
// Identifies net token recipients only. Does not prove a purchase, control or retention.
const key = x => typeof x === 'string' && /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(x);
const unknown = reason => ({state:'unknown',reason});
export function receipt(tx,mint,pool){
  const meta=tx?.meta, payer=tx?.transaction?.message?.accountKeys?.[0];
  const signature=tx?.transaction?.signatures?.[0];
  if (!key(mint)||!key(pool)||!key(payer?.pubkey)||payer.signer!==true||
      !Number.isSafeInteger(tx?.slot)||tx.slot<1||typeof signature!=='string'||
      !/^[1-9A-HJ-NP-Za-km-z]{64,88}$/.test(signature)||meta?.err!==null)
    return unknown('invalid transaction');
  const changes=new Map();
  let decimals;
  for (const [rows,direction] of [[meta.preTokenBalances,-1n],[meta.postTokenBalances,1n]]){
    if(!Array.isArray(rows))return unknown('missing balances');
    const seen=new Set();
    for (const row of rows){
      if(!key(row?.mint)||!Number.isInteger(row.accountIndex)||row.accountIndex<0||
         seen.has(row.accountIndex))return unknown('invalid account');
      seen.add(row.accountIndex);
      if(row.mint!==mint)continue;
      const u=row.uiTokenAmount;
      if(!key(row.owner)||typeof u?.amount!=='string'||!/^\d{1,20}$/.test(u.amount)||
         BigInt(u.amount)>18446744073709551615n||!Number.isInteger(u.decimals)||
         u.decimals<0||u.decimals>255)return unknown('invalid balance');
      decimals??=u.decimals;
      if(decimals!==u.decimals)return unknown('inconsistent decimals');
      changes.set(row.owner,(changes.get(row.owner)??0n)+direction*BigInt(u.amount));
    }
  }
  const delta=changes.get(pool);
  if(!delta||delta>=0n||[...changes.values()].reduce((a,b)=>a+b,0n)!==0n)
    return unknown('unmatched pool outflow');
  const other=[...changes].filter(([owner,d])=>owner!==pool&&d!==0n);
  if(other.length!==1)return unknown('multiple counterparties');
  const [recipient,amount]=other[0];
  return {state:'net receipt',signature,slot:tx.slot,mint,pool,decimals,
    raw:amount.toString(),recipient,payer:payer.pubkey,distinct:recipient!==payer.pubkey};
}
export function bundleShare(audit){
  const value=audit?.bundlerStats?.holdingPct;
  return Number.isFinite(value)&&value>=0&&value<=100?value:null;
}
