import {esc,usd,time,short} from '../scout-forensics/view.mjs';
import {GENESIS_HORIZONS,genesisSummary,genesisWorkerActive,phaseLabel} from './genesis-model.mjs';
const metric=(label,v)=>'<div><dt>'+esc(label)+'</dt><dd>'+esc(v)+'</dd></div>';
const synthetic=r=>r.initial?.synthetic===true||r.checkpoints.some(c=>c.evidence?.synthetic===true);
const pct=n=>Number.isFinite(n)?(n*100).toFixed(1)+'%':'Unknown';
function evidenceReceipts(r){
 const all=[r.initial,...r.checkpoints.map(c=>c.evidence)].filter(Boolean),seen=new Set();
 return all.filter(e=>{const k=e.receivedAt+':'+e.sources.map(s=>s.responseHash).join();if(seen.has(k))return false;seen.add(k);return true;}).map(e=>'<div class="receipt"><strong>'+esc(phaseLabel(e.stage))+'</strong><p>Observed '+esc(time(e.receivedAt))+' · source '+esc(time(e.sourceAt))+'</p>'+e.sources.map(s=>'<p>'+esc(s.id)+' · '+esc(s.rights)+'</p><code>'+esc(s.responseHash)+'</code>').join('')+'</div>').join('')||'<p>No source receipt yet.</p>';
}
function checkpoints(r,now,episode=0){
 return '<div class="horizons" data-checkpoints="'+episode+'">'+Object.keys(GENESIS_HORIZONS).map(h=>{
 const c=r.checkpoints.find(c=>c.kind==='e'+episode+'/'+h);
 const label=!c?'Unknown':c.state==='done'?'Observed':c.state==='missing'?'Missed':c.state==='failed'?'Failed':c.state==='uncertain'?'Uncertain':c.deadline<now?'Overdue':c.state==='leased'?'In progress':'Pending';
 return '<div><span>'+h+'</span><strong>'+label+'</strong></div>';
 }).join('')+'</div>';
}
function clockSummary(r,now){
 const s=genesisSummary(r,now);
 return '<dl class="track-values">'+metric('Last observed',time(s.lastObserved))+metric('Next due',s.nextDue?time(s.nextDue):'None pending')+metric('Missed checks',s.missed)+'</dl>'+(s.overdue?'<p>'+s.overdue+' overdue · worker has not resolved these checks.</p>':'');
}
function details(r,now){
 return '<details data-key="genesis-details-'+r.id+'"><summary>Details &amp; nine checkpoints</summary>'+clockSummary(r,now)+checkpoints(r,now)+
 r.episodes.filter(e=>e.episode===1).map(e=>'<section class="graduation"><h4>Graduation · separate episode</h4><p>Observed '+esc(time(e.observedAt))+' · '+esc(phaseLabel(e.stage))+'</p><p>Original entry stays unchanged. This is not another independent token.</p>'+checkpoints(r,now,1)+'</section>').join('')+
 '<details data-key="economics-'+r.id+'"><summary>Observed paper outcomes</summary><p>Exact-size server estimates, not trades. Missing exits are not zero returns.</p>'+r.checkpoints.filter(c=>!c.kind.endsWith('initial')&&!c.kind.endsWith('event')).map(c=>'<div class="receipt"><strong>'+esc(c.kind.replace('e0/','Initial · ').replace('e1/','Graduation · '))+'</strong><p>'+esc(time(c.dueAt))+'</p>'+c.economics.map(e=>'<p>$'+e.sizeUsd+': '+esc(e.state==='paper_exit'?pct(e.netReturn):e.state==='observed_exit_failure'?'Observed exit failure':'Unavailable')+'</p>').join('')+'</div>').join('')+'</details>'+
 '<details data-key="genesis-receipts-'+r.id+'"><summary>Exact CA &amp; evidence</summary><code>'+esc(r.mint||'Deleted under retention policy')+'</code>'+(r.mint?'<button data-copy="'+esc(r.mint)+'">Copy CA</button><a href="https://explorer.solana.com/address/'+esc(r.mint)+'" target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer">Mint account</a>':'')+'<p>Server accepted '+esc(time(r.acceptedAt))+'</p>'+evidenceReceipts(r)+'<p>No on-chain receipt establishes profitability, endorsement or safety.</p></details></details>';
}
export function genesisCard(item,now,feeHTML){
 const r=item.genesis.row,s=genesisSummary(r,now),syn=synthetic(r),identity=item.row||{};
 return '<article class="quick-result genesis-result" data-mint="'+esc(r.mint)+'">'+
 (syn?'<p class="synthetic-label">DEMO / SYNTHETIC · No live token claims</p>':'')+
 '<div class="token"><span class="logo" aria-label="Logo unavailable">'+esc((identity.symbol&&identity.symbol!=='TOKEN'?identity.symbol:'?').slice(0,1))+'</span><div><h2>'+esc(identity.symbol&&identity.symbol!=='TOKEN'?identity.symbol:short(r.mint))+'</h2><p>'+esc(identity.name&&identity.name!=='Token investigation'?identity.name:'Token identity unavailable')+'</p></div><strong>'+esc(usd(identity.marketCap))+'<small>market cap'+(identity.marketCap!=null?' · previous receipt':'')+'</small></strong></div>'+
 '<p class="bond-stage">'+esc(s.phase)+(s.e&&!s.current?' · last observed':'')+' <span>· Data age '+esc(s.e?.sourceAt&&s.e.sourceAt<=now?Math.floor((now-s.e.sourceAt)/1000)+'s':'unknown')+'</span></p>'+
 '<div class="verdict '+(s.label==='PASS'?'pass':s.current?'watch':'unknown')+'"><h3>'+esc(s.label)+'</h3><p class="main-reason">'+esc(s.reason)+'</p></div>'+
 '<dl class="metrics">'+metric('Liquidity',usd(s.e?.liquidityUsd))+metric('Observed age',s.e?.ageMs!=null?Math.floor(s.e.ageMs/1000)+'s':'Unknown')+'</dl>'+
 details(r,now)+'<details data-key="fees"><summary>Creator fees &amp; beneficiaries</summary>'+ (feeHTML||'<p>Fee evidence unavailable.</p>')+'</details></article>';
}
export function genesisTracking(session,attempts,now,{performance=false,filter={}}={}){
 const index=session.index,h=session.health,active=genesisWorkerActive(h,now);
 let html='<h2 class="sr-only">Your GENESIS checks</h2><div class="health"><strong>'+esc(active?'Background collection active':h?.status==='stopped'?'Collection stopped':h?.status==='inactive'?'Collection inactive':h?.status==='blocked'?'Collection blocked':'Background collection unconfirmed')+'</strong><p>Last worker observation '+esc(time(h?.lastSource?Date.parse(h.lastSource):null))+'</p></div>';
 if(session.loading)html+='<p role="status">Updating private records…</p>';
 if(session.error)html+='<p class="error">'+esc(session.error)+'</p>';
 if(performance){
  const p=session.performance;if(!p)return html+'<p>Performance unavailable. Refresh to read the server summary.</p>';
  html+='<p>'+p.genuinePrimaryCount+' genuine primary checks · '+p.repeatedChecksExcluded+' repeats excluded'+(p.truncated?' · partial retained cohort':'')+'</p><p>Results are insufficient to establish an edge.</p>';
  return html+'<details data-key="genesis-performance"><summary>Nine-horizon coverage &amp; paper outcomes</summary>'+Object.keys(GENESIS_HORIZONS).map(h=>'<h4>'+h+'</h4>'+p.byHorizon[h].map(s=>'<p>$'+s.sizeUsd+' · median '+esc(pct(s.medianNetReturn))+' · '+s.executable+'/'+s.denominator+' executable · '+s.unavailable+' unavailable · '+s.observedExitFailures+' exit failures</p>').join('')).join('')+'<p>Graduation: '+p.graduation.verifiedGraduations+'/'+p.graduation.preBond+' observed · '+p.graduation.complete24h+' complete 24h. No probability established.</p></details>';
 }
 if(index&&now-index.asOf>120000)html+='<p class="muted">Older server report · refresh to update.</p>';
 const ids=new Set(index?.rows.map(x=>x.id)||[]);
 for(const a of attempts.filter(a=>!ids.has(a.ack?.receiptId)))html+='<article class="track-card"><h3>'+esc(short(a.mint))+'</h3><p>'+esc(a.status==='confirmed'?'Server accepted tracking · report pending':a.status==='saving'?'Saving…':'Tracking unavailable — retry')+'</p>'+(a.status==='unavailable'?'<button data-retry="'+a.checkId+'">Retry tracking</button>':'')+'</article>';
 if(!index)return html+'<div class="empty"><h3>No checks to show</h3><p>Private history is unavailable until the owner service responds.</p></div>';
 let rows=index.rows.filter(r=>(!filter.age||now-r.acceptedAt<=Number(filter.age)*3600000)&&(!filter.classification||session.details[r.id]?.row.initial?.classification===filter.classification));
 rows.sort((a,b)=>filter.sort==='oldest'?a.acceptedAt-b.acceptedAt:b.acceptedAt-a.acceptedAt);
 html+='<p class="muted">'+index.rows.length+' of '+index.total+' retained checks'+(index.truncated?' · partial index':'')+'</p>';
 html+=rows.slice(0,session.limit).map(r=>{
  const d=session.details[r.id],s=d?genesisSummary(d.row,now):null,syn=d&&synthetic(d.row);
  return '<article class="track-card" data-record="'+r.id+'">'+(syn?'<p class="synthetic-label">DEMO / SYNTHETIC</p>':'')+'<div class="track-top"><h3>'+esc(r.mint?short(r.mint):'Expired private record')+'</h3>'+(!r.purged?'<button data-genesis="'+r.id+'">Details</button>':'')+'</div><p>Server accepted tracking · '+esc(time(r.acceptedAt))+'</p>'+
  (s?'<p>'+esc(s.phase)+' · '+esc(s.label)+'</p>'+clockSummary(d.row,now)+checkpoints(d.row,now):'<p>'+esc(r.purged?'Payload deleted; historical counters retained.':'Open details for phase, clocks and nine checkpoints.')+'</p>')+'</article>';
 }).join('');
 if(!rows.length)html+='<p>No checks match this view.</p>';
 if(rows.length>session.limit)html+='<button data-more-checks>Show more checks</button>';
 return html;
}
