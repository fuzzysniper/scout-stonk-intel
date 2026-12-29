import {answer,percent,pretty,utc,shortMint,validMint} from './model.mjs';
import {escapeHTML,SHEEP,receiptText} from './receipt.mjs';
const e=escapeHTML;
export const logo='<svg viewBox="0 0 64 64" aria-hidden="true"><path d="'+SHEEP+'"/></svg>';
function external(address,label){return validMint(address)?'<a target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer" href="https://explorer.solana.com/address/'+address+'">'+e(label)+' <span aria-hidden="true">↗</span></a>':'<span>'+e(label)+' · address unavailable</span>';}
function metric(label,value,unit,note){
 return '<div class="metric"><dt>'+e(label)+'</dt><dd>'+e(value)+(unit?' <small>'+e(unit)+'</small>':'')+'<span class="metric-note">'+e(note)+'</span></dd></div>';
}
export function renderResult(v,now){
 const a=answer(v,now),b=v.beneficiary,reference=v.mode==='reference',synthetic=['synthetic','no-sharing'].includes(v.mode);
 const stamp=synthetic?'DEMO / SYNTHETIC · fictional data':reference?'SUPPLIED HISTORICAL REFERENCE':'LOCAL SERVICE · read-only observation';
 const recs=[...v.recipients].sort((x,y)=>y.bps-x.bps);
 const allocation=recs.length?'<div class="allocation-bar" role="img" aria-label="'+e(recs.map(r=>percent(r.bps)+' '+(r.name||'unidentified wallet')).join('; '))+'">'+
  recs.map((r,i)=>'<span class="segment color-'+i%4+'" style="flex-basis:'+r.bps/100+'%"></span>').join('')+'</div>'+
  '<ul class="recipient-list">'+recs.map((r,i)=>'<li><span class="dot color-'+i%4+'" aria-hidden="true"></span><span>'+e(r.name||'Wallet '+(i+1))+
    (r.address?'<small>'+e(shortMint(r.address))+'</small>':'<small>Address not supplied</small>')+'</span><b>'+percent(r.bps)+'</b></li>').join('')+'</ul>':'<p class="muted">No supported sharing evidence is available. This does not prove zero fees.</p>';
 const unclaimed=v.unclaimed!==null?pretty(v.unclaimed):v.wrapped!==null?pretty(v.wrapped):'Unknown';
 const unit=v.unclaimed!==null?'SOL equiv.':v.wrapped!==null?'WSOL only':'';
 const receipts=Object.entries(v.ids).map(([k,address])=>'<li>'+external(address,k)+'<code>'+e(address)+'</code></li>').join('')+
  v.recipients.filter(r=>r.address).map(r=>'<li>'+external(r.address,'Recipient')+'<code>'+e(r.address)+'</code></li>').join('');
 const statusClass=a.age.kind==='current'?'neutral':a.age.kind==='reference'?'amber':'amber';
 return '<div class="result-top"><p class="source-label">'+e(stamp)+'</p><button class="plain" data-action="new">New search <span aria-hidden="true">↗</span></button></div>'+
 '<div class="token-heading"><div><h1 id="result-title" tabindex="-1">'+e(v.name)+'</h1><p class="identity-note">'+e(v.identityNote)+'</p></div>'+
 '<button class="mint-button" data-action="copy-mint" aria-label="Copy exact contract address">'+e(shortMint(v.mint))+' <span aria-hidden="true">⧉</span></button></div>'+
 '<div class="snapshot '+statusClass+'"><span class="status-dot" aria-hidden="true"></span>'+e(a.age.label)+'</div>'+
 '<section class="answer" aria-label="Fee allocation"><div class="answer-number">'+e(v.mode==='no-sharing'?'Unknown':a.headline)+'</div>'+
 '<p class="answer-label">'+e(reference?'Reported historical allocation to':v.mode==='no-sharing'?'Sharing evidence unavailable':a.allocation)+'</p>'+
 '<h2>'+e(v.mode==='no-sharing'?'Fee route not established':a.destination)+'</h2>'+
 '<p class="authority '+(v.adminRevoked===false?'red-text':'')+'">'+e(a.authority)+'</p></section>'+
 '<aside class="finding '+a.alert.tone+'" aria-label="Material limitation"><strong>'+e(a.alert.title)+'</strong><p>'+e(a.alert.text)+'</p></aside>'+
 (v.recipients.length>1?'<section class="split" aria-label="Recipient allocation">'+allocation+'</section>':'')+
 '<dl class="money">'+metric('Unclaimed',unclaimed,unit,v.unclaimed===null?'Total unknown · other vault evidence missing':'Both vaults · rent excluded')+
 metric(reference?'Distributed · reported':'Distributed · relay counter',b?.total!==null&&b?.total!==undefined?pretty(b.total):'Unknown',b?.total!==null&&b?.total!==undefined?'SOL':'','Complete lifetime coverage unverified')+
 metric('Net settled',b?.net!==null&&b?.net!==undefined?'$'+pretty(b.net,6,2):'Unknown','',reference?'Supplied processor figure · not bank receipt':'Donate.gg processor · not bank receipt')+
 metric('Last distribution',b?.last?utc(b.last):'Unknown','','Relay clock · independent of account observation')+'</dl>'+
 '<div class="receipt-distinction"><span>On-chain allocation</span><span aria-hidden="true">≠</span><span>Processor settlement</span><span aria-hidden="true">≠</span><strong>Bank receipt unknown</strong></div>'+
 '<div class="result-actions"><button class="primary" data-action="receipt">Evidence receipt</button><button class="secondary" data-action="refresh">'+(reference||synthetic?'Replay example':'Recheck')+'</button></div>'+
 '<details id="verification"><summary>Where this answer comes from <span>Evidence</span></summary>'+
 '<p>'+e(v.source)+'</p><dl class="facts"><dt>Observed</dt><dd>'+e(utc(v.observedAt))+(reference?' · date precision':'')+'</dd><dt>Retrieved</dt><dd>'+e(utc(v.fetched))+'</dd><dt>Slot</dt><dd>'+e(v.slot??'Unknown')+'</dd>'+
 '<dt>Exact mint</dt><dd><code>'+e(v.mint)+'</code></dd><dt>Creator administration</dt><dd>'+e(a.authority)+'</dd></dl>'+
 '<p>'+e(v.scope)+'</p><p>Revocation alone does not establish legitimacy or eliminate program-level controls. Current routing does not establish historical routing.</p>'+
 (v.recipients.length<=1?allocation:'')+
 '<h3>Account references</h3><ul class="account-links">'+receipts+'</ul>'+
 (b?.config?'<p>Beneficiary configuration <code>'+e(b.config)+'</code></p>':'')+
 (b?.id&&!synthetic?'<a target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer" href="https://api.donate.gg/api/v2/charities/'+encodeURIComponent(b.id)+'">Donate.gg beneficiary record ↗</a>':'')+
 '<p>Bank receipt and official endorsement are not supplied by this service.</p></details>'+
 '<details><summary>What remains unknown <span>Limits</span></summary><ul>'+v.unknowns.map(x=>'<li>'+e(x)+'</li>').join('')+'</ul>'+
 '<p>Gross fees generated and processor deductions are not returned. No claim of a complete lifetime total. A missing result is not a fraud finding.</p></details>';
}
export function renderReceipt(v,now){
 return '<div class="sheet-heading"><h2 id="receipt-title">Keep the evidence.</h2><button class="plain" data-action="close-receipt">Close</button></div>'+
 '<p class="muted">Copy or save locally. Nothing is posted or sent.</p><pre id="receipt-text" tabindex="0">'+e(receiptText(v,now))+'</pre>'+
 '<div class="export-actions"><button class="primary" data-action="copy-receipt">Copy text</button><button class="secondary" data-action="png">Save image</button><button class="plain" data-action="svg">Save SVG</button></div>'+
 '<p class="muted small">The image includes the exact mint, clocks, source and material unknowns. “Save image” falls back to SVG if PNG export is unavailable.</p>';
}
