import {createHash} from 'node:crypto';
const address=/^[1-9A-HJ-NP-Za-km-z]{32,44}$/;
export function measure(rows,mint,pair,now){
 const start=now-300000, seen=new Set(),wallets=new Map(), trades=[];
 if(!Array.isArray(rows)||!address.test(mint)||!address.test(pair)||!Number.isSafeInteger(now))throw Error('Invalid pool');
 let covered=false,latest=0;
 for(const row of rows){
  const a=row.attributes,t=Date.parse(a.block_timestamp);
  if(!Number.isFinite(t)||t>now)throw Error('Bad clock');
  if(t<start){covered=true;continue}
  const id=row.id,w=a.tx_from_address,amount=Number(a.volume_in_usd);
  const buy=a.kind==='buy';
  if(!id||seen.has(id)||!address.test(w)||!a.tx_hash||a.is_anomalous===true||!(amount>0&&Number.isFinite(amount))||
     (!buy&&a.kind!=='sell')||(buy?a.to_token_address:a.from_token_address)!==mint)throw Error('Ambiguous trades');
  seen.add(id);latest=Math.max(latest,t);
  const usd=buy?amount:-amount;
  wallets.set(w,(wallets.get(w)||0)+usd);
  trades.push({id,w,t,usd,tx:a.tx_hash});
 }
 if(!covered||latest<now-180000)throw Error('Partial or quiet window');
 const sorted=[...wallets].sort((a,b)=>b[1]-a[1]);
 const net=sorted.reduce((s,x)=>s+x[1],0),top=Math.max(0,sorted[0][1]);
 return {source:'GeckoTerminal',mint,pair,start,now,latest,net,without:net-top,top:top?sorted[0][0]:null,buyers:sorted.filter(x=>x[1]>0).length,count:sorted.length,trades};
}
export async function flow(mint,pair){
 if(!address.test(pair)||!address.test(mint))throw Error('Invalid address');
 const r=await fetch('https://api.geckoterminal.com/api/v2/networks/solana/pools/'+pair+'/trades',{redirect:'error',cache:'no-store',signal:AbortSignal.timeout(8000)});
 if(!r.ok)throw Error('No trade feed');
 const raw=await r.text();if(raw.length>1200000)throw Error('Oversize');
 return {...measure(JSON.parse(raw).data,mint,pair,Date.now()),hash:createHash('sha256').update(raw).digest('hex')};
}
