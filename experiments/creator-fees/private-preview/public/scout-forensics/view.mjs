
import {reason,warnings,fresh,units,isMint} from './model.mjs';
export const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const usd=x=>x===null||x===undefined?'Unknown':new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',notation:'compact',maximumFractionDigits:1}).format(x);
export const pct=x=>x===null||x===undefined?'Unknown':(x>0?'+':'')+Number(x.toFixed(2))+'%';
export const short=x=>x?x.slice(0,5)+'…'+x.slice(-5):'Unknown';
export const time=x=>x&&Number.isFinite(new Date(x).getTime())?new Date(x).toISOString().replace('T',' ').replace('.000Z',' UTC'):'Time unknown';
export function ago(t,now){if(!Number.isFinite(t)||t>now)return 'Time unknown';const m=Math.floor((now-t)/60000);return m<1?'just now':m<60?m+'m ago':m<1440?Math.floor(m/60)+'h ago':Math.floor(m/1440)+'d ago';}
const fact=(label,value,cls='')=>'<div class="fact '+cls+'"><dt>'+esc(label)+'</dt><dd>'+esc(value)+'</dd></div>';
const notice=(text,cls='unknown')=>'<p class="'+cls+'">'+esc(text)+'</p>';
const link=(url,label)=>'<a target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer" href="'+esc(url)+'">'+esc(label)+' ↗</a>';
function identity(r,synthetic,heading=false){
 return '<div class="token-id"><span class="avatar" aria-hidden="true">'+(!synthetic&&typeof r.logo==='string'&&/^https:\/\/cdn\.dexscreener\.com\/cms\/images\/[\w-]{1,128}(?:\?width=128&height=128&quality=90&format=auto)?$/.test(r.logo)?'<img src="'+esc(r.logo)+'" alt="" loading="lazy" referrerpolicy="no-referrer">':esc((r.symbol||'?').slice(0,1)))+'</span><div><'+(heading?'h1':'strong')+'>'+esc(r.symbol)+'</'+(heading?'h1':'strong')+'><small>'+esc(r.name)+'</small></div></div>';
}
export function card(r,now,watch,synthetic){
 const risks=warnings(r,now);
 return '<article class="candidate" data-mint="'+esc(r.mint)+'"><div class="card-top">'+identity(r,synthetic)+'<button class="icon ghost watch" data-watch="'+esc(r.mint)+'" aria-pressed="'+watch+'" aria-label="'+(watch?'Unwatch ':'Watch ')+esc(r.symbol)+'">'+(watch?'Watching':'Watch')+'</button></div>'+
 '<p class="reason">'+esc(reason(r))+'</p><dl class="metrics">'+fact('Market cap',usd(r.marketCap))+fact('Liquidity',usd(r.liquidity))+fact('Token age',r.ageMs===null?'Unknown':r.ageMs<3600000?Math.floor(r.ageMs/60000)+'m':Math.floor(r.ageMs/3600000)+'h')+fact('5m price',pct(r.change5m),r.change5m<0?'negative':'')+'</dl>'+
 notice(risks[0],/^(Thin|Price|Already)/.test(risks[0])?'warning':'unknown')+
 '<div class="card-foot"><small>'+esc(r.mode)+' · first seen '+esc(ago(r.firstSeen,now))+'<br>In this browser session / family</small><button data-inspect="'+esc(r.mint)+'" class="inspect">Inspect <span aria-hidden="true">→</span></button></div>'+
 '<details><summary>Measurements &amp; source</summary><dl class="metrics">'+fact('5m volume',usd(r.volume5m))+fact('Rolling pace',r.pace===null?'Unknown':r.pace.toFixed(2)+'×')+fact('Reported traders',r.traders??'Unknown')+fact('Venue / platform',r.venue+' / unknown')+'</dl><p class="muted">Rolling 5m vs preceding 55m average; not a completed UTC hour. Venue does not establish launch platform.</p><code>'+esc(r.mint)+'</code><button class="ghost" data-copy="'+esc(r.mint)+'">Copy CA</button><p>'+esc(time(r.observedAt))+'</p>'+(!synthetic?link('https://dexscreener.com/solana/'+r.pair,'Selected pair evidence'):'<p>SYNTHETIC — no real transaction or market link</p>')+'</details></article>';
}
export function filterPanel(state,venues){
 const v=k=>esc(state.filters[k]||'');
 return '<details id="filters"><summary>Refine shortlist</summary><form id="filter-form"><div class="form-grid"><label>Sort<select name="sort"><option value="earliest" '+(state.sort==='earliest'?'selected':'')+'>Earliest detected here</option><option value="pace" '+(state.sort==='pace'?'selected':'')+'>Strongest acceleration</option></select></label><label>Signal family<select name="family"><option value="">All loaded families</option><option value="radar-pilot-1" '+(state.filters.family==='radar-pilot-1'?'selected':'')+'>Shortlist V1</option><option value="radar-discovery-2" '+(state.filters.family==='radar-discovery-2'?'selected':'')+'>Discovery V2</option></select></label>'+
 ['capMin','capMax','liqMin','liqMax','ageMax'].map((k,i)=>'<label>'+['Min market cap · USD','Max market cap · USD','Min liquidity · USD','Max liquidity · USD','Max token age · hours'][i]+'<input inputmode="decimal" type="number" min="0" step="any" name="'+k+'" value="'+v(k)+'"></label>').join('')+
 '<label>DEX venue<select name="venue"><option value="">All venues</option>'+venues.map(x=>'<option '+(state.filters.venue===x?'selected':'')+'>'+esc(x)+'</option>').join('')+'</select></label></div><p class="muted">Launch-platform filtering is unavailable: the current contract does not establish origin. Active numeric filters exclude unknown values.</p><button>Apply filters</button><button type="button" class="ghost" data-reset-filters>Reset</button><p id="filter-error" role="alert"></p></form></details>';
}
function references(refs){
 return '<details><summary>Source receipts</summary>'+(!refs?.length?'<p>Original receipt unavailable.</p>':refs.map(r=>'<div class="receipt"><strong>'+esc(r.source)+'</strong><p>'+esc(time(r.utc))+'</p><code>'+esc(r.sha256||'Response hash unavailable')+'</code></div>').join(''))+'</details>';
}
export function detail(r,{wallet,fees,market,profile,errors={},loading=false,now,synthetic=false,previousSeen=false,watched=false}){
 const mint=r.mint;const moving=market?{...r,...market}:r;
 const result='<div class="detail-top"><button data-back class="ghost">← Back</button><button data-copy="'+esc(mint)+'" class="ghost">Copy CA</button></div>'+
 identity({...r,name:market?.name||r.name,symbol:market?.symbol||r.symbol,logo:market?.logo||r.logo},synthetic,true)+
 '<p class="muted">'+(synthetic?'DEMO / SYNTHETIC':loading?'Reading evidence…':'Manual snapshot; no background monitoring')+'</p>'+
 '<div class="detail-actions"><button data-refresh-detail '+(loading?'disabled':'')+'>Refresh evidence</button><button class="ghost" data-watch="'+esc(mint)+'" aria-pressed="'+watched+'">'+(watched?'Watching':'Watch')+'</button><button class="ghost" data-share="'+esc(mint)+'">Copy lookup link</button></div>'+
 (Object.keys(errors).length?'<details><summary>Some evidence unavailable · '+Object.keys(errors).length+' sources</summary>'+Object.entries(errors).map(([k,v])=>notice(k+': '+v,'warning')).join('')+'</details>':'')+
 '<section class="question"><h2>Why is this moving?</h2><p class="reason">'+esc(r.family?reason(r):'No Radar detection is established for this manual lookup.')+'</p>'+
 '<dl class="metrics">'+fact('Market cap',usd(moving.marketCap))+fact('Liquidity',usd(moving.liquidity))+fact('5m price',pct(moving.change5m))+fact('5m volume',usd(moving.volume5m))+'</dl>'+
 notice(!fresh(market?.fetched??r.observedAt,now)?'Stale or unavailable market snapshot. Current movement is unknown.':'DEX Screener pair snapshot; price response is not a cause or an executable quote.')+
 '<details><summary>Detection &amp; market evidence</summary><p>'+esc(r.family||'Manual lookup · outside Radar population')+'</p><p>'+esc(r.observedAt?time(r.observedAt):'No detection time')+'</p><p>First seen '+esc(r.firstSeen?time(r.firstSeen):'unknown')+' in this browser session / family.</p><p>Token age '+esc(profile?.createdAt?ago(profile.createdAt,now):r.ageMs!==null&&r.ageMs!==undefined?Math.floor(r.ageMs/3600000)+'h at detection':'unknown')+'</p>'+
 (!synthetic&&isMint(moving.pair)?link('https://dexscreener.com/solana/'+moving.pair,'Original selected pair'):'<p>Pair evidence unavailable.</p>')+'</details></section>'+
 '<section class="question"><h2>Who is buying?</h2>'+
 (wallet?.facts?.length?wallet.facts.slice(0,3).map(x=>'<div class="line"><span>'+esc(x.label)+'</span><strong>'+esc(x.value??'Unknown')+'</strong></div>').join(''):notice('Participation evidence unavailable.'))+
 notice('Provider counts describe addresses/activity, not independent people. '+(wallet?.status==='STALE'?'This wallet snapshot is stale.':''))+
 (wallet?.change?'<p class="change">Since your previous snapshot: '+esc(wallet.change.holders!==undefined?(wallet.change.holders>=0?'+':'')+wallet.change.holders+' reported holders.':'')+' '+esc(wallet.change.balanceBaseUnitDelta!==undefined?'Listed-address balance changed by '+wallet.change.balanceBaseUnitDelta+' base units; this is not a sale.':'')+'</p>':'')+
 '<details><summary>Wallet findings &amp; missing proof</summary>'+ (wallet?.change?'<p class="muted">Snapshot interval: '+esc(time(wallet.change.from))+' → '+esc(time(wallet.change.to))+(wallet.change.fromSlot?' · slots '+esc(wallet.change.fromSlot)+' → '+esc(wallet.change.toSlot):'')+'</p>':'')+ (wallet?.facts||[]).map(x=>'<article class="finding"><div class="line"><span>'+esc(x.label)+'</span><strong>'+esc(x.value??'Unknown')+(x.value!==null&&(x.label.includes('change')||x.label.includes('supply'))?'%':'')+'</strong></div><p class="muted">'+esc(x.status)+' · '+esc(x.scope)+'</p></article>').join('')+
 (wallet?.unknowns||[]).map(x=>'<p class="unknown"><strong>'+esc(x.label)+': UNKNOWN</strong><br>'+esc(x.scope)+'</p>').join('')+
 '<p>Source time: '+esc(time(wallet?.updatedAt))+'<br>Retrieved: '+esc(time(wallet?.fetched))+'</p>'+
 (!synthetic&&wallet?.dev?link('https://explorer.solana.com/address/'+wallet.dev,'Jupiter-listed address'):'')+references(wallet?.refs)+'</details></section>'+
 '<section class="question"><h2>Who is benefiting?</h2>'+
 (fees?.recipients?.length?fees.recipients.map(x=>'<div class="line"><span>'+esc(short(x.address))+'</span><strong>'+esc(x.bps/100)+'% allocated</strong></div>').join(''):notice(fees?.unknown||'Fee routing unavailable.'))+
 (fees?.admin?notice(fees.admin,fees.admin.includes('editable')?'warning':'unknown'):'')+
 '<dl class="metrics">'+fact('Accrued · SOL',fees?.accrued?.SOL??'Unknown')+fact('Accrued · WSOL',fees?.accrued?.WSOL??'Unknown')+'</dl>'+
 notice(fees?.state==='STALE'?'Fee snapshot is stale; current routing and balances are unknown.':'Accrued fees are not verified distributions.')+
 '<details><summary>Allocation, distributions &amp; receipts</summary>'+
 (fees?.recipients||[]).map(x=>'<code>'+esc(x.address)+'</code>').join('')+
 (fees?.history?'<p>'+esc(fees.history.scope)+'</p>'+fees.history.rows.map(x=>'<p>'+esc(units(x.exactAmountBaseUnits))+' '+esc(x.asset)+' → '+esc(short(x.destinationAccount))+'</p>'+(!synthetic?link('https://explorer.solana.com/tx/'+x.transactionSignature,'Distribution transaction'):'')).join(''):'<p>Verified distribution ledger unavailable. The separate #307 reader has not been integrated or live-accepted.</p>')+
 (fees?.processor?'<h3>'+esc(fees.processor.name)+'</h3><p>Processor-reported net USD '+esc(fees.processor.netUSD??'unknown')+'</p><p>Donation relay counter SOL '+esc(fees.processor.relaySOL??'unknown')+'</p><p>'+esc(fees.processor.scope)+'</p>':'')+
 notice('Final beneficiary receipt and endorsement: UNKNOWN.')+references(fees?.refs)+'</details></section>'+
 '<section class="question"><h2>What could go wrong?</h2>'+warnings({...r,liquidity:moving.liquidity??null,change5m:moving.change5m??null},now).map((s,i)=>notice(s,i===0?'warning':'unknown')).join('')+
 notice('Mint/freeze authority, LP controls, buyer concentration and confirmed creator sales are not established by these endpoints.')+'</section>'+
 '<details><summary>Exact CA</summary><code>'+esc(mint)+'</code>'+(!synthetic?link('https://explorer.solana.com/address/'+mint,'Mint evidence'):'<p>Synthetic mint identifier only.</p>')+'</details>';
 return result;
}
export function performance(p,h='5m'){
 if(!p)return '<div class="empty"><h2>Measure before believing.</h2><p>No performance report loaded. Signals and returns are unknown.</p><p>Hosted monitoring is inactive in this prototype.</p></div>';
 if(p.empty)return '<div class="empty"><h2>Report '+esc(p.reportState.replaceAll('_',' '))+'</h2><p>'+esc(p.limitation)+'</p></div>';
 const r=p.rows.find(x=>x.h===h)||p.rows[0],bw=p.bestWorst?.[r.h];
 return '<p class="eyebrow">'+esc(p.mode==='synthetic'?'DEMO / SYNTHETIC':p.mode==='browser-local-import'?'BROWSER-LOCAL OBSERVATIONS':p.mode==='imported-hosted-v2-report'?'IMPORTED V2 REPORT · NOT LIVE':'IMPORTED LOCAL WORKER REPORT')+'</p>'+
 '<p class="unknown">Hosted monitoring inactive · incomplete cohorts remain visible</p>'+
 '<dl class="metrics">'+fact('Signals observed',p.signals)+fact('Matured · '+r.h,r.signals.matured)+fact('Observed median · '+r.h,pct(r.signals.medianPct))+fact('Missing outcomes',r.signals.missed)+'</dl>'+
 (p.availableFamilies?.length?'<label>Signal family<select id="performance-family">'+p.availableFamilies.map(x=>'<option '+(x===p.family?'selected':'')+'>'+esc(x)+'</option>').join('')+'</select></label>':'')+
 '<label>Outcome horizon<select id="horizon">'+p.rows.map(x=>'<option '+(x.h===r.h?'selected':'')+'>'+esc(x.h)+'</option>').join('')+'</select></label>'+
 '<p class="muted">'+r.signals.observed+' observed · '+r.signals.missed+' missed · '+r.signals.pending+' pending'+(r.signals.awaitingWithinGrace!==undefined?' · '+r.signals.awaitingWithinGrace+' awaiting within grace. Matured includes this grace window.':'. Matured = observed + missed, not complete coverage.')+'</p>'+
 '<section class="question"><h2>Against controls</h2><div class="line"><span>Control median</span><strong>'+esc(r.controls?pct(r.controls.medianPct):'Unavailable')+'</strong></div><div class="line"><span>Paired median spread</span><strong>'+esc(r.spread===null?'Unknown':r.spread.toFixed(2)+' pp')+'</strong></div><p class="muted">'+esc(r.paired===null?'Browser observations have no matched controls.':r.paired+' jointly observed pairs. Observational comparison, not causal evidence.')+'</p></section>'+
 '<details><summary>Best / worst observed · '+esc(r.h)+'</summary>'+(bw?'<p>Best '+esc(short(bw.best.mint))+' · '+esc(pct(bw.best.pct))+'</p><code>'+esc(bw.best.mint)+'</code><p>Worst '+esc(short(bw.worst.mint))+' · '+esc(pct(bw.worst.pct))+'</p><code>'+esc(bw.worst.mint)+'</code>':'<p>Detailed records unavailable. No extrema inferred from a median.</p>')+'</details>'+
 '<details><summary>Signal family &amp; monitoring health</summary><p>'+esc(p.family)+' only. Families are never pooled.</p>'+(p.monitoring.reportedState?'<p>Reported worker state: '+esc(p.monitoring.reportedState)+' · gate '+esc(p.monitoring.workerGate)+'. Missing runs '+esc(p.monitoring.missedRuns)+'; failed requests '+esc(p.monitoring.failedRequests)+'; uncertain requests '+esc(p.monitoring.uncertainRequests)+'.</p>':'')+'<p>Report generated '+esc(time(p.asOf))+'</p><p>Last scan: '+esc(time(p.monitoring.lastScan))+'. '+esc(p.monitoring.reason)+'</p></details>'+notice(p.limitation);
}
