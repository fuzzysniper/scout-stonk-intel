const $=id=>document.getElementById(id);
const el=(tag,text,cls)=>{const n=document.createElement(tag);n.textContent=text;if(cls)n.className=cls;return n;};
const fmt=x=>x===null||x===undefined?'Unknown':new Intl.NumberFormat('en-US',{maximumFractionDigits:2}).format(x);
const stamp=x=>x===null?'Unavailable':new Date(x).toISOString();
try{
  const response=await fetch('/report.json',{cache:'no-store'});if(!response.ok)throw Error();const r=await response.json();
  if(r.version!=='new-pairs/1'||!Array.isArray(r.rows))throw Error();
  $('mode').textContent=r.mode==='synthetic'?'SYNTHETIC DEMO · Genuine sample N=0. Invented test outcomes; no demonstrated edge.':`PUBLIC RESEARCH · ${r.genuineSampleCount} observations. Partial feed; eligibility may be unknown.`;
  const count=(n,label)=>{const node=el('div',String(n),'metric');node.append(el('span',label));$('counts').append(node);};
  count(r.rows.length,'First-seen mints');count(r.matchedControls.pairs,'Matched pairs');count(r.health.uncertain,'Uncertain requests');
  for(const s of Object.keys(r.performance)){const option=el('option',s);option.value=s;$('state').append(option);}
  function render(){
    const h=$('horizon').value,state=$('state').value;
    const rows=r.rows.filter(x=>!state||x.state===state);$('rows').replaceChildren();
    const stats=state?r.performance[state][h]:null;
    $('summary').textContent=stats?`${stats.observed}/${stats.matured} matured prices observed · ${stats.missing} missing · Median ${fmt(stats.medianPct)}${stats.medianPct===null?'':'%'} · ${stats.pending} pending`:`${rows.length} immutable first decisions · ${h} checkpoint · Tap a row for evidence`;
    if(!rows.length)$('rows').append(el('p','No observations in this classification.','empty'));
    for(const x of rows){
      const detail=el('details','','token'),summary=el('summary','');
      const identity=el('span',x.mint.slice(0,5)+'…'+x.mint.slice(-5),'identity');identity.append(el('span',`${x.row.stage==='pre-graduation'?'pre-grad':x.row.stage} · $${fmt(x.row.marketCapUsd)}`,'sub'));
      const state=el('span',x.state,'state');state.append(el('span',x.eligibility==='eligible'?'Research eligible':`Eligibility ${x.eligibility}`,'sub'));
      const o=x.outcomes[h],value=el('span',o?.state==='observed'?`${fmt(o.pct)}%`:'—','return');value.append(el('small',o?.state==='observed'?'spot change':o?.state??(r.asOf>x.at+({ '1m':60000,'5m':300000,'15m':900000,'1h':3600000,'6h':21600000,'24h':86400000}[h])+60000?'missing':'pending')));
      summary.append(identity,state,value);
      const evidence=el('div','','evidence');
      for(const line of [`Mint: ${x.mint}`,`Pool: ${x.row.pool}`,`Quote mint: ${x.row.quoteMint}`,`Decision: ${stamp(x.at)}`,`Receipt: ${stamp(x.receiptAt)}`,`Source measurement: ${stamp(x.row.source.sourceAt)}`,`Provider: ${x.row.source.provider}`,`Launch basis: ${x.row.launchBasis??'unverified; pool age is insufficient'}`,`Frozen baseline: ${x.baselineUsd===null?'unavailable':'$'+fmt(x.baselineUsd)+' reported spot'}`,
        ...x.reasons,`Rule: ${x.ruleVersion} / ${x.ruleHash}`,`Response SHA-256: ${x.row.source.responseHash}`,`Sampled peak: ${x.sampled?fmt(x.sampled.maxGainPct)+'%; '+fmt(x.sampled.timeToSampledPeakMs/60000)+' minutes after first decision':'unavailable'}`,`Sampled drawdown: ${x.sampled?fmt(x.sampled.peakToTroughPct)+'%':'unavailable'}`,`Execution costs: unavailable. No recommendation or conviction upgrade.`])evidence.append(el('p',line));
      detail.append(summary,evidence);$('rows').append(detail);
    }
  }
  for(const line of ['Experimental bands, not recommendations. No exclusion for an earlier move.',r.coverage,...r.limitations,r.matchedControls.method,r.execution.reason])$('method').append(el('p',line,'note'));
  $('state').addEventListener('change',render);$('horizon').addEventListener('change',render);render();
}catch{$('mode').textContent='Report unavailable. No historical or synthetic fallback was loaded.';}
