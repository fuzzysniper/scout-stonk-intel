
import {esc,usd,time,short,pct} from '../scout-forensics/view.mjs';
import {fresh} from '../scout-forensics/model.mjs';
import {composeCheck,ageLabel} from './quick-adapter.mjs';
import {QUICK_HORIZONS,horizonLabel,summarize} from './quick-tracking.mjs';
const metric=(name,value)=>'<div><dt>'+esc(name)+'</dt><dd>'+esc(value)+'</dd></div>';
function token(item,synthetic,now,heading='h2'){
 const r=item.row,m=item.market||r,logo=r.logo&&!synthetic?'<img src="'+esc(r.logo)+'" alt="" loading="lazy" referrerpolicy="no-referrer">':esc((r.symbol||'?').slice(0,1));
 return '<div class="token"><span class="logo" aria-label="'+(r.logo&&!synthetic?'Token logo':'Logo unavailable')+'">'+logo+'</span><div><'+heading+'>'+esc(r.symbol||'TOKEN')+'</'+heading+'><p>'+esc(r.name||'Token investigation')+'</p></div><strong>'+esc(usd(m.marketCap))+'<small>market cap'+(!fresh(m.fetched??r.observedAt,now)&&m.marketCap!=null?' · last known':'')+'</small></strong></div>';
}
export function quickCard(item,now,{synthetic=false,compact=false}={}){
 const v=composeCheck(item,now,{synthetic}),m=item.market||item.row,current=fresh(m.fetched??item.row.observedAt,now);
 const at=m.fetched??item.row.observedAt,knownTime=Number.isSafeInteger(at)&&at>0&&at<=now+15000;
 const state=current?v.state:'unknown',label=current?v.label:knownTime?'Evidence expired':'Evidence unavailable';
 const reasons=current?v.reasons:[knownTime?'Refresh to reassess this token.':'No current source observation is available.'];
 return '<article class="quick-result '+(compact?'compact':'')+'" data-mint="'+esc(item.mint)+'">'+token(item,synthetic,now)+
 '<div class="verdict '+esc(state)+'"><p class="kicker">'+esc(synthetic?'DEMO / SYNTHETIC':state==='unknown'?'Unverified / incomplete':'Preliminary · provider reported')+'</p><h3>'+esc(label)+'</h3><ul>'+reasons.slice(0,compact?1:3).map(s=>'<li>'+esc(s)+'</li>').join('')+'</ul></div>'+
 '<dl class="metrics">'+metric('Liquidity',usd(m.liquidity))+metric('Age',ageLabel(item.profile?.createdAt,now))+metric('5m volume',usd(m.volume5m))+'</dl>'+
 (compact?'<button class="text-action" data-inspect="'+esc(item.mint)+'">Check token</button>':
 '<dl class="supply-strip">'+metric('Creator exit',current?v.creator:'Unknown')+metric('Bot supply',current?v.bot:'Unknown')+metric('Bundle inventory',current?v.bundle:'Unknown')+'</dl>'+walletEvidence(item,v,now,synthetic)+
 '<details data-key="fees"><summary>Creator fees &amp; beneficiaries</summary>'+fees(item.fees,now)+'</details>'+
 '<details data-key="receipts"><summary>Exact CA &amp; source receipts</summary><code>'+esc(item.mint)+'</code><button data-copy="'+esc(item.mint)+'">Copy CA</button>'+
 (!synthetic?'<a href="https://explorer.solana.com/address/'+esc(item.mint)+'" target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer">Open mint evidence</a>':'<p>All figures in this example are synthetic.</p>')+
 '<p>Market receipt: '+esc(time(m.fetched??item.row.observedAt))+'</p><p>Classification source: '+esc(time(v.sourceAt))+'</p>'+
 Object.entries(item.errors||{}).map(([key,e])=>'<p>'+esc(key)+': '+esc(e)+'</p>').join('')+
 '<p>Current manual endpoints do not export bot-held supply, bundle inventory, authority flags or complete launch-minute creator swaps. Unknown does not mean safe, fraudulent or inactive.</p></details>')+
 '<p class="clock">'+esc(synthetic?'Fixed synthetic clock':current?'Manual receipt':'Stale / unknown')+' · '+esc(time(m.fetched??item.row.observedAt))+'</p></article>';
}
function walletEvidence(item,v,now,synthetic){
 const w=item.wallet,f=v.flow;
 const rows=(w?.facts||[]).map(x=>'<div class="receipt"><strong>'+esc(x.label)+': '+esc(x.value??'Unknown')+'</strong><p>'+esc(x.status)+' · '+esc(x.scope)+'</p></div>').join('');
 return '<details data-key="wallet"><summary>Wallet evidence</summary><h4>Pool buying &amp; selling</h4><p>'+esc(f.line)+'</p>'+
 (f.status==='PRELIMINARY'?'<dl class="metrics">'+metric('5m net USD',usd(f.net))+metric('Without largest buyer',usd(f.without))+metric('Net-buying addresses',f.buyers)+'</dl><p>'+esc(f.reason)+'</p><p>GeckoTerminal · '+esc(time(f.now))+'</p><code>'+esc(f.hash)+'</code>'+
 '<details data-key="swaps"><summary>Indexed transaction receipts · '+f.trades.length+'</summary>'+f.trades.map(e=>'<div class="receipt"><strong>'+esc(e.usd>0?'Buy':'Sell')+' · '+esc(usd(Math.abs(e.usd)))+'</strong><p>'+esc(time(e.t))+'</p><code>'+esc(e.w)+'</code>'+
 (!synthetic&&/^[1-9A-HJ-NP-Za-km-z]{64,88}$/.test(e.tx)?'<a href="https://explorer.solana.com/tx/'+esc(e.tx)+'" target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer">Transaction evidence</a>':'<p>Transaction link unavailable.</p>')+'</div>').join('')+'</details>':'<p>'+esc(f.reason)+'</p>')+
 '<h4>Holder &amp; address observations</h4>'+ (rows||'<p>No verified holder or address observation available.</p>')+
 (w?.updatedAt?'<p>'+esc(fresh(w.updatedAt,now)?'Source':'Stale source')+': '+esc(time(w.updatedAt))+'</p>':'')+
 '<p>RPC-reported finalized balances verify an account observation only. They do not establish ownership, a sale, independent demand or token safety. Creator exit here covers only returned indexed swaps, not the entire creator history.</p></details>';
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
export function trackingPanel(rows,{report=null,cohort='private',now,synthetic=false}){
 const stale=report?!fresh(report.asOf,now):false;
 const selected=cohort==='public'?rows.filter(r=>r.kind==='signal'):rows;
 const controls=cohort==='public'?rows.filter(r=>r.kind==='control'):[];
 const latest=selected.length?Math.max(...selected.map(r=>r.at)):null;
 const health=cohort==='private'?'This tab only · background collection off':'Background collection unconfirmed';
 return '<div class="tracking-head"><p class="kicker">'+esc(synthetic?'DEMO / SYNTHETIC':cohort==='private'?'PRIVATE MANUAL CHECKS':'SUPPLIED PUBLIC DISCOVERIES')+'</p><h2>'+selected.length+' checks recorded</h2><p>'+health+'</p><p class="clock">Last receipt '+esc(time(cohort==='public'?report?.health?.lastReceipt:latest))+'</p></div>'+
 (cohort==='public'&&!report?'<div class="empty"><h3>No public report connected</h3><p>Background discoveries cannot be confirmed from this browser.</p></div>':
 '<p class="muted">'+(stale?'Stale report · outcomes shown at its original timestamp.':cohort==='private'?'Private checks stay in memory until this tab closes.':'Supplied report; receipt authenticity and current collector health are unconfirmed.')+'</p>'+
 '<div class="table-wrap"><table><caption>Outcomes at each checkpoint</caption><thead><tr><th scope="col">After</th><th scope="col">Median</th><th scope="col">Up %</th><th scope="col">Seen</th><th scope="col">Missing</th></tr></thead><tbody>'+
 QUICK_HORIZONS.map(h=>{const s=summarize(selected,h);return '<tr><th scope="row">'+horizonLabel(h)+'</th><td>'+esc(s.median===null?'—':pct(s.median))+'</td><td>'+esc(s.hitRate===null?'—':Math.round(s.hitRate)+'%')+'</td><td>'+s.observed+'/'+s.total+'</td><td>'+s.missing+'</td></tr>';}).join('')+'</tbody></table></div>'+
 '<details data-key="method"><summary>Sample sizes &amp; missing outcomes</summary><p>Up % is the share of observed price outcomes above the baseline. Missing observations are excluded from that percentage, not counted as losses. These are price snapshots, not executable or net trading returns.</p>'+
 QUICK_HORIZONS.map(h=>{const s=summarize(selected,h);return '<p>'+horizonLabel(h)+': '+s.observed+' observed, '+s.pending+' pending/due, '+s.missing+' missing ('+s.noBaseline+' without a baseline).</p>';}).join('')+
 (cohort==='private'?'<p>Current manual responses provide no eligible post-classification price baseline. Outcomes remain unknown; market-cap changes are never substituted for price returns.</p>':'<p>Public discoveries and controls are separate from private checks. Next scheduled observation and background persistence cannot be confirmed by a report file.</p>')+'</details>'+
 (controls.length?'<details data-key="controls"><summary>Public controls · '+controls.length+'</summary>'+QUICK_HORIZONS.map(h=>{const s=summarize(controls,h);return '<p>'+horizonLabel(h)+' · median '+esc(s.median===null?'unknown':pct(s.median))+' · '+s.observed+'/'+s.total+' observed</p>';}).join('')+'</details>':'')+
 '<details data-key="records"><summary>Recorded checks · '+selected.length+'</summary>'+selected.map(r=>'<article class="receipt"><strong>'+esc(short(r.mint))+' · '+esc(r.decision.state)+'</strong><p>'+esc(time(r.at))+' · '+esc(r.source||'Supplied public report')+'</p><code>'+esc(r.mint)+'</code>'+r.checks.map(c=>'<p>'+horizonLabel(c.h)+' · '+esc(c.state)+(c.state==='seen'?' · '+esc(pct(c.pct)):'')+'</p>').join('')+'</article>').join('')+'</details>')+
 (report?'<details data-key="health"><summary>Collector report</summary><p>'+esc(report.health.source)+'</p><p>Reported scans '+esc(report.health.scans??'Unknown')+' · errors '+esc(report.health.errors??'Unknown')+'</p><p>Report time '+esc(time(report.asOf))+' · '+esc(stale?'stale':'recent')+'</p><p>Next checkpoint: unknown. No authenticated collector status is attached.</p></details>':'');
}
