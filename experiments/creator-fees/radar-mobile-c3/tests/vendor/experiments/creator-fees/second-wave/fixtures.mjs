// ALL prices, trades, balances and receipts here are SYNTHETIC. Public case mint is only an identifier.
import {WSOL,FREENET} from '../private-preview/lib/contract.mjs';
export const NOW=1798588800000; // fixed UTC boundary, not a live clock
const chars='123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
export function key(n,bytes=32){let x=BigInt(n),out='';while(x){out=chars[Number(x%58n)]+out;x/=58n}let nonzero=0,t=BigInt(n);while(t){nonzero++;t>>=8n}return '1'.repeat(bytes-nonzero)+out}
export function fixture(){
 const asOf=NOW,pool=key(555),start=asOf-4*3600000,minute=60000,protocol=key(999),sellers=[1,2,3].map(n=>key(n)),buyers=[10,11,12,13,14].map(n=>key(n)),evidenceIds=['fixture'];
 const ev={id:'fixture',source:'SYNTHETIC OFFLINE ONLY',sha256:'f'.repeat(64),receivedAt:asOf,sourceAt:asOf,mint:FREENET,pool,quoteMint:WSOL};
 const tagged=(x)=>({...x,knownAt:asOf,evidenceIds});
 const trades=[],impacts=[];let sequence=1;
 const add=(wallet,side,ts,tokens,usd,impact=.001)=>{const t={ts,slot:100000+Math.floor((ts-start)/1000),signature:key(sequence++,64),index:0,side,wallet,baseRaw:String(Math.round(tokens*1e6)),quoteRaw:String(Math.round(usd/100*1e9)),usd,priceUsd:1.5};trades.push(t);if(side==='sell')impacts.push(tagged({signature:t.signature,index:0,preMidUsd:1.5,postMidUsd:1.5*(1-impact)}));};
 for(const wallet of sellers)add(wallet,'sell',start+60*minute+sequence*1000,8000,12000,.1);
 // A returner is known before the three detection windows and retained into consolidation.
 add(buyers[0],'buy',asOf-70*minute,10,15);
 for(let w=0;w<3;w++){
  const ws=asOf-(3-w)*15*minute;
  for(let i=0;i<buyers.length;i++)add(buyers[i],'buy',ws+60000+i*10000,[200,300,450][w],[300,450,675][w]);
  const count=[3,2,1][w];for(let i=0;i<count;i++)add(sellers[i],'sell',ws+300000+i*10000,[300,300,300][w],[450,450,450][w],[.03,.015,.005][w]);
 }
 trades.sort((a,b)=>a.ts-b.ts||a.slot-b.slot||a.signature.localeCompare(b.signature)||a.index-b.index);
 const raw=n=>String(Math.round(n*1e6)),opening=new Map([...sellers.map(w=>[w,10000n*1000000n]),...buyers.map(w=>[w,0n])]);
 const balances=[...opening].map(([wallet,initial])=>{const net=trades.filter(t=>t.wallet===wallet).reduce((n,t)=>n+(t.side==='buy'?BigInt(t.baseRaw):-BigInt(t.baseRaw)),0n),balance=initial+net;return tagged({wallet,at:asOf,raw:balance.toString(),sellableRaw:balance.toString(),movementsComplete:true})});
 const market=[];for(let i=0;i<=48;i++){const ts=start+i*5*minute;const price=i<=6?1+i*2/3:i<24?5-(i-6)*3.5/18:1.5+(i%2)*.01;market.push(tagged({ts,priceUsd:price,liquidityUsd:i<=6?50000:40000}))}market.at(-1).priceUsd=1.55;
 const supply=1000000n*1000000n,other=supply-balances.reduce((n,x)=>n+BigInt(x.raw),0n);
 const snapshot={version:'wave-v1',mint:FREENET,pool,quoteMint:WSOL,asOf,coverage:{profile:'wave-b-coverage/1',knownAt:asOf,tradeEvidenceIds:evidenceIds,intervals:[tagged({start,end:asOf,complete:true})]},trades,wallets:{profile:'wave-b-wallets/1',protocolAccounts:[protocol],protocolAccountsComplete:true,balances},evidence:[ev]};
 const history={version:'wave-history-b/1',profile:'wave-b-input/1',synthetic:true,mint:FREENET,pool,quoteMint:WSOL,start,knownAt:asOf,market,
 early:tagged({at:start,complete:true,selection:'captured-early-cohort',members:sellers.map(wallet=>({wallet,raw:raw(10000)}))}),holdings:tagged({at:asOf-75*minute,complete:true,members:[...sellers.map(wallet=>({wallet,raw:raw(2000)})),...buyers.map(wallet=>({wallet,raw:'0'}))]}),
 creators:[tagged({wallet:sellers[2],at:start})],creatorsComplete:true,links:[],linksComplete:true,impacts,extractions:[],extractionsComplete:true,distribution:tagged({at:asOf,basis:'owner_aggregated',complete:true,supplyRaw:supply.toString(),owners:[...balances.map(x=>({wallet:x.wallet,raw:x.raw})),{wallet:protocol,raw:other.toString()}]})};
 return {snapshot,history};
}
export function rebalance(x){
 const {snapshot:s,history:h}=x;for(const b of s.wallets.balances){const initial=h.early.members.find(m=>m.wallet===b.wallet)?.raw??'0';const net=s.trades.filter(t=>t.wallet===b.wallet).reduce((n,t)=>n+(t.side==='buy'?BigInt(t.baseRaw):-BigInt(t.baseRaw)),0n);b.raw=(BigInt(initial)+net).toString();b.sellableRaw=b.raw;}
 const protocol=s.wallets.protocolAccounts[0],sum=s.wallets.balances.reduce((n,b)=>n+BigInt(b.raw),0n);h.distribution.owners=[...s.wallets.balances.map(b=>({wallet:b.wallet,raw:b.raw})),{wallet:protocol,raw:(BigInt(h.distribution.supplyRaw)-sum).toString()}];
 const keys=new Set(s.trades.map(t=>t.signature+':'+t.index));h.impacts=h.impacts.filter(i=>keys.has(i.signature+':'+i.index));return x;
}
