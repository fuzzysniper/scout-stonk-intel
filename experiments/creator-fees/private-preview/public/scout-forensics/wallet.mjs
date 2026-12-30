
import {isMint,count,finite,fresh,stamp,units} from './model.mjs';
const unknown=(label,why)=>({label,value:null,status:'UNKNOWN',scope:why,refs:[]});
export function walletView(data,mint,previous=null,now=Date.now()){
 if(!data)return {status:'UNAVAILABLE',facts:[],unknowns:unknowns(),refs:[],change:null};
 if(data.mint!==mint||!isMint(mint)||data.source!=='Jupiter')throw Error('Wallet source/mint mismatch');
 const stale=data.stale===true||!fresh(data.updatedAt,now)||!fresh(data.fetched,now);
 const status=stale?'STALE':'PROVIDER_REPORTED';
 const refs=Object.entries(data.trace||{}).map(([source,r])=>({source,utc:r.utc,sha256:r.sha256}));
 const m=data.windows?.m5||{};
 const fields=[['Reported 5m traders',count(m.traders)?m.traders:null,'Token-wide provider count; not independently identified people.'],
 ['Reported net buyers',count(m.netBuyers)&&(!count(m.traders)||m.netBuyers<=m.traders)?m.netBuyers:null,'Net buyers are not unique buyers or sellers.'],
 ['Holder count',count(data.holders)?data.holders:null,'Provider-reported snapshot; not a chain-wide census.'],
 ['5m holder change',finite(m.holderChangePct)&&m.holderChangePct>=-100?m.holderChangePct:null,'Percent reported by Jupiter; not an independently observed count change.'],
 ['Top-holder supply',finite(data.topHoldersPct)&&data.topHoldersPct>=0&&data.topHoldersPct<=100?data.topHoldersPct:null,'Provider concentration; not concentration among current buyers.'],
 ['Previous launches (reported)',count(data.devMints)?data.devMints:null,'Jupiter-listed address launch count; individual launches and creator identity unverified.']];
 const facts=fields.map(([label,value,scope])=>({label,value,status:value===null?'UNKNOWN':status,scope,refs}));
 const holdings=data.holdings;
 let hold=null;
 if(holdings&&isMint(data.dev)&&holdings.owner===data.dev&&count(holdings.slot)&&holdings.slot>0&&count(holdings.accounts)){
  const amount=units(holdings.raw,holdings.decimals);
  if(amount!==null)hold={label:'Listed-address token balance',value:amount,status:stale?'STALE':'RPC_REPORTED_FINALIZED',scope:'Exact selected-token base amount, including frozen balances. Not a sale or beneficial ownership proof.',slot:holdings.slot,owner:holdings.owner,refs};
 }
 if(hold)facts.push(hold);
 let change=null;
 if(previous&&previous.mint===mint&&previous.source==='Jupiter'&&stamp(data.updatedAt)>stamp(previous.updatedAt)&&count(data.holders)&&count(previous.holders)){
  change={holders:data.holders-previous.holders,from:previous.updatedAt,to:data.updatedAt,status,scope:'Difference between two manually retrieved provider snapshots; observation gaps remain.'};
 }
 if(previous?.holdings&&hold&&previous.dev===data.dev&&previous.holdings.owner===data.dev&&previous.holdings.decimals===holdings.decimals&&count(previous.holdings.slot)&&holdings.slot>previous.holdings.slot&&units(previous.holdings.raw,holdings.decimals)!==null){
  const delta=BigInt(holdings.raw)-BigInt(previous.holdings.raw);
  change={...(change||{}),balanceBaseUnitDelta:delta.toString(),balanceDecimals:holdings.decimals,fromSlot:previous.holdings.slot,toSlot:holdings.slot,
   balanceScope:'Net balance change only. A decrease may be a transfer; no sale is inferred.'};
 }
 return {status,facts,unknowns:unknowns(),refs,updatedAt:data.updatedAt,fetched:data.fetched,dev:isMint(data.dev)?data.dev:null,change};
}
function unknowns(){return [
 unknown('Unique buyers and sellers','Net buyers and trader counts do not establish either unique-side count.'),
 unknown('Buyer concentration / largest buyer','Requires identified swap participants and a complete, scoped swap denominator.'),
 unknown('Repeated transaction patterns','No reviewed transaction-pattern decoder is connected.'),
 unknown('Confirmed creator sales','Requires creator attribution plus a decoded successful swap and exact asset/quote movements. Ordinary transfers are not sales.'),
 unknown('Funding relationships','No finalized funding history is connected. Shared funding is not common control.'),
 unknown('Previous launch identities','A provider count is not a verified list of launches.'),
 unknown('Smart money / insider identity','Not established by activity, funding, labels or address balance.')
];}
