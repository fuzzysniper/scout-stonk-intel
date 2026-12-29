
export const escapeHTML=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const e=escapeHTML;
export function amount(value,asset='SOL'){
 if(!/^\d+$/.test(String(value)))return 'Unknown';
 const n=BigInt(value),whole=n/1000000000n,fraction=(n%1000000000n).toString().padStart(9,'0').replace(/0+$/,'');
 return whole+(fraction?'.'+fraction:'')+' '+asset;
}
const totals=x=>x===null||x===undefined?'Unknown':Object.entries(x).length?Object.entries(x).map(([a,n])=>amount(n,a)).join(' · '):'No verified payouts in this subset';
const short=x=>x?x.slice(0,5)+'…'+x.slice(-5):'Unknown';
const date=x=>x&&Number.isFinite(Date.parse(x))?new Date(x).toISOString().replace('T',' ').replace('.000Z',' UTC'):'Time unavailable';
export function relativeTime(time,now){
 if(!time||!Number.isFinite(Date.parse(time))||!Number.isFinite(Date.parse(now)))return 'Time unavailable';
 const seconds=(Date.parse(now)-Date.parse(time))/1000;
 if(seconds<0)return 'Clock conflict';
 if(seconds<60)return 'Less than a minute before observation';
 if(seconds<3600)return Math.floor(seconds/60)+'m before observation';
 if(seconds<86400)return Math.floor(seconds/3600)+'h before observation';
 return Math.floor(seconds/86400)+'d before observation';
}
function receipt(row,synthetic){
 if(synthetic)return '<span class="muted">SYNTHETIC signature — no explorer destination</span>';
 if(!/^[1-9A-HJ-NP-Za-km-z]{64,88}$/.test(row.transactionSignature||''))return '<span>Signature unavailable</span>';
 return '<a rel="noreferrer noopener" target="_blank" href="https://solscan.io/tx/'+e(row.transactionSignature)+'">Original transaction ↗</a>';
}
export function renderDistribution(history,{name='Token',nowUTC=null,mode=null}={}){
 const head='<header><p class="eyebrow">UNFARMD / SCOUT</p><h1>'+e(name)+'</h1><p>Follow the fees.</p></header>';
 if(!history)return '<section class="scout-distributions">'+head+'<div role="status"><h2>'+(mode==='loading'?'Reading finalized history…':'Distribution history unavailable')+'</h2><p>No retained transaction evidence. An unavailable balance is not zero.</p></div><p class="muted">Read-only. No wallet. This isolated view makes no network requests.</p></section>';
 if(history.version!=='scout-distributions/1')throw Error('Unsupported distribution contract');
 const synthetic=history.sourceType==='synthetic';
 if(!synthetic&&history.sourceType!=='public-rpc')throw Error('Unknown source type');
 const invalidTime=!nowUTC||!Number.isFinite(Date.parse(history.generatedAt))||!Number.isFinite(Date.parse(nowUTC))||Date.parse(nowUTC)<Date.parse(history.generatedAt);
 const stale=invalidTime||Date.parse(nowUTC)-Date.parse(history.generatedAt)>900000;
 const rows=history.ledger||[],recipients=history.recipientBreakdown||[],routing=history.historicalAllocationChanges||[];
 const badMode=rows.some(r=>r.verificationStatus!==(synthetic?'SYNTHETIC':'VERIFIED_RPC_FINALIZED'));
 if(badMode)throw Error('Mixed evidence modes');
 const notices=(synthetic?'<p class="synthetic" role="note">DEMO / SYNTHETIC · Fictional transactions, values and clocks</p>':'<p class="eyebrow">Finalized RPC-reported evidence · Bounded window</p>')+
  (stale?'<p class="warning" role="status">STALE / clock unavailable · Historical subtotal only. Current routing and recent payouts are unknown.</p>':'');
 const known=history.totalVerifiedDistributions!==null;
 const last=history.lastDistribution;
 const primary='<div class="lead"><p class="eyebrow">DISTRIBUTED · '+(synthetic?'SYNTHETIC EXAMPLE':'VERIFIED OBSERVED SUBTOTAL')+'</p><p class="hero">'+e(totals(history.totalVerifiedDistributions))+'</p><p class="muted">'+e(history.distributionCount??'Unknown')+' observed distributions · Partial history, never lifetime earnings.</p></div>';
 const payout='<section class="rule"><h2>Last observed payout</h2><p class="value">'+e(last?totals(history.lastDistributionAmount):'Unknown')+'</p><p class="muted">'+e(last?relativeTime(last.time,history.generatedAt):history.lastDistributionOrdering==='unknown-within-same-slot'?'Latest transactions share a slot; order is unknown.':'No supported payout retained.')+'</p></section>';
 const receiver='<section class="rule"><h2>Recipients</h2>'+(recipients.length?recipients.map(r=>'<article class="recipient"><p><strong>'+e(short(r.address))+'</strong> <span class="muted">Wallet identity unknown</span></p><p class="value">'+e(amount(r.amountBaseUnits,r.asset))+' received</p><p class="muted">Observed event allocation: '+e(r.observedAllocationsBps.length?r.observedAllocationsBps.map(b=>(b/100)+'%').join(', '):'unknown')+' · Not a current allocation claim</p><details><summary>Exact wallet</summary><code>'+e(r.address)+'</code></details></article>').join(''):'<p class="muted">No recipient can be established from retained evidence.</p>')+'</section>';
 const activity='<details class="rule"><summary>Recent distributions · '+e(history.distributionCount??'unknown')+'</summary>'+rows.filter(r=>r.economicKind==='recipient-payout').sort((a,b)=>b.finalizedSlot-a.finalizedSlot).map(r=>'<article class="activity"><strong>'+e(amount(r.exactAmountBaseUnits,r.asset))+'</strong><p>To '+e(short(r.destinationAccount))+'</p><p class="muted">'+e(date(r.blockTimeUTC))+' · Slot '+e(r.finalizedSlot)+'</p>'+receipt(r,synthetic)+'<details><summary>Verification receipt</summary><code>'+e(r.transactionSignature)+'</code><pre>'+e(JSON.stringify({source:r.sourceAccount,destination:r.destinationAccount,instruction:r.instructionType,evidence:r.evidenceReferences},null,2))+'</pre></details></article>').join('')+(!known?'<p>Evidence unavailable.</p>':!rows.length?'<p>No verified payouts in this observed subset.</p>':'')+'</details>';
 const route='<details class="rule"><summary>Routing history · '+routing.length+' observed changes</summary>'+(routing.length?routing.map(r=>'<article><h3>'+e(r.instructionType.replaceAll('_',' '))+'</h3><p>'+e(date(r.blockTimeUTC))+'</p>'+receipt(r,synthetic)+'<pre>'+e(JSON.stringify(r.fields,null,2))+'</pre></article>').join(''):'<p>No routing change established. This does not prove routing has never changed.</p>')+'</details>';
 const coverage='<details class="rule"><summary>Coverage &amp; limitations</summary><p>'+e(history.historyCoverage.description)+'</p><p>Observed: '+e(date(history.generatedAt))+'</p><p>24h observed subset: '+e(totals(history.distributions24h.amounts))+'</p><p>7d observed subset: '+e(totals(history.distributions7d.amounts))+'</p><p>Creator-wide collections, vault sweeps and relay movements are separate stages, excluded from the mint payout subtotal.</p><ul>'+(history.missingEvidence||[]).map(x=>'<li>'+e(x.reason)+'</li>').join('')+'</ul><p>Incomplete history cannot establish a distribution schedule or explain an interruption.</p></details>';
 return '<section class="scout-distributions">'+notices+head+primary+'<aside class="unknown"><strong>Beneficiary receipt: UNKNOWN</strong><p>A wallet payout or processor settlement is not a charity bank receipt. Recipient identity and endorsement require independent proof.</p></aside>'+payout+receiver+activity+route+coverage+'<details class="rule"><summary>Exact mint &amp; observation</summary><code>'+e(history.mint)+'</code><button type="button" data-copy-mint>Copy mint</button><p>'+e(date(history.generatedAt))+'</p><span data-copy-status role="status"></span></details></section>';
}
export function mountDistribution(root,history,options={}){
 root.innerHTML=renderDistribution(history,options);
 root.querySelector('[data-copy-mint]')?.addEventListener('click',async()=>{
  const status=root.querySelector('[data-copy-status]');
  try{if(!navigator.clipboard)throw Error('Unavailable');await navigator.clipboard.writeText(history.mint);status.textContent='Mint copied.';}
  catch{status.textContent='Copy unavailable. Select the exact mint above.';}
 });
 return ()=>root.replaceChildren();
}
