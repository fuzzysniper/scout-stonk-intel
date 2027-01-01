import {pressure} from './adapter.mjs';

import {esc,usd,time,ago} from '../scout-forensics/view.mjs';
import {fresh} from '../scout-forensics/model.mjs';
import {composeCheck,ageLabel} from './quick-adapter.mjs';
import {newLabel,newPairsReason} from './new-pairs-adapter.mjs';
import {genesisCard} from './genesis-view.mjs';
import {genesisDecision} from './genesis-adapter.mjs';
const metric=(name,value)=>'<div><dt>'+esc(name)+'</dt><dd>'+esc(value)+'</dd></div>';
function token(item,synthetic,now,heading='h2'){
 const r=item.row,m=item.market||r,logo=r.logo&&!synthetic?'<img src="'+esc(r.logo)+'" alt="" loading="lazy" referrerpolicy="no-referrer">':esc((r.symbol||'?').slice(0,1));
 return '<div class="token"><span class="logo" aria-label="'+(r.logo&&!synthetic?'Token logo':'Logo unavailable')+'">'+logo+'</span><div><'+heading+'>'+esc(r.symbol||'TOKEN')+'</'+heading+'><p>'+esc(r.name||'Token investigation')+'</p></div><strong>'+esc(usd(m.marketCap))+'<small>market cap'+(!fresh(m.fetched??r.observedAt,now)&&m.marketCap!=null?' · last known':'')+'</small></strong></div>';
}
export function quickCard(item,now,{synthetic=false,compact=false}={}){
 if(item.genesis&&!compact)return genesisCard(item,now,fees(item.fees,now));
 const v=composeCheck(item,now,{synthetic}),g=genesisDecision(item,now,{synthetic}),m=item.market||item.row,current=fresh(m.fetched??item.row.observedAt,now);
 if(item.newPair){v.label=newLabel(item.newPair.state);v.state=({IGNORE:'pass',WATCH:'watch','QUICK FLIP CANDIDATE':'watch'})[item.newPair.state]||'unknown';v.reasons=[newPairsReason(item.newPair)];if(!fresh(item.newPair.at,now)){v.state='unknown';v.label='Not enough evidence yet';v.reasons=['The first observation is old. Check current evidence.'];}}
 const at=m.fetched??item.row.observedAt,knownTime=Number.isSafeInteger(at)&&at>0&&at<=now+15000;
 const state=current?v.state:'unknown',label=g.stateLabel;
 const reasons=current?v.reasons:[knownTime?'Evidence expired. Refresh to reassess.':'No current source observation is available.'];
 return '<article class="quick-result '+(compact?'compact':'')+'" data-mint="'+esc(item.mint)+'">'+token(item,synthetic,now)+
 (compact?'':'<p class="bond-stage">'+esc(g.stage)+'</p>')+'<div class="verdict '+esc(state)+'"><p class="kicker">'+esc(synthetic?'SYNTHETIC':state==='unknown'?'Evidence incomplete':'Preliminary')+'</p><h3>'+esc(label)+'</h3><ul>'+reasons.slice(0,1).map(s=>'<li>'+esc(s)+'</li>').join('')+'</ul></div>'+
 '<dl class="metrics '+(compact?'':'check-metrics')+'">'+metric('Liquidity',usd(m.liquidity))+metric('Age',ageLabel(item.profile?.createdAt,now))+(compact?'':metric('Holders',item.profile?.mint===item.mint&&fresh(item.profile.fetched,now)&&Number.isSafeInteger(item.profile.holders)?item.profile.holders:item.intel?.mint===item.mint&&fresh(item.intel.fetched,now)&&Number.isSafeInteger(item.intel.holders)?item.intel.holders:'Unknown'))+(compact?'':metric('5m volume',usd(m.volume5m)))+'</dl>'+
 (!compact?'<p class="flow-summary">'+esc(pressure(item.market,item.mint,now).text)+'</p>':'')+
 (compact?'<button class="text-action" data-inspect="'+esc(item.mint)+'">Check token</button>':
 '<details data-key="check-details"><summary>Details &amp; evidence</summary>'+(current?reasons.slice(1).map(r=>'<p>'+esc(r)+'</p>').join(''):'')+'<details data-key="supply"><summary>Supply &amp; developer inventory</summary><dl class="supply-strip">'+metric('Creator exit',current?v.creator:'Unknown')+metric('Bot supply',current?v.bot:'Unknown')+metric('Bundle inventory',current?v.bundle:'Unknown')+'</dl><p>Remaining developer inventory and launch allocation are unknown. Address relationships do not prove common control.</p></details>'+walletEvidence(item,v,now,synthetic)+shortFlow(item,now)+
 '<details data-key="narrative"><summary>Narrative &amp; verified links</summary><p>No verified narrative or endorsement supplied. The exact-mint receipt remains available below.</p></details>'+
 '<details data-key="execution"><summary>Execution &amp; conviction</summary><p>Round-trip cost: unavailable. No two-sided executable quote, size or slippage evidence.</p><p>Rapid-flip characteristics describe the sampled window only. Longer-term conviction, bonding progress and graduation evaluation are not established.</p></details>'+
 '<details data-key="fees"><summary>Creator fees &amp; beneficiaries</summary>'+fees(item.fees,now)+'</details>'+
 '<details data-key="receipts"><summary>Exact CA &amp; source receipts</summary><code>'+esc(item.mint)+'</code><button data-copy="'+esc(item.mint)+'">Copy CA</button>'+
 (!synthetic?'<a href="https://explorer.solana.com/address/'+esc(item.mint)+'" target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer">Open mint evidence</a>':'<p>All figures in this example are synthetic.</p>')+
 '<p>'+esc(item.serverObservation?'Oldest evidence clock':'Market receipt')+': '+esc(time(m.fetched??item.row.observedAt))+'</p><p>Classification source: '+esc(time(v.sourceAt))+'</p>'+
 (item.serverObservation?'<p>Age basis: '+esc(item.serverObservation.evidence?.ageBasis||'Unknown')+'</p>':'')+
 (item.serverObservation?.evidence?.sources||[]).map(s=>'<div class="receipt"><strong>'+esc(s.provider)+' · reported source</strong><p>Received '+esc(time(s.receivedAt))+' · measured '+esc(time(s.sourceAt))+'</p><code>'+esc(s.responseHash)+'</code></div>').join('')+
 Object.entries(item.errors||{}).map(([key,e])=>'<p>'+esc(key)+': '+esc(e)+'</p>').join('')+
 '<p>Current manual endpoints do not export bot-held supply, bundle inventory, authority flags or complete launch-minute creator swaps. Unknown does not mean safe, fraudulent or inactive.</p></details></details>')+
 '<p class="clock">'+esc(synthetic?'Synthetic snapshot':current?'Updated':'Last known')+' · '+esc(ago(m.fetched??item.row.observedAt,now))+'</p></article>';
}
function walletEvidence(item,v,now,synthetic){
 const w=item.wallet,f=v.flow;
 const rows=(w?.facts||[]).map(x=>'<div class="receipt"><strong>'+esc(x.label)+': '+esc(x.value??'Unknown')+'</strong><p>'+esc(x.status)+' · '+esc(x.scope)+'</p></div>').join('');
 return '<details data-key="wallet"><summary>Wallet activity</summary><h4>Pool buying &amp; selling</h4><p>'+esc(f.line)+'</p>'+
 (f.status==='PRELIMINARY'?'<dl class="metrics">'+metric('5m net USD',usd(f.net))+metric('Without largest from-address',usd(f.without))+metric('Net-buying from-addresses',f.buyers)+'</dl><p>'+esc(f.reason)+'</p><p>GeckoTerminal · '+esc(time(f.now))+'</p><code>'+esc(f.hash)+'</code>'+
 '<details data-key="swaps"><summary>Indexed transaction receipts · '+f.trades.length+'</summary>'+f.trades.map(e=>'<div class="receipt"><strong>'+esc(e.usd>0?'Buy':'Sell')+' · '+esc(usd(Math.abs(e.usd)))+'</strong><p>'+esc(time(e.t))+'</p><code>'+esc(e.w)+'</code>'+
 (!synthetic&&/^[1-9A-HJ-NP-Za-km-z]{64,88}$/.test(e.tx)?'<a href="https://explorer.solana.com/tx/'+esc(e.tx)+'" target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer">Transaction evidence</a>':'<p>Transaction link unavailable.</p>')+'</div>').join('')+'</details>':'<p>'+esc(f.reason)+'</p>')+
 '<h4>Holder &amp; address observations</h4>'+ (rows||'<p>No verified holder or address observation available.</p>')+
 (w?.updatedAt?'<p>'+esc(fresh(w.updatedAt,now)?'Source':'Stale source')+': '+esc(time(w.updatedAt))+'</p>':'')+
 '<p>RPC-reported finalized balances verify an account observation only. They do not establish ownership, a sale, independent demand or token safety. Creator exit here covers only returned indexed swaps, not the entire creator history. Indexed from-addresses are not verified token recipients; the #326 finalized receipt path is not connected.</p></details>';
}
function fees(f,now){
 if(!f)return '<p>Fee routing and distributions are unavailable.</p>';
 return '<p>'+esc(f.admin||f.unknown)+'</p>'+
 (f.recipients||[]).map(r=>'<div class="receipt"><strong>'+esc(r.bps/100)+'% allocated</strong><code>'+esc(r.address)+'</code></div>').join('')+
 '<dl class="metrics">'+metric('Accrued SOL',f.accrued?.SOL??'Unknown')+metric('Accrued WSOL',f.accrued?.WSOL??'Unknown')+'</dl>'+
 '<p>'+esc(fresh(f.fetched,now)?'Reported':'Stale / undated')+' · '+esc(time(f.fetched))+'</p>'+
 (f.processor?'<p>'+esc(f.processor.name)+' · processor-reported net USD '+esc(f.processor.netUSD??'Unknown')+'</p>':'')+
 '<p>Accrued balances are not verified distributions. Processor settlement is not a bank receipt. Final beneficiary receipt and endorsement remain unknown.</p>';
}

function shortFlow(item,now){
 const d=item.serverObservation,e=d?.evidence,activity=e?.activity;
 return '<details data-key="flow"><summary>Short-window flow</summary>'+
 (activity?['m1','m5'].map(h=>{const a=activity[h],current=a&&fresh(a.source.sourceAt??a.source.receivedAt,now);return '<h4>'+h.slice(1)+' minute</h4><p>'+(!current?'Current flow unavailable.':esc(a.buys??'Unknown')+' buys · '+esc(a.sells??'Unknown')+' sells · net '+esc(usd(a.netBuyingUsd)))+'</p>'+(a?'<p>'+esc(a.source.provider)+' · receipt '+esc(time(a.source.receivedAt))+' · source '+esc(time(a.source.sourceAt))+'</p><code>'+esc(a.source.responseHash)+'</code>':'');}).join(''):'<p>No compatible short-window receipt supplied.</p>')+'</details>';
}
