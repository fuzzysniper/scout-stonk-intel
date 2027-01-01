
import {esc,usd,pct,time,ago,short} from '../scout-forensics/view.mjs';
import {fresh} from '../scout-forensics/model.mjs';
import {composeCheck} from './quick-adapter.mjs';
import {HORIZONS,STATES} from './new-pairs-contract.mjs';
import {newLabel} from './new-pairs-adapter.mjs';
import {stats,sampled} from './new-pairs-metrics.mjs';
import {summarize} from './quick-tracking.mjs';
import {trackingLabel} from './private-checks.mjs';
import {privateHealth,privateCards,privatePerformance,unmatchedReceipts} from './private-view.mjs';
const labels=Object.keys(HORIZONS),oldH=[1,5,15,60,360,1440];
const value=(label,v)=>'<div><dt>'+esc(label)+'</dt><dd>'+esc(v)+'</dd></div>';
export function displayRows({privateRows=[],newReport=null,quickReport=null,cohort='private',now}){
 if(cohort==='private')return privateRows.map(r=>({id:r.checkId,mint:r.mint,name:r.name||short(r.mint),at:r.at,family:r.origin,
  classification:r.item?composeCheck(r.item,now).label:'Not enough evidence yet',cap:r.item?.market?.marketCap??null,capLabel:'Check MC',
  save:r,checks:labels.map(h=>({h,state:'unknown',pct:null})),sample:null,next:null}));
 const out=[];
 if(newReport)for(const d of newReport.rows){
  const checks=labels.map(h=>({h,state:d.outcomes[h]?.state||'pending',pct:d.outcomes[h]?.state==='observed'?d.outcomes[h].pct:null,due:d.at+HORIZONS[h]}));
  out.push({id:'new/'+d.mint,mint:d.mint,name:short(d.mint),at:d.at,family:'new',classification:newLabel(d.state),state:d.state,cap:d.row.marketCapUsd,capLabel:'Entry MC',checks,sample:d.sampled,next:checks.find(c=>c.state==='pending')?.due??null,source:d});
 }
 if(quickReport)for(const r of quickReport.rows.filter(x=>x.kind==='signal')){
  const outcomes={};for(const c of r.checks)if(c.state==='seen')outcomes[labels[oldH.indexOf(c.h)]]={state:'observed',receiptAt:c.at,priceUsd:c.price,pct:c.pct,liquidityUsd:null};
  out.push({id:'second/'+r.key,mint:r.mint,name:short(r.mint),at:r.at,family:'second',classification:({pass:'Skip for now',watch:'Needs a closer look',momentum:'Momentum to investigate'})[r.decision.state]||'Not enough evidence yet',cap:r.decision.cap??null,capLabel:'Entry MC',
  checks:r.checks.map(c=>({h:labels[oldH.indexOf(c.h)],state:c.state==='seen'?'observed':c.state,pct:c.state==='seen'?c.pct:null,due:c.due})),sample:sampled({baselineUsd:r.entry,at:r.at,row:{liquidityUsd:null},outcomes}),next:r.checks.find(c=>['pending','due'].includes(c.state))?.due??null});
 }
 return out;
}
export function filterTracking(rows,filter,now){
 let out=rows.filter(r=>(!filter.family||r.family===filter.family)&&(!filter.classification||r.classification===filter.classification)&&(!filter.age||now-r.at<=Number(filter.age)*3600000));
 return out.sort((a,b)=>filter.sort==='oldest'?a.at-b.at:b.at-a.at);
}
function cards(rows,now,synthetic){
 return rows.length?rows.map(r=>'<article class="track-card" data-record="'+esc(r.id)+'"><div class="track-top"><h3>'+esc(r.name)+'</h3><button data-inspect="'+esc(r.mint)+'">Check</button></div>'+
 '<p>'+esc(r.classification)+' · '+esc(ago(r.at,now))+'</p>'+
 (r.save?'<p class="'+(r.save.status==='confirmed'?'saved':'')+'">'+esc(trackingLabel(r.save))+'</p>'+(r.save.status==='unavailable'?'<button class="text-action" data-retry="'+esc(r.id)+'">Retry tracking</button>':''):'')+
 '<dl class="track-values">'+value(r.capLabel,usd(r.cap))+value('Best observed',r.sample?pct(r.sample.maxGainPct):'Unknown')+value('Worst drawdown',r.sample?pct(r.sample.peakToTroughPct):'Unknown')+'</dl>'+
 '<div class="horizons">'+r.checks.map(c=>'<div><span>'+esc(c.h)+'</span>'+esc(c.state==='observed'?pct(c.pct):['pending','due'].includes(c.state)?'Pending':c.state==='missing'||c.state==='missed'?'Missed':'Unknown')+'</div>').join('')+'</div>'+
 '<p>Next check: '+esc(r.next?(r.next<=now?'Update overdue':time(r.next)):'Unknown')+'</p>'+
 '<details data-key="record-'+esc(r.id)+'"><summary>Evidence &amp; missing observations</summary><code>'+esc(r.mint)+'</code><button data-copy="'+esc(r.mint)+'">Copy CA</button>'+
 '<p>'+esc(synthetic?'SYNTHETIC — no live acceptance':r.save?'Private manual check; never part of the public research population.':'Supplied public research report; source authenticity unconfirmed.')+'</p><p>Check time '+esc(time(r.at))+'</p>'+
 (r.save?'<p>'+esc(r.save.reason||'Durable save receipt received; collection health remains unconfirmed.')+'</p><p>Receipt '+esc(r.save.ack?.receiptId||'Unavailable')+'</p><p>No matching server outcome report has arrived. Prices and future collection remain unknown.</p>':
 '<p>Best and worst cover returned checkpoints only. Between-sample moves and executable returns are unknown.</p>')+'</details></article>').join(''):
 '<div class="empty"><h3>No checks to show</h3><p>Paste a CA in Check to start.</p></div>';
}
function summaryTable(rows,now){
 return '<div class="table-wrap"><table><caption>Observed price changes</caption><thead><tr><th>After</th><th>Median</th><th>Seen</th><th>Missing</th><th>+25%</th></tr></thead><tbody>'+
 labels.map(h=>{const s=stats(rows,h,now),v=s.frequency[25];return '<tr><th scope="row">'+h+'</th><td>'+esc(s.medianPct===null?'—':pct(s.medianPct))+'</td><td>'+s.observed+'/'+s.total+'</td><td>'+s.missing+'</td><td>'+v.hits+'/'+v.observedDenominator+'</td></tr>';}).join('')+'</tbody></table></div>';
}
export function trackingContent({privateRows=[],newReport=null,quickReport=null,cohort='private',filter={},now,synthetic=false,privateSession=null}){
 if(cohort==='private'&&privateSession?.report)return '<h2 class="sr-only">Your private checks</h2>'+privateHealth(privateSession,now)+privateCards(privateSession,now,filter)+unmatchedReceipts(privateRows,privateSession.report,privateSession.health,now);
 const all=displayRows({privateRows,newReport,quickReport,cohort:cohort==='performance'?'public':cohort,now}),rows=filterTracking(all,filter,now);
 const report=filter.family==='second'?quickReport:newReport||quickReport;
 const health=cohort==='private'?'Background collection unconfirmed':newReport?.health.stopped?'Report says collection stopped':'Background collection unconfirmed';
 const last=cohort==='private'?Math.max(0,...privateRows.filter(x=>x.ack).map(x=>x.ack.savedAt)):Math.max(0,newReport?.health.lastScan||0,quickReport?.health?.lastReceipt||0);
 let html='<h2 class="sr-only">'+(cohort==='performance'?'Performance observations':cohort==='private'?'Your checks':'Public research observations')+'</h2><div class="health"><strong>'+health+'</strong><p>'+ (cohort==='private'?'Last confirmed save':'Last reported observation')+': '+esc(last?ago(last,now):'Unknown')+'</p></div>';
 if(report&&!fresh(report.asOf,now))html+='<p class="muted">Older report · refresh unavailable. Values remain at the recorded times.</p>';
 if(cohort==='private'&&privateSession)html='<h2 class="sr-only">Your checks</h2>'+privateHealth(privateSession,now);
 if(cohort!=='performance')return html+'<p class="muted">'+rows.length+' of '+all.length+' checks</p>'+cards(rows,now,synthetic);
 if(privateSession&&cohort==='performance')html='<h2 class="sr-only">Performance observations</h2>'+privateHealth(privateSession,now)+privatePerformance(privateSession)+html;
 if(!newReport&&!quickReport)return html+'<div class="empty"><h3>Outcomes are not available yet</h3><p>No connected report. Missing data is not a zero return.</p></div>';
 if(newReport&&filter.family!=='second'){
  const source=newReport.rows.filter(d=>(!filter.classification||newLabel(d.state)===filter.classification)&&(!filter.age||now-d.at<=Number(filter.age)*3600000));
  html+='<h3>Genesis · new-pairs research</h3><p class="muted">'+source.length+' observations · '+esc(newReport.mode==='synthetic'?'SYNTHETIC':'supplied research')+'</p>'+summaryTable(source,newReport.asOf);
  html+='<details data-key="comparison"><summary>Comparison groups &amp; sample sizes</summary>';
  for(const state of STATES.filter(s=>s!=='CONVICTION CANDIDATE')){const n=source.filter(d=>d.state===state);html+='<h4>'+esc(newLabel(state))+' · '+n.length+'</h4>'+summaryTable(n,newReport.asOf);}
  const c=newReport.matchedControls;html+='<h4>Reported matched controls</h4><p>'+c.pairs+' pairs · '+c.unmatched+' unmatched candidates</p>'+labels.map(h=>'<p>'+h+': '+esc(c.horizons[h].medianSpreadPoints===null?'Unknown':c.horizons[h].medianSpreadPoints.toFixed(2)+' percentage points')+' · '+c.horizons[h].observed+'/'+c.horizons[h].pairs+' observed pairs · '+c.horizons[h].missing+' missing</p>').join('')+'<p>Original full-cohort comparison; filter selection does not rematch controls. Pair-level matching is reported, not independently reproduced by this display.</p></details>';
 }
 if(quickReport&&filter.family!=='new'){
  html+='<h3>Second Wave</h3><details data-key="legacy-summary"><summary>Original quick/1 signal / control results</summary>';
  for(const kind of ['signal','control']){const selected=quickReport.rows.filter(r=>r.kind===kind);html+='<h4>'+kind+' · '+selected.length+'</h4>'+oldH.map((h,i)=>{const s=summarize(selected,h);return '<p>'+labels[i]+' · median '+esc(s.median===null?'Unknown':pct(s.median))+' · '+s.observed+'/'+s.total+' observed · '+s.missing+' missing · '+s.positive+'/'+s.observed+' above baseline</p>';}).join('');}html+='</details>';
 }
 return html+'<details data-key="method"><summary>How these results are measured</summary><p>These are sampled price changes, not realized or executable returns. Missing outcomes are excluded from the observed hit denominator and remain visible. No probability or predictive confidence is claimed.</p><p>New Pairs uses first-decision time and 60-second receipt grace. quick/1 uses the original 60/180-second grace. Private checks are never pooled into public research.</p><p>Source '+esc(report?.version||'Unknown')+' · '+esc(time(report?.asOf))+'</p></details>';
}
