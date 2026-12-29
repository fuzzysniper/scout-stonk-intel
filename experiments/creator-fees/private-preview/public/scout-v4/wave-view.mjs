import {esc,usd,pct,time,short,ago,filterPanel,detail,performance} from './view.mjs';
import {fresh,isMint,reason,warnings} from './model.mjs';
import {finding,unknownWave} from './wave.mjs';
import {watchChange} from './watch.mjs';
const fact=(label,value)=>'<div class="fact"><dt>'+esc(label)+'</dt><dd>'+esc(value)+'</dd></div>';
const notice=(s,c='unknown')=>'<p class="'+c+'">'+esc(s)+'</p>';
const val=(w,id)=>{const x=finding(w,id);return !x?'Unknown':typeof x.value==='number'?(id==='drawdown'||id==='sellPressureChange'?pct(x.value):String(x.value)):x.value;};
const names={drawdown:'Drawdown from observed high',repeatAccumulators:'Repeat accumulators',sellPressureChange:'Sell volume change',creatorSales:'Creator sales',earlyWhaleExits:'Early whale exits',retainedAccumulators:'Retained accumulators',walletConvergence:'Wallet convergence',rewards:'Rewards'};
const tag=(w,now)=>'<span class="state '+(w.state==='DISTRIBUTING'?'adverse':w.state==='INSUFFICIENT EVIDENCE'||!fresh(w.asOf,now)?'uncertain':'')+'">'+esc(w.asOf&&!fresh(w.asOf,now)?'STALE · STATE UNKNOWN':w.state)+'</span>';
function identity(r,synthetic){
 return '<div class="token-id"><span class="avatar" aria-hidden="true">'+(!synthetic&&r.logo?'<img src="'+esc(r.logo)+'" alt="" loading="lazy" referrerpolicy="no-referrer">':esc(r.symbol?.slice(0,1)||'?'))+'</span><div><strong>'+esc(r.symbol||'TOKEN')+'</strong><small>'+esc(r.name||'Manual token')+'</small></div></div>';
}
export function waveReceipts(w,synthetic){
 return '<details class="wave-receipts"><summary>Wave evidence &amp; transaction receipts</summary>'+
 '<p>Source observation: '+esc(time(w.asOf))+'</p><p>'+esc(w.coverage?.scope||'Coverage scope unavailable.')+'</p>'+
 '<p>Window: '+esc(time(w.coverage?.windowStart))+' → '+esc(time(w.coverage?.windowEnd))+'</p>'+
 '<p>Coverage: '+esc(w.coverage?.complete===true?'Reported complete within its stated window':w.coverage?.complete===false?'Partial':'Unknown')+'</p>'+
 (!w.evidence.length?'<p>No usable original receipts.</p>':w.evidence.map(r=>'<article class="receipt" id="receipt-'+esc(r.id)+'"><strong>'+esc(r.source)+'</strong><p>'+esc(r.kind)+' · '+esc(time(r.observedAt))+' · slot '+esc(r.slot??'unknown')+'</p><p>'+esc(r.scope)+'</p>'+
 (synthetic?'<p>SYNTHETIC reference; no genuine transaction link.</p>':r.signature?'<a target="_blank" rel="noopener noreferrer" href="https://explorer.solana.com/tx/'+esc(r.signature)+'">Original transaction ↗</a>':r.address?'<a target="_blank" rel="noopener noreferrer" href="https://explorer.solana.com/address/'+esc(r.address)+'">Original account ↗</a>':'')+
 (r.sha256?'<code>'+esc(r.sha256)+'</code>':'')+'</article>').join(''))+'</details>';
}
export function waveCard(r,w,now,watched,synthetic){
 w??=unknownWave(r.mint);
 const live=w.asOf&&fresh(w.asOf,now),shown=live?w:{...w,findings:[]};
 const risks=[...w.risks,...warnings(r,now).filter(s=>/^(Thin|Price|Already)/.test(s))];
 return '<article class="candidate" data-mint="'+esc(r.mint)+'"><div class="card-top">'+identity(r,synthetic)+'<button class="ghost watch" data-watch="'+esc(r.mint)+'" aria-label="'+(watched?'Watching ':'Watch ')+esc(r.symbol)+'" aria-pressed="'+watched+'">'+(watched?'Watching':'Watch')+'</button></div>'+
 '<div class="state-line">'+tag(w,now)+'<small>'+esc(w.asOf?(w.status==='REPORTED'?'Reported · ':'')+ago(w.asOf,now):'Wave not checked')+'</small></div>'+
 '<p class="reason">'+esc(live?w.summary:w.asOf?'Last wave observation is stale. Check again manually.':'Wave evidence unavailable; discovery alone does not establish a second wave.')+'</p>'+
 '<dl class="metrics wave-metrics">'+fact('MCAP',usd(r.marketCap))+fact('Liquidity',usd(r.liquidity))+fact('Token age',r.ageMs==null?'Unknown':Math.floor(r.ageMs/3600000)+'h')+
 fact('Observed drawdown',val(shown,'drawdown'))+fact('Repeat buyers',val(shown,'repeatAccumulators'))+fact('Sell volume Δ',val(shown,'sellPressureChange'))+'</dl>'+
 notice(risks[0]||'Exit depth and wallet independence are unestablished.',risks.length?'warning':'unknown')+
 notice(w.unknowns[0]||'Missing proof remains consequential.')+
 '<div class="card-foot"><button class="ghost" data-copy="'+esc(r.mint)+'" aria-label="Copy CA for '+esc(r.symbol)+'">Copy CA</button><button data-inspect="'+esc(r.mint)+'">Investigate <span aria-hidden="true">→</span></button></div>'+
 '<details><summary>Why it appeared &amp; exact CA</summary><p>'+esc(reason(r))+'</p><p>'+esc(r.family)+' · '+esc(r.mode)+' · '+esc(r.venue)+'</p>'+
 '<p>First detected here: '+esc(time(r.firstSeen))+'; market observed '+esc(time(r.observedAt))+'. '+(fresh(r.observedAt,now)?'':'STALE MARKET SNAPSHOT.')+'</p>'+
 '<dl class="metrics">'+fact('5m price',pct(r.change5m))+fact('5m volume',usd(r.volume5m))+fact('Rolling pace',r.pace===null?'Unknown':r.pace.toFixed(1)+'×')+'</dl>'+
 '<code>'+esc(r.mint)+'</code>'+(!synthetic&&isMint(r.pair)?'<a target="_blank" rel="noopener noreferrer" href="https://dexscreener.com/solana/'+esc(r.pair)+'">Original pair ↗</a>':'')+'</details>'+waveReceipts(w,synthetic)+'</article>';
}
export function waveBrief(w,now,synthetic){
 const current=w.asOf&&fresh(w.asOf,now),shown=current?w:{...w,findings:[]};
 return '<section class="question wave-brief" aria-label="Second-wave evidence"><div class="state-line">'+tag(w,now)+'</div><p class="reason">'+esc(current?w.summary:w.asOf?'Stale evidence: current direction is unknown.':w.summary)+'</p>'+
 (w.risks[0]?notice(w.risks[0],'warning'):'')+
 '<dl class="metrics">'+fact('Observed drawdown',val(shown,'drawdown'))+fact('Repeat buyers',val(shown,'repeatAccumulators'))+fact('Sell volume Δ',val(shown,'sellPressureChange'))+'</dl>'+
 '<div class="quick-answers"><p><strong>Who dumped?</strong> '+esc(finding(shown,'creatorSales')?.summary||'Creator sales unestablished.')+'</p>'+
 '<p><strong>Who remains?</strong> '+esc(finding(shown,'retainedAccumulators')?.summary||'Retained holders unknown.')+'</p>'+
 '<p><strong>Who’s accumulating?</strong> '+esc(finding(shown,'repeatAccumulators')?.summary||'Repeat accumulation unknown.')+'</p>'+
 '<p><strong>Is selling drying up?</strong> '+esc(finding(shown,'sellPressureChange')?.summary||'Comparable sell windows unavailable.')+'</p></div>'+
 notice(w.unknowns[0]||'Missing evidence remains unknown.')+
 '<details><summary>Creator, whale &amp; wallet findings</summary>'+Object.entries(names).map(([id,label])=>{
 const x=w.findings.find(x=>x.id===id);return '<article class="finding"><h3>'+esc(label)+'</h3><p>'+esc(val(shown,id))+' · '+esc(!current?'STALE / UNKNOWN':x?.status||'UNKNOWN')+'</p><p>'+esc(x?.summary||'Evidence unavailable.')+'</p><p class="muted">'+esc(x?.scope||'No supported attribution.')+'</p><p class="muted">Receipt IDs: '+esc(x?.evidenceIds.join(', ')||'none')+'</p></article>';
 }).join('')+'</details>'+
 '<details><summary>What would invalidate it?</summary>'+(w.invalidation.length?w.invalidation.map(x=>'<p>'+esc(x)+'</p>').join(''):'<p>No supported thesis yet. A discovery result is not proof of accumulation.</p>')+w.unknowns.map(x=>notice(x)).join('')+'</details>'+waveReceipts(w,synthetic)+'</section>';
}
export function investigate(r,options,w){
 const original=detail(r,options);
 const marker='<section class="question"><h2>Why is this moving?</h2>';
 return original.replace(marker,waveBrief(w,options.now,options.synthetic)+marker);
}
export function watchList(list,now,synthetic,seenMints){
 const s=list.state();
 return '<div class="page-title"><div><p class="eyebrow">YOUR MANUAL CHECKPOINTS</p><h1 tabindex="-1">Watchlist</h1></div></div>'+
 '<p class="status">'+(synthetic?'DEMO / SYNTHETIC · memory only':s.persistent?'Saved on this device only':'Session only · device storage unavailable')+' · no background monitoring</p>'+
 (s.error?notice(s.error,'warning'):'')+
 (!s.rows.length?'<div class="empty"><h2>Keep what deserves another look.</h2><p>Watch a Radar candidate or paste any CA in Investigate. No discovery threshold applies.</p><button data-nav="lookup">Paste a CA</button></div>':
 s.rows.map(r=>{
  const change=watchChange(r),stale=!r.last||!fresh(r.last.at,now),waveStale=!r.last?.waveAt||!fresh(r.last.waveAt,now);
  return '<article class="candidate watch-entry" data-mint="'+esc(r.mint)+'"><div class="card-top">'+identity(r,synthetic)+'<button class="ghost" data-remove-watch="'+esc(r.mint)+'" aria-label="Remove '+esc(r.symbol)+'">Remove</button></div>'+
  '<div class="state-line"><span class="state">'+esc(waveStale?'CURRENT STATE UNKNOWN':r.last.state)+'</span></div>'+
  '<p class="muted">'+esc(stale?'Last saved observation · stale or missing':'Last manual observation')+' '+esc(time(r.last?.at))+'</p>'+
  '<dl class="metrics">'+fact('Saved MCAP',usd(r.last?.marketCap))+fact('Since first',pct(change.cap))+fact('Liquidity change',pct(change.liquidity))+'</dl>'+
  '<p class="muted">'+esc(change.reason)+'</p>'+
  (!seenMints.has(r.mint)?notice('Not in the loaded Radar view. Last observation retained; disappearance is not a sale or failure.'):'')+
  (r.transitions[0]?'<p class="transition">Observed '+esc(r.transitions[0].from)+' → '+esc(r.transitions[0].to)+'<small>'+esc(time(r.transitions[0].at))+' · not a current-state guarantee</small></p>':'')+
  '<button data-local-inspect="'+esc(r.mint)+'">Check manually</button>'+
  '<details><summary>Saved checkpoints &amp; exact CA</summary><p>First: '+esc(time(r.first?.at))+'</p><p>Last: '+esc(time(r.last?.at))+'</p><code>'+esc(r.mint)+'</code><button class="ghost" data-copy="'+esc(r.mint)+'">Copy CA</button>'+r.transitions.slice(1).map(t=>'<p>'+esc(t.from)+' → '+esc(t.to)+' · '+esc(time(t.at))+'</p>').join('')+'</details></article>';
 }).join(''))+
 '<details><summary>Device privacy &amp; clear list</summary><p>Only saved identity, first/last market checkpoints and up to eight observed state changes. No wallet histories, credentials or hosted writes. Existing V3 lists are preserved separately.</p><button class="ghost" data-clear-watch>Clear V4 watchlist</button></details>';
}
