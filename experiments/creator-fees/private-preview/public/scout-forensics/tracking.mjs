import {isMint,count,fresh} from './model.mjs';
import {esc,time,usd,pct,short} from './view.mjs';
import {watchChange} from './watch.mjs';
const metric=(label,value)=>'<div><dt>'+esc(label)+'</dt><dd>'+esc(value)+'</dd></div>';
export function recordCheck(log,mint,market,now){
 if(!isMint(mint)||market?.mint!==mint||!count(market.fetched)||!fresh(market.fetched,now)||
 ![market.marketCap,market.liquidity].some(x=>typeof x==='number'&&Number.isFinite(x)&&x>=0))return log;
 if(log.some(x=>x.mint===mint&&x.at===market.fetched))return log;
 return [...log,{mint,at:market.fetched}].slice(-100);
}
export function trackingHealth(rows,log){
 return {tracked:rows.length,completed:log.length,last:log.length?Math.max(...log.map(x=>x.at)):null,next:null,missed:null};
}
export function importedHealth(raw,p){
 if(!p||p.mode==='synthetic')return null;
 if(raw?.schema!=='scout-radar-observation/2'||!p.monitoring?.reportedState)return {kind:'report',asOf:p.asOf,last:null,next:null,tokens:null,completed:null,missed:null};
 const h=raw.health;
 const next=h.nextScheduledScan;
 // The preserved performance adapter already validates health counters; future schedule needs its own guard.
 if(next!==null&&next!==undefined&&(!count(next)||next<=h.asOf))throw Error('Invalid imported next-scan clock.');
 return {kind:'worker',asOf:h.asOf,last:h.lastSuccessfulScan,next:next??null,tokens:h.tokensObserved,completed:h.observedOutcomes,missed:h.missedRuns};
}
function importedRows(raw,p){
 if(!p||p.mode!=='browser-local-import'||!Array.isArray(raw?.log))return '<p class="muted">Individual checkpoints are not supplied by this compact report. No token outcomes are invented.</p>';
 return raw.log.map(r=>'<details class="tracked-entry"><summary>'+esc(short(r.mint))+' · '+esc(time(r.observedAt))+'</summary><code>'+esc(r.mint)+'</code>'+['5m','15m','1h','6h','24h'].map(h=>{
  const v=r.checkpoints?.[h];
  return '<div class="line"><span>'+h+'</span><strong>'+esc(v===null?'Missed':v===undefined?'Not recorded':pct(v.returnPct))+'</strong></div>'+(v?'<small>'+esc(time(v.observedAt))+' · quoted price, before costs</small>':'<small>Missing evidence is retained; no fill-forward.</small>');
 }).join('')+'</details>').join('');
}
export function trackingView(store,log,now,synthetic,seenMints,report,rawReport){
 const s=store.state(),h=trackingHealth(s.rows,log);
 let imported=null,importError='';
 try{imported=importedHealth(rawReport,report);}catch(e){importError=e.message;}
 return '<div class="page-title"><h1 tabindex="-1">Tracking</h1><button class="ghost" data-nav="performance">Performance</button></div>'+
 '<p class="collection-status"><span aria-hidden="true">●</span> Manual only · no background collection</p>'+
 '<p class="muted">Background collection: inactive in this prototype. Source: manual browser market receipts. Imported worker snapshots do not establish current collection.</p><dl class="tracking-health">'+metric('Last successful observation',time(h.last))+metric('Next checkpoint','Not scheduled')+metric('Candidates tracked',h.tracked)+metric('Completed observations',h.completed+' in this tab')+metric('Missed checks','Unknown · no schedule')+'</dl>'+
 '<p class="muted">'+(synthetic?'DEMO / SYNTHETIC · memory only':s.persistent?'Tracked tokens saved on this device':'Tracked tokens in this session only')+'. Completed = up to 100 distinct successful market observations in this tab; not all historical checkpoints.</p>'+
 (s.error?'<p class="warning">'+esc(s.error)+'</p>':'')+
 (s.rows.length?s.rows.map(r=>{
  const delta=watchChange(r),stale=!fresh(r.last?.at,now),unseen=!seenMints.has(r.mint);
  return '<details class="tracked-entry" data-mint="'+esc(r.mint)+'"><summary><span><strong>'+esc(r.symbol)+'</strong><small>'+esc(stale?'Stale / missing observation':!fresh(r.last?.waveAt,now)?'Direction unknown':r.last.state)+' · '+esc(unseen?'Outside loaded Radar':'In loaded Radar')+'</small></span><span>'+esc(pct(delta.cap))+'<small>MC since first</small></span></summary>'+
   '<p class="muted">'+esc(delta.reason)+'</p><div class="line"><span>Last saved MC</span><strong>'+esc(usd(r.last?.marketCap))+'</strong></div><div class="line"><span>Liquidity change</span><strong>'+esc(pct(delta.liquidity))+'</strong></div>'+
   (unseen?'<p class="unknown">Not in the loaded Radar view. Last evidence retained; disappearance is not a sale or failure.</p>':'')+
   '<p class="muted">First '+esc(time(r.first?.at))+'<br>Last '+esc(time(r.last?.at))+'</p>'+
   r.transitions.map(t=>'<p class="transition">'+esc(t.from)+' → '+esc(t.to)+'<small>'+esc(time(t.at))+' · historical transition</small></p>').join('')+
   '<button data-local-inspect="'+esc(r.mint)+'">Check manually</button><button class="ghost" data-remove-watch="'+esc(r.mint)+'" aria-label="Remove '+esc(r.symbol)+'">Remove</button>'+
   '<code>'+esc(r.mint)+'</code><button class="ghost" data-copy="'+esc(r.mint)+'">Copy CA</button></details>';
 }).join(''):'<div class="empty"><h2>Your next look starts here.</h2><p>Track a Radar candidate or inspect any CA. Check again when you choose.</p><button data-nav="lookup">Inspect a token</button></div>')+
 '<details><summary>Imported observation log</summary>'+
 (importError?'<p class="warning">'+esc(importError)+'</p>':'')+
 (imported?'<p class="eyebrow">IMPORTED SNAPSHOT · NOT A LIVE CONNECTION</p><p>Report generated '+esc(time(imported.asOf))+'</p><dl class="tracking-health">'+metric('Reported last scan',time(imported.last))+metric('Reported next scan',time(imported.next))+metric('Unique mints observed',imported.tokens??'Unknown')+metric('Completed checkpoint outcomes',imported.completed??'Unknown')+metric('Missed worker ticks',imported.missed??'Unknown')+'</dl>'+importedRows(rawReport,report):'<p>No imported report. Collection health remains unknown.</p>')+
 '<button class="ghost" data-nav="performance">Import report / performance</button></details>'+
 '<details><summary>Device privacy &amp; clear list</summary><p>Original V4 saved identities, first/last checkpoints and transitions are preserved. No hosted writes. Manual-session counters are not persisted. Imported reports stay in this tab.</p><button class="ghost" data-clear-watch>Clear V4 watchlist</button></details>';
}
