import {decimal,isMint} from './contract.mjs';
export const esc = s => String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const badge=s=>'<span class="badge '+s.toLowerCase()+'">'+esc(s)+'</span>';
export function renderReport(r) {
 if(r.mode==='supplied-reference' && !r.receipts.length) {
   return '<section aria-labelledby="result-title" class="empty"><h2 id="result-title" tabindex="-1">No fee evidence loaded.</h2>'+
    '<p>Only the address format was checked. The mint, recipients and balances are unverified.</p>'+
    '<label for="exact-mint">Entered address</label><input id="exact-mint" readonly value="'+esc(r.mint)+'"><button data-copy>Copy mint</button></section>';
 }
 const stale=r.claims.some(c=>c.status==='STALE');
 const historical=r.mode==='supplied-reference';
 const metrics=r.metrics.map(m=>'<div class="metric"><dt>'+esc(m.label)+'</dt><dd>'+esc(decimal(m.value,m.unit==='count'?0:m.unit==='USD'?2:9))+
   (m.value!==null?' <small>'+esc(m.unit)+'</small>':'')+'<p>'+badge(m.status)+' '+esc(m.note)+'</p></dd></div>');
 const receiptCards=r.receipts.map(x=>'<article class="receipt" id="receipt-'+esc(x.id)+'"><h3>'+esc(x.id)+'</h3><p>'+esc(x.reference)+'</p>'+
   '<dl><dt>Observed</dt><dd>'+esc(x.observedAt??'Unknown')+' · '+esc(x.precision)+' precision</dd><dt>Slot</dt><dd>'+esc(x.slot??'Unknown')+
   '</dd><dt>Expiry</dt><dd>'+esc(x.expiresAt??'Not supplied')+'</dd><dt>Scope</dt><dd>'+esc(x.scope)+'</dd></dl>'+
   (x.account&&isMint(x.account)?'<a href="https://explorer.solana.com/address/'+esc(x.account)+'" target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer">Open supplied account in explorer ↗</a><p class="address">'+esc(x.account)+'</p>':'')+
   '<pre>'+esc(JSON.stringify(x.observations,null,2))+'</pre></article>').join('');
 const claims=r.claims.map(c=>'<li class="claim '+c.status.toLowerCase()+'">'+badge(c.status)+'<h3>'+esc(c.text)+'</h3><p>'+esc(c.limit)+'</p>'+
   (c.receiptIds.length?'<button class="text-button" data-evidence="'+esc(c.receiptIds.join(','))+'">Evidence for '+esc(c.id)+'</button>':'<p>No supporting receipt supplied.</p>')+'</li>').join('');
 return '<section aria-labelledby="result-title"><div class="result-heading"><h2 id="result-title" tabindex="-1">'+esc(r.name)+'</h2><p>'+esc(r.qualification)+'</p></div>'+
  '<div class="hero"><p class="eyebrow">'+(historical?'SUPPLIED REFERENCE · '+esc(r.receipts[0].observedAt??'Date unknown'):'SYNTHETIC OUTCOME')+'</p><h3>'+esc(stale?'Evidence is stale. Current routing unknown.':r.headline)+'</h3>'+
  '<p>'+esc(stale?'Previous conclusions are retained only as historical evidence.':r.subhead)+'</p></div>'+
  '<div class="catch"><strong>'+(stale?'STALE':'THE CATCH')+'</strong><p>'+esc(r.catch)+'</p></div>'+
  '<div class="unknown"><strong>UNKNOWN</strong><p>'+esc(r.missing)+'</p></div>'+
  '<details class="disclosure" id="identity"><summary>Exact mint & observation time</summary><label for="exact-mint">Exact mint</label>'+
  '<input id="exact-mint" readonly value="'+esc(r.mint)+'" spellcheck="false"><button data-copy>Copy mint</button>'+
  '<p>Observation: '+esc(r.receipts[0]?.observedAt??'Unknown')+'. '+(historical?'Date precision only for supplied reference. No live clock.':'Fictional clock, fixed for reproducibility.')+'</p>'+
  '<p>Evaluation clock: '+esc(r.asOf)+'</p></details>'+
  '<dl class="metrics">'+metrics.slice(0,3).join('')+'</dl>'+
  '<details class="disclosure"><summary>Full money trail</summary><dl class="metrics">'+metrics.slice(3).join('')+'</dl>'+
  '<p>Last distribution: '+esc(r.lastDistribution??'Unknown — timestamp and signature not supplied')+'</p>'+
  '<p>Separate units and periods. These totals must not be added together. Rent, internal sweeps and bank receipt are separate.</p></details>'+
  '<details class="disclosure" id="claims"><summary>Verify each claim · '+r.claims.length+'</summary><p>VERIFIED means supported within the labeled fixture scope, never independently live-verified here. Supplied reference claims remain UNKNOWN.</p><ul class="claims">'+claims+'</ul></details>'+
  '<details class="disclosure" id="receipts"><summary>Original verification receipts · '+r.receipts.length+'</summary>'+
  '<p>Explorer links open externally only when tapped. They are references, not proof fetched by this prototype.</p>'+ (receiptCards||'<p>No evidence loaded. No network request was made.</p>')+'</details></section>';
}
