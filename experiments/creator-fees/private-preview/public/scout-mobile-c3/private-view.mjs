import {esc,usd,pct,time,ago,short} from '../scout-forensics/view.mjs';
import {healthText,workerActive} from './tracking-report.mjs';
import {trackingLabel} from './private-checks.mjs';
const metric=(l,v)=>'<div><dt>'+esc(l)+'</dt><dd>'+esc(v)+'</dd></div>';
const summaryState=s=>({'INSUFFICIENT EVIDENCE':'INSUFFICIENT DATA','PASS':'Warnings to review'})[s]||s||'Waiting for evidence';
export function privateHealth(s,now){
 const h=s?.health;return '<div class="health" role="status"><strong>'+esc(s?.loading?'Updating private records…':healthText(h,now))+'</strong><p>Worker heartbeat · '+esc(h?.lastSuccessfulTickAt?ago(h.lastSuccessfulTickAt,now):'Unknown')+'</p></div>'+
 (s?.error?'<p class="muted">'+esc(s.error)+'</p>':'')+
 (h?'<details data-key="collector-health"><summary>Collection coverage</summary><p>Last source receipt: '+esc(time(h.lastSourceReceiptAt))+'</p><p>'+h.missed+' missed · '+h.uncertain+' uncertain</p><p>Next scheduled job: '+esc(time(h.nextDueAt))+'</p><p>Health reported '+esc(time(h.asOf))+'. A saved check does not prove a running worker.</p></details>':'');
}
export function privateCards(s,now,filter={}){
 const r=s?.report;if(!r)return '';
 let rows=r.observations.filter(d=>(!filter.family||filter.family==='manual')&&(!filter.classification||d.classification===filter.classification||summaryState(d.classification)===filter.classification)&&(!filter.age||now-d.acceptedAt<=Number(filter.age)*3600000));
 rows=rows.slice().sort((a,b)=>filter.sort==='oldest'?a.acceptedAt-b.acceptedAt:b.acceptedAt-a.acceptedAt);
 return '<p class="muted">'+rows.length+' of '+r.observations.length+' retained checks'+(r.truncated?' · partial history':'')+' · server report '+esc(ago(r.asOf,now))+'</p>'+
 (now-r.asOf>120000||now<r.asOf-15000?'<p class="error">Last-known report. Refresh to confirm current collection.</p>':'')+
 rows.map(d=>{
  const points=Object.entries(d.checkpoints),next=points.find(([,q])=>q.state==='pending')?.[1]?.dueAt;
  const nextLabel=next?next<=now?'Overdue · awaiting update':Math.ceil((next-now)/60000)>1?'in '+Math.ceil((next-now)/60000)+'m':'in '+Math.ceil((next-now)/1000)+'s':'Unknown';
  return '<article class="track-card" data-record="'+esc(d.observationId)+'"><div class="track-top"><h3>'+esc(d.evidence?.symbol||d.mint&&short(d.mint)||'Retained private record')+'</h3>'+(d.mint?'<button data-inspect="'+esc(d.mint)+'">Check</button>':'')+'</div>'+
  '<p>'+esc(summaryState(d.classification))+' · '+esc(time(d.decisionAt||d.acceptedAt))+'</p><p>'+esc(d.purged?'Evidence retention elapsed':points.every(([,q])=>q.state!=='pending')?'No pending checkpoints':workerActive(s.health,now)?'Tracking automatically ✓':'Saved ✓ · collection unconfirmed')+'</p>'+
  '<dl class="track-values">'+metric('Entry MC',usd(d.evidence?.marketCapUsd))+metric('Best observed',d.sampled?pct(d.sampled.favorablePct):'Unknown')+metric('Worst observed',d.sampled?pct(d.sampled.adversePct):'Unknown')+'</dl>'+
  '<p>Bond stage unknown · Next checkpoint '+esc(nextLabel)+'</p><div class="horizons">'+points.map(([h,q])=>'<div><span>'+h+'</span>'+esc(q.state==='observed'?pct(q.returnPct):q.state==='pending'?(q.dueAt&&now>q.dueAt+60000?'Delayed':'Pending'):q.state==='missing'?'Missed':q.state==='uncertain'?'Uncertain':q.state==='unpriced'?'Unpriced':'Unavailable')+'</div>').join('')+'</div>'+
  '<details data-key="private-'+esc(d.observationId)+'"><summary>Evidence &amp; missing observations</summary>'+
  (d.mint?'<code>'+esc(d.mint)+'</code><button data-copy="'+esc(d.mint)+'">Copy CA</button>':'')+
  '<p>'+esc(d.primary?'First private check in primary statistics.':'Repeat check retained; excluded from primary statistics.')+'</p><p>Saved '+esc(time(d.acceptedAt))+' · decision '+esc(time(d.decisionAt))+'</p><p>Entry MC is the decision snapshot. Price baseline: '+esc(d.baseline.state)+' · '+esc(time(d.baseline.receivedAt))+'</p>'+
  points.map(([h,q])=>'<p>'+h+' · '+esc(q.state)+' · receipt '+esc(time(q.receivedAt))+' · source '+esc(time(q.sourceAt))+(q.reason?' · '+esc(q.reason):'')+'</p>').join('')+
  '<p>Server schedule starts '+esc(time(d.checkpoints['1m'].dueAt?d.checkpoints['1m'].dueAt-60000:null))+'. The decision-record clock is separate; due times are preserved exactly.</p><p>Six sampled prices; not continuous highs, fills or net returns. Graduation evaluation is unavailable and is not mixed into these outcomes.</p><p>Receipt '+esc(d.observationId)+'</p></details></article>';
 }).join('');
}
export function privatePerformance(s){
 const p=s?.performance;if(!p)return '<h3>My Checks performance</h3><p class="muted">Waiting for a matching private outcome report.</p>';
 return '<h3>My Checks performance</h3><p class="muted">'+p.primaryChecks+' primary checks · '+p.repeatedChecksExcluded+' repeats excluded · '+p.unsuccessfulChecks+' unsuccessful'+(p.reportTruncated?' · partial retained history':'')+'</p>'+
 Object.entries(p.byClassification).filter(([,g])=>Object.values(g).some(x=>x.total)).map(([name,g])=>'<details data-key="perf-'+esc(name)+'"><summary>'+esc(summaryState(name))+' · '+Object.values(g)[0].total+'</summary><table><caption>Sampled price changes</caption><thead><tr><th>After</th><th>Median</th><th>Seen</th><th>Missing</th><th>Positive</th></tr></thead><tbody>'+Object.entries(g).map(([h,q])=>'<tr><th scope="row">'+h+'</th><td>'+esc(q.medianPct===null?'—':pct(q.medianPct))+'</td><td>'+q.observed+'/'+q.total+'</td><td>'+q.missing+'</td><td>'+q.positive+'/'+q.observed+'</td></tr>').join('')+'</tbody></table></details>').join('')+
 '<p class="muted">Owner-selected checks. No independent control group or executable net-return estimate.</p>';
}
export function unmatchedReceipts(rows,report,health,now){
 const ids=new Set(report?.observations.map(d=>d.observationId)||[]);
 return rows.filter(r=>!r.ack||!ids.has(r.ack.receiptId)).map(r=>'<article class="track-card"><div class="track-top"><h3>'+esc(r.name||short(r.mint))+'</h3><button data-inspect="'+esc(r.mint)+'">Check</button></div><p>'+esc(trackingLabel(r,workerActive(health,now)))+'</p>'+
 (r.status==='unavailable'?'<button class="text-action" data-retry="'+esc(r.checkId)+'">Retry tracking</button>':'')+
 '<p>Awaiting a server outcome report. Returns and bond stage unknown.</p></article>').join('');
}
