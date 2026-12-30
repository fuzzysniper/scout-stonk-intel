import {esc,usd,pct,time,ago,detail} from './view.mjs';
import {fresh,isMint,reason,warnings} from './model.mjs';
import {finding} from './wave.mjs';
import {waveReceipts,waveBrief} from './wave-view.mjs';
import {unknownSupply} from './supply.mjs';
const notice=(t,c='unknown')=>'<p class="'+c+'">'+esc(t)+'</p>';
const link=(url,label)=>'<a target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer" href="'+esc(url)+'">'+esc(label)+' ↗</a>';
const sourceLink=r=>r.synthetic?'Synthetic receipt — no real transaction.':r.signature?link('https://explorer.solana.com/tx/'+r.signature,'Original transaction'):r.address?link('https://explorer.solana.com/address/'+r.address,'Original account'):'Original receipt unavailable.';
const age=r=>r.ageMs==null?'Age unknown':r.ageMs<3600000?Math.floor(r.ageMs/60000)+'m old':r.ageMs<86400000?Math.floor(r.ageMs/3600000)+'h old':Math.floor(r.ageMs/86400000)+'d old';
export const FILTERS=['Second Wave','Accumulating','Distribution','All'];
export function filterRadar(rows,views,filter='All'){
 if(!FILTERS.includes(filter))return [];
 return rows.filter(r=>filter==='All'||(filter==='Second Wave'?['RESET','REAWAKENING','EXPANDING','ABSORBING SUPPLY','DISTRIBUTION SLOWING','POSSIBLE EXHAUSTION','EXPANSION']:filter==='Accumulating'?['ACCUMULATING','INDEPENDENT ACCUMULATION']:['DISTRIBUTING','ACTIVE DISTRIBUTION','FAILED RECOVERY']).includes(views[r.mint]?.state));
}
export function compactCard(r,w,now,watched,synthetic){
 const current=fresh(w?.asOf,now),state=current?w.state:'INSUFFICIENT EVIDENCE';
 const sell=current?finding(w,'sellPressureChange'):null;
 const risk=w?.risks?.[0]||warnings(r,now).find(x=>/^(Thin|Price|Already)/.test(x));
 const logo=!synthetic&&/^https:\/\/cdn\.dexscreener\.com\/cms\/images\/[\w-]{1,128}(?:\?width=128&height=128&quality=90&format=auto)?$/.test(r.logo||'')?'<img src="'+esc(r.logo)+'" alt="" loading="lazy" referrerpolicy="no-referrer">':esc(r.symbol?.slice(0,1)||'?');
 return '<article class="candidate compact-card" data-mint="'+esc(r.mint)+'"><div class="card-top"><div class="token-id"><span class="avatar" aria-hidden="true">'+logo+'</span><div><strong>'+esc(r.symbol)+'</strong><small>'+esc(age(r))+' · '+esc(r.name)+'</small></div></div><button class="ghost watch" data-watch="'+esc(r.mint)+'" aria-label="'+(watched?'Tracking ':'Track ')+esc(r.symbol)+'" aria-pressed="'+watched+'">'+(watched?'Tracking':'Track')+'</button></div>'+
 '<div class="market-line"><span><strong>'+esc(usd(r.marketCap))+'</strong> MC</span><span><strong>'+esc(usd(r.liquidity))+'</strong> liquidity</span></div>'+
 '<div class="signal-line '+(state==='DISTRIBUTING'?'adverse':state==='INSUFFICIENT EVIDENCE'?'uncertain':'')+'">'+esc(state==='INSUFFICIENT EVIDENCE'?'DIRECTION UNKNOWN':state)+'</div>'+
 '<p class="reason">'+esc(current?w.summary:reason(r))+'</p>'+
 (risk?notice(risk,'warning'):notice(w?.unknowns?.[0]||'Independent accumulation is unestablished.'))+
 '<div class="card-foot"><div><small>'+esc(sell?'Sell volume '+pct(sell.value):'5m volume '+usd(r.volume5m))+'</small><small>'+esc(fresh(r.observedAt,now)?'Observed '+ago(r.observedAt,now):'Stale · '+time(r.observedAt))+'</small></div><button data-inspect="'+esc(r.mint)+'">Inspect <span aria-hidden="true">↗</span></button></div>'+
 '<details><summary>Evidence &amp; exact CA</summary><code>'+esc(r.mint)+'</code><button class="ghost" data-copy="'+esc(r.mint)+'">Copy CA</button><p>'+esc(time(r.observedAt))+'</p>'+
 notice(w?.unknowns?.[0]||'Unknown wallet independence and executable exit.')+
 '<p>'+esc(reason(r))+' '+esc(r.family)+'</p>'+(!synthetic&&isMint(r.pair)?link('https://dexscreener.com/solana/'+r.pair,'Selected market pair'):'<p>SYNTHETIC — no genuine market receipt.</p>')+waveReceipts(w,synthetic)+'</details></article>';
}
function claimRows(s,ids){
 const claims=s.claims.filter(x=>ids.includes(x.id));
 if(!claims.length)return notice('Unknown — the required evidence is unavailable.');
 return claims.map(x=>'<div class="claim"><div class="line"><span>'+esc(x.label)+'</span><strong>'+esc(x.status==='STALE'?'Unknown now':x.value??'Unknown')+'</strong></div><small>'+esc(x.status)+(x.status==='STALE'?' · last reported '+esc(x.value):'')+'</small><p class="muted">'+esc(x.scope)+'</p>'+
 (x.evidenceIds.length?'<details><summary>Supporting evidence</summary>'+x.evidenceIds.map(id=>{const r=s.evidence.find(r=>r.id===id);return '<p>'+esc(r.source)+' · '+esc(time(r.observedAt))+'</p><p>'+esc(r.scope)+'</p>'+sourceLink(r);}).join('')+'</details>':notice('Original transaction / account reference unavailable.'))+'</div>').join('');
}
export function supplySection(s,{synthetic=false}={}){
 s??=unknownSupply('');
 return '<section class="supply" aria-label="Supply intelligence"><p class="eyebrow">SUPPLY INTELLIGENCE</p>'+
 '<h2 class="supply-state '+(s.state==='ACTIVE DISTRIBUTION'?'adverse':'uncertain')+'">'+esc(s.state)+'</h2>'+
 '<p class="take">'+esc(s.summary)+'</p>'+
 (s.historical?notice('Illustrative historical claim. Source time and transaction receipts were not supplied.'):notice(s.status+' · '+time(s.asOf)))+
 '<div class="inventory"><h3>Supply remaining</h3><div class="inventory-unknown" role="img" aria-label="Supply partition unavailable; original, remaining, distributed and unknown movements are not quantified."></div><dl class="inventory-legend">'+['Original inventory','Remaining','Verified distribution','Unknown movements'].map(x=>'<div><dt>'+x+'</dt><dd>Unknown</dd></div>').join('')+'</dl></div>'+
 '<details><summary>Who controls the supply?</summary>'+claimRows(s,['launchAcquisition','lpInventory','fundingLinked'])+notice('Categories may overlap. Funding relationships are not proof of common ownership.')+'</details>'+
 '<details><summary>Are they still selling?</summary>'+claimRows(s,['selling','distributionTrend'])+notice(s.historical?'Current selling is unknown. The headline is a supplied historical illustration.':'An ordinary transfer is not a sale. Check the original trade receipts.')+'</details>'+
 '<details><summary>Who is accumulating?</summary>'+claimRows(s,['retention','accumulation'])+notice('Address counts do not establish independent people.')+'</details>'+
 '<details><summary>What would change the setup?</summary>'+claimRows(s,['invalidation'])+'<p class="muted">Evidence needed: reconciled inventory, comparable buy/sell windows and independent retention. No predictive conclusion is supplied.</p></details>'+
 '<details><summary>Inspect evidence</summary><p>'+esc(s.historical?'Source: user-supplied historical illustration, not independently reproduced.':synthetic?'DEMO / SYNTHETIC — not live evidence.':'Display contract: '+(s.asOf?'receipt-linked, not independently authenticated in this browser.':'not connected.'))+'</p><p>Observed: '+esc(time(s.asOf))+'</p>'+s.evidence.map(r=>'<article class="receipt"><strong>'+esc(r.source)+'</strong><p>'+esc(time(r.observedAt))+' · slot '+esc(r.slot??'unknown')+'</p><p>'+esc(r.scope)+'</p>'+sourceLink(r)+'</article>').join('')+s.limitations.map(x=>notice(x)).join('')+'</details></section>';
}
export function forensicInspect(r,options,w,s){
 const original=detail(r,options);
 const names=['Why is this moving?','Who is buying?','Who is benefiting?','What could go wrong?'];
 const labels=['Market & detection','Wallet participation','Creator fees & beneficiaries','Other risks & missing proof'];
 // The existing evidence body is retained byte-for-byte; only its section shells become disclosures.
 let rest=original.slice(original.indexOf('<section class="question">'));
 for(let i=0;i<names.length;i++)rest=rest.replace('<section class="question"><h2>'+names[i]+'</h2>','<details class="inspect-section"><summary>'+labels[i]+'</summary>').replace('</section>','</details>');
 const m=options.market||r,synthetic=options.synthetic;
 return '<div class="detail-top"><button data-back class="ghost">← Back</button><button data-copy="'+esc(r.mint)+'" class="ghost">Copy CA</button></div>'+
 '<div class="inspect-identity"><div><h1 tabindex="-1">'+esc(m.symbol||r.symbol)+'</h1><p class="muted">'+esc(m.name||r.name)+'</p></div><button class="ghost" data-watch="'+esc(r.mint)+'" aria-pressed="'+options.watched+'">'+(options.watched?'Tracking':'Track')+'</button></div>'+
 '<p class="market-line"><span><strong>'+esc(usd(m.marketCap))+'</strong> MC</span><span><strong>'+esc(usd(m.liquidity))+'</strong> liquidity</span></p>'+
 '<p class="market-clock muted">'+esc(fresh(options.market?.fetched??r.observedAt,options.now)?'Market observed '+time(options.market?.fetched??r.observedAt):(options.market?.fetched??r.observedAt)?'Stale · last market observation '+time(options.market?.fetched??r.observedAt):'Market observation time unknown')+'</p>'+
 (options.loading?'<p class="status" role="status">Reading available evidence…</p>':'')+
 supplySection(s,{synthetic})+
 '<div class="detail-actions"><button data-refresh-detail '+(options.loading?'disabled':'')+'>Refresh evidence</button><button class="ghost" data-share="'+esc(r.mint)+'">Copy lookup link</button></div>'+
 (Object.keys(options.errors||{}).length?'<details><summary>Some sources unavailable</summary>'+Object.entries(options.errors).map(([k,v])=>notice(k+': '+v)).join('')+'</details>':'')+
 '<details><summary>Second-wave observations</summary>'+waveBrief(w,options.now,synthetic)+'</details>'+rest;
}
export function historicalInspect(s){
 return '<div class="detail-top"><button data-exit-historical class="ghost">← Exit illustration</button><button data-copy="'+esc(s.mint)+'" class="ghost">Copy CA</button></div><div class="inspect-identity"><h1 tabindex="-1">WOFL</h1><span class="muted">Historical illustration</span></div><p class="market-line"><span><strong>'+usd(s.marketCap)+'</strong> MC</span><span><strong>'+usd(s.liquidity)+'</strong> liquidity</span></p>'+
 supplySection(s)+'<details><summary>Creator fees &amp; beneficiaries</summary><p>Unavailable. No fee evidence was supplied with this illustration.</p></details><details><summary>Exact CA</summary><code>'+esc(s.mint)+'</code>'+link('https://explorer.solana.com/address/'+s.mint,'Mint account (does not substantiate the illustration)')+'</details>';
}
