
import {esc,usd,time} from '../scout-forensics/view.mjs';
import {fresh} from '../scout-forensics/model.mjs';
import {adaptConsumer,pressure} from './adapter.mjs';
const text=(label,value)=>'<div class="answer"><dt>'+esc(label)+'</dt><dd>'+esc(value)+'</dd></div>';
export function resultCard(item,{now,synthetic=false,tracked=false}){
 const r=item.row,b=adaptConsumer(item.packet,r.mint,now,{synthetic}),flow=pressure(item.market,r.mint,now);
 const change5m=item.market?.change5m;
 const reportedChange=fresh(item.market?.fetched,now)&&typeof change5m==='number'&&Number.isFinite(change5m)&&change5m>=-100?(change5m===0?'Reported price is unchanged over 5m.':'Reported price '+(change5m>0?'rose ':'fell ')+Math.abs(Number(change5m.toFixed(2)))+'% over 5m.'):null;
 const change=b.status==='SYNTHETIC'?b.change:reportedChange??b.change;
 const current=fresh(r.observedAt,now), caution=!current?'This snapshot is stale or undated.':b.caution;
 const f=item.market?.walletFlow;
 const live=!synthetic&&current&&f?.mint===r.mint&&f.pair===r.pair&&fresh(f.now,now)&&Number.isFinite(f.net)&&Number.isFinite(f.without);
 const money=n=>(n<0?'−':n>0?'+':'')+'$'+Math.abs(n).toLocaleString('en-US',{maximumFractionDigits:2});
 const verdict=live?(f.net<=0?'Net selling':f.without<=0?'One address tips the balance':'Net buying survives the largest buyer'):'';
 const line=live?'<p class="change">'+esc(verdict)+'</p><p class="pressure">5m '+money(f.net)+' · Without top buyer '+money(f.without)+'</p>':'';
 const more=live?'<h3>Pool trades · 5 min</h3><p>'+f.buyers+' net buyers among '+f.count+' addresses. Removing the largest net buyer also removes its sales.</p><p class="muted">GeckoTerminal · '+esc(time(f.now))+' · addresses may share an owner. Indexed swaps only.</p><code>'+esc(f.pair)+'</code>'+(f.top?'<p>Top net buyer</p><code>'+esc(f.top)+'</code>':''):'';
 const logo=r.logo&&!synthetic?'<img src="'+esc(r.logo)+'" alt="" loading="lazy" referrerpolicy="no-referrer">':esc(r.symbol.slice(0,1));
 const cap=r.marketCap===null||r.marketCap===undefined?'MC unknown':usd(r.marketCap)+' MC'+(!current?' · last known':'');
 return '<article class="result" data-result="'+esc(r.mint)+'" aria-label="'+esc(r.symbol)+' result">'+
 '<div class="token"><span class="logo" aria-label="'+(r.logo&&!synthetic?'Token logo':'Logo unavailable; initial shown')+'">'+logo+'</span><div><h2>'+esc(r.symbol)+'</h2><p>'+esc(r.name)+'</p></div><strong>'+esc(cap)+'</strong></div>'+
 line+ '<p class="change">'+esc(change)+'</p><p class="pressure">'+esc(flow.text)+'</p>'+
 '<p class="caution"><span>Caution</span> '+esc(!live&&!synthetic?'Wallet flow unavailable or stale. '+caution:caution)+'</p>'+
 '<div class="card-actions"><button data-track="'+esc(r.mint)+'" aria-pressed="'+tracked+'">'+(tracked?'Tracked':'Track')+'</button><details class="detail" data-details="'+esc(r.mint)+'"><summary>Details</summary>'+
 '<div class="expanded">'+more+'<h3>The supply picture</h3><dl>'+text('Who is selling?',b.selling)+text('Who is buying?',b.buying)+text('Is selling slowing?',b.slowing)+text('How much remains?',b.inventory)+'</dl>'+
 '<p class="muted">Market-wide context: '+esc(b.market)+'</p>'+
 '<details data-sub="market"><summary>Market &amp; creator fees</summary>'+
 '<dl>'+text('Liquidity',usd(r.liquidity))+text('5m volume',usd(item.market?.volume5m??r.volume5m))+text('Holders',item.wallet?.facts?.find(x=>x.label==='Holder count')?.value??'Unknown')+text('Age at observation',Number.isFinite(r.ageMs)?Math.floor(r.ageMs/3600000)+'h':'Unknown')+'</dl>'+
 '<p class="muted">Market snapshot: '+esc(time(r.observedAt))+' · '+(current?'reported':'stale or undated')+'</p>'+
 '<p>'+esc(item.fees?.admin??'Creator fee administration unknown.')+'</p>'+
 (item.fees?.recipients||[]).map(x=>'<p>'+esc(x.bps/100)+'% allocated to <code>'+esc(x.address)+'</code></p>').join('')+
 '<dl>'+text('Accrued SOL',item.fees?.accrued?.SOL??'Unknown')+text('Accrued WSOL',item.fees?.accrued?.WSOL??'Unknown')+'</dl>'+
 '<p class="muted">Fee snapshot: '+esc(item.fees?.state??'Unavailable')+' · '+esc(time(item.fees?.fetched))+'. Accrued fees are not verified payouts. Beneficiary receipt and endorsement remain unknown.</p>'+
 (item.wallet?.facts||[]).map(x=>'<p>'+esc(x.label)+': '+esc(x.value??'Unknown')+' · '+esc(x.status)+'</p>').join('')+'</details>'+
 '<details data-sub="evidence"><summary>Evidence &amp; exact CA</summary><code>'+esc(r.mint)+'</code><button data-copy="'+esc(r.mint)+'">Copy CA</button>'+
 (!synthetic?'<a href="https://explorer.solana.com/address/'+esc(r.mint)+'" target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer">Open mint on Solana Explorer ↗</a>':'<p>DEMO / SYNTHETIC · no live transaction claimed.</p>')+
 '<p>'+esc(b.status)+' · '+esc(time(b.at))+'</p><p>'+esc(flow.scope)+'<br>'+esc(time(flow.at))+'</p>'+
 b.receipts.map(x=>'<div class="receipt"><strong>'+esc(x.id)+'</strong><p>'+esc(x.source)+'<br>Source '+esc(time(x.sourceAt))+'<br>Received '+esc(time(x.receivedAt))+'</p><code>'+esc(x.bodySha256)+'</code></div>').join('')+
 (item.wallet?.refs||[]).concat(item.fees?.refs||[]).map(x=>'<p>'+esc(x.source)+' · '+esc(x.utc)+'<br><code>'+esc(x.sha256)+'</code></p>').join('')+
 '<p class="muted">B receipts retain hashes and clocks. Original transaction locators are not supplied by this output. No link is invented.</p></details>'+
 '<details data-sub="limits"><summary>Limits &amp; source status</summary>'+b.limitations.map(x=>'<p>'+esc(x)+'</p>').join('')+
 Object.entries(item.errors||{}).map(([k,v])=>'<p>'+esc(k)+': '+esc(v)+'</p>').join('')+
 '<p>Genuine validated wallet samples: 0. A source authentication is pending. No verified trading performance or ownership claim. '+(synthetic?'Every illustrated claim is synthetic.':'No synthetic fallback is permitted.')+'</p></details>'+
 '</div></details></div><p class="freshness">'+esc(synthetic?'DEMO / SYNTHETIC · fixed fixture clock':current?'Manual snapshot':'Stale / unknown')+' · '+esc(time(r.observedAt))+'</p></article>';
}
export function emptyState(kind='initial'){
 const states={initial:['See what changed.','Scan the shortlist, or paste any Solana CA.'],quiet:['Nothing qualified.','No recommendation manufactured.'],unavailable:['Evidence unavailable.','Try again manually. No examples were substituted.'],partial:['Not enough evidence.','The evaluated population is incomplete.']};
 const [title,body]=states[kind]||states.unavailable;
 return '<section class="empty"><h2>'+title+'</h2><p>'+body+'</p></section>';
}
