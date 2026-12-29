'use strict';
const $=id=>document.getElementById(id),key='scout-radar-pilot-1',min=60000;
const usd=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',notation:'compact',maximumFractionDigits:1});
const price=n=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumSignificantDigits:5}).format(n);
const time=t=>new Date(t).toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit',second:'2-digit'});
const rate=n=>(n>0?'+':'')+Number(n.toFixed(1))+'%';
const horizons={'5m':5,'15m':15,'1h':60,'6h':360,'24h':1440};
const short=s=>s.slice(0,4)+'…'+s.slice(-4);
const el=(parent,tag,value='',cls='')=>{
 const n=document.createElement(tag);n.className=cls;n.textContent=value;parent.append(n);return n;
};
let log=[],readable=true,running=true,busy=false,last=0,timer,failed=false;
function loadLog(){
 try{
  const list=JSON.parse(localStorage.getItem(key)||'[]');
  if(!Array.isArray(list)||list.some(e=>!['radar-pilot-1','radar-discovery-2'].includes(e?.version)||!e.checkpoints||typeof e.mint!=='string'))throw Error();
  log=list;
 }catch{readable=false;$('storage').textContent='Phone storage unavailable. This session is in memory only. Export before leaving.'}
}
loadLog();
function persist(){
 if(readable){
  try{localStorage.setItem(key,JSON.stringify(log))}
  catch{readable=false;$('storage').textContent='Phone log could not be saved. Export this session before leaving.'}
 }
 if(log.length>=500)$('storage').textContent='Log full at 500. New matches cannot be saved. Export your history.';
}
function numberRow(parent,items){
 const grid=el(parent,'div','','numbers');
 for(const [label,value,cls] of items){
  const cell=el(grid,'div');el(cell,'small',label);el(cell,'b',value,cls||'');
 }
}
function card(parent,x,history=false){
 const near=x.misses?.length>0;
 const wrap=el(parent,'article','',history?'card past':near?'card near':'card');
 const a=el(wrap,'a','','open');a.href='/#'+x.mint;
 if(x.mode)el(a,'div',x.mode+(x.early?' · Pair under 1h':'')+' · '+(x.sources||[]).join(' / '),'matchmode');
 const row=el(a,'div','','name');
 const avatar=el(row,'div',x.symbol?.[0]||'◇','logo');
 if(x.logo?.startsWith('https://cdn.dexscreener.com/cms/images/')){
  const img=new Image();img.alt='';img.referrerPolicy='no-referrer';img.onload=()=>avatar.replaceChildren(img);img.src=x.logo;
 }
 const id=el(row,'div','','ident');
 el(id,'strong',x.symbol?'$'+x.symbol.replace(/^\$+/,''):short(x.mint));
 el(id,'small',short(x.mint)+' · '+usd.format(x.marketCap)+' MC');
 const speed=el(row,'div',x.pace==null?'—':(x.pace>999?'>999':Number(x.pace.toFixed(2)))+'×','speed');
 el(speed,'small',history?'Entry pace':'5m pace');
 if(history){
  el(a,'small',new Date(x.observedAt).toLocaleString()+' · '+price(x.priceUsd));
  numberRow(a,Object.keys(horizons).map(h=>{
   const c=x.checkpoints[h];return [h,c?rate(c.returnPct):c===null?'Missed':'Pending',c?.returnPct<0?'negative':''];
  }));
 }else{
  numberRow(a,[['5m pair vol',usd.format(x.volume5m)],['Traders',x.traders?.toLocaleString('en-US')??'—'],['Token net',x.net==null?'—':usd.format(x.net),x.net<0?'negative':''],['5m price',x.change5m==null?'—':rate(x.change5m),x.change5m<0?'negative':'']]);
  if(near)el(a,'small',x.misses[0],'note');
  const bar=el(wrap,'div','','tools');
  const intel=el(bar,'button','Check wallets');intel.onclick=()=>inspect(x);
  el(bar,'small',x.liquidity==null?'':usd.format(x.liquidity)+' liq');
  const link=el(bar,'a','Fees →');link.href=a.href;
 }
}
function showScore(log){
 const host=$('summary');host.replaceChildren();
 if(!log.length){el(host,'p','No matches recorded yet.');return}
 const table=el(host,'table','','score'),header=el(el(table,'thead'),'tr');
 for(const label of ['Time','Seen','Missed','Pending','Median'])el(header,'th',label);
 const body=el(table,'tbody');
 for(const h of Object.keys(horizons)){
  const values=log.map(e=>e.checkpoints[h]?.returnPct).filter(Number.isFinite).sort((a,b)=>a-b);
  const n=values.length,missed=log.filter(e=>e.checkpoints[h]===null).length;
  const median=n?(values[Math.floor((n-1)/2)]+values[Math.floor(n/2)])/2:null;
  const row=el(body,'tr');
  for(const value of [h,n,missed,log.length-n-missed,n?rate(median):'—'])el(row,'td',value);
 }
 el(host,'small','Median price change for observed entries only. Missing prices can bias results.');
}
let inspectAbort;
$('close').onclick=()=>$('inspector').close();
$('inspector').onclose=()=>inspectAbort?.abort();
async function inspect(x){
 inspectAbort?.abort();
 const controller=inspectAbort=new AbortController();
 const panel=$('inspector'),body=$('readout');
 $('inspectTitle').textContent=x.symbol?'$'+x.symbol.replace(/^\$+/,''):short(x.mint);
 panel.showModal();body.replaceChildren();
 el(body,'p','Checking trader and holder data…');
 const num=n=>Number.isFinite(n)?n.toLocaleString('en-US'):'—';
 const pct=n=>Number.isFinite(n)?Number(n.toFixed(2))+'%':'—';
 const metric=(list,label,value)=>{const row=el(list,'div');el(row,'dt',label);el(row,'dd',value)};
 try{
  const response=await fetch('/api/intel?mint='+encodeURIComponent(x.mint),{headers:{'X-Scout':'inspect'},cache:'no-store',signal:controller.signal});
  const d=await response.json();
  if(controller.signal.aborted)return;
  if(!response.ok||d.mint!==x.mint)throw Error();
  body.replaceChildren();
  const m=d.windows?.m5;
  const fresh=Date.parse(d.updatedAt);
  el(body,'p','Jupiter · '+(Number.isFinite(fresh)?new Date(fresh).toLocaleString():'Source time unknown'));
  if(!Number.isFinite(fresh)||d.fetched-fresh>180000)el(body,'p','Older or undated snapshot.','note');
  const window=el(body,'dl');
  metric(window,'5m traders',num(m?.traders));
  metric(window,'5m net buyers',num(m?.netBuyers));
  metric(window,'5m organic buyers',num(m?.organicBuyers));
  metric(window,'5m holder change',pct(m?.holderChangePct));
  metric(window,'Top holders',pct(d.topHoldersPct));
  el(body,'p','Organic is Jupiter’s classification. Accounts can be related. A dash means data is missing.');
  el(body,'h2','Jupiter-listed address');
  if(d.dev){
   const wallet=el(body,'a',short(d.dev)+' · Solana Explorer');wallet.href='https://explorer.solana.com/address/'+d.dev;wallet.target='_blank';wallet.rel='noopener noreferrer';
   const details=el(body,'dl');
   metric(details,'Reported supply share',pct(d.devBalancePct));
   metric(details,'Mints / migrations',num(d.devMints)+' / '+num(d.devMigrations));
   const h=d.holdings;
   if(h&&h.owner===d.dev){
    const a=String(h.raw).padStart(h.decimals+1,'0');
    const amount=h.decimals?a.slice(0,-h.decimals)+'.'+a.slice(-h.decimals):a;
    metric(details,'Finalized token balance',amount.includes('.')?amount.replace(/0+$/,'').replace(/\.$/,''):amount);
    el(body,'p','Solana slot '+h.slot+' · '+h.accounts+' token accounts');
   }else el(body,'p','No verified token balance returned.');
   el(body,'p','This address comes from Jupiter. A balance alone cannot establish sales, identity or fee ownership.');
  }else el(body,'p','Address unavailable.');
 }catch{
  if(controller.signal.aborted)return;
  body.replaceChildren();el(body,'p','Participation data unavailable. Try again later.');
 }
 if(!controller.signal.aborted){const link=el(body,'a','Inspect creator fees →');link.href='/#'+x.mint}
}
let foundAt=0;
async function discover(){
 const host=$('ideas'),state=$('discoverStatus');
 $('find').disabled=true;host.replaceChildren();state.textContent='Checking new listings and pools…';
 try{
  const res=await fetch('/api/discover',{headers:{'X-Scout':'inspect'},cache:'no-store',signal:AbortSignal.timeout(34000)});
  const r=await res.json();if(!res.ok||r.version!=='radar-discovery-2')throw Error();
  foundAt=r.asOf;
  if(readable)loadLog();
  log=radarLog.record(log,r.matches.filter(x=>x.version==='radar-discovery-2'&&x.baselineEligible===false),r.asOf);
  persist();historyView();
  state.textContent='Checked '+new Date(foundAt).toLocaleString()+' · '+r.universe+' unique · '+r.checked+' evaluated';
  if(r.failedBatches||r.feeds.some(x=>x.failed))el(host,'p','Partial results. A source was unavailable.','note');
  if(!r.matches.length)el(host,'p',r.checked?'No new matches in this scan.':'Not enough complete data for a match.','empty');
  for(const [label,items] of [['Matches',r.matches],['One rule missed',r.near],['Already extended',r.extended]]){
   if(!items?.length)continue;el(host,'h2',label);
   for(const x of items)card(host,x);
  }
 }catch{host.replaceChildren();state.textContent='Discovery unavailable. Try again shortly.'}
 finally{$('find').disabled=false}
}
$('find').onclick=discover;
$('cohort').onchange=historyView;

function historyView(){
 $('logTab').textContent='Log · '+log.length;
 if($('history').hidden)return;
 const records=$('records');records.replaceChildren();
 const cohort=log.filter(x=>x.version===$('cohort').value);
 showScore(cohort);
 for(const x of cohort.reverse())card(records,x,true);
}
function show(r){
 const coverage=$('coverage');coverage.replaceChildren();
 el(coverage,'p',r.universe+' unique · '+r.screened+' in range · '+r.checked+' fully checked · '+(r.screened-r.checked)+' incomplete');
 if(r.stale)el(coverage,'small',r.stale+' excluded for stale or missing timestamps');
 if(r.failedBatches||r.feeds.includes(0))$('warn').textContent='Partial scan. Some feeds did not return data.';
 const picks=$('picks');picks.replaceChildren();
 el(picks,'h2','Matches · '+r.passed+(r.passed>5?' / top 5 shown':''));
 if(r.matches.length)el(picks,'small','5m traders and net buying span all pools.');
 if(!r.matches.length)el(picks,'p',r.checked?'No matches among checked pairs.':'Insufficient complete data.','empty');
 for(const x of r.matches)card(picks,x);
 if(r.near.length){
  el(picks,'h2','Near misses');el(picks,'p','One rule missed · excluded from the log');
  for(const x of r.near)card(picks,x);
 }
}
async function api(suffix=''){
 const r=await fetch('/api/radar'+suffix,{headers:{'X-Scout':'inspect'},cache:'no-store',signal:AbortSignal.timeout(32000)});
 if(!r.ok)throw Error();
 return r.json();
}
async function follow(now){
 const due=[...new Set(log.filter(x=>Object.entries(horizons).some(([h,m])=>{
  const dt=now-x.observedAt-m*min;
  return !Object.hasOwn(x.checkpoints,h)&&dt>=0&&dt<=3*min;
 })).map(x=>x.pair))];
 const quotes=[];
 for(let i=0;i<due.length;i+=25){
  try{
   const data=await api('?pairs='+due.slice(i,i+25).join(','));
   quotes.push(...data.quotes);now=Math.max(now,data.asOf);
  }catch{$('warn').textContent+=' Some follow-up prices unavailable.'}
 }
 log=radarLog.observe(log,quotes,now);
}
function status(){
 const stale=last&&Date.now()-last>120000;
 $('clock').className=stale||failed||!running?'off':'';
 $('clock').textContent=(busy?'Scanning…':failed?'Scan failed':!running?'Paused':stale?'Stale':'Checked')+(last?' · '+time(last):'');
}
async function scan(){
 if(busy||document.hidden)return;
 clearTimeout(timer);busy=true;$('refresh').disabled=true;$('warn').textContent='';status();
 try{
  const r=await api();
  if(r.version!=='radar-pilot-1'||!Number.isSafeInteger(r.asOf))throw Error();
  last=r.asOf;failed=false;
  show(r);
  if(readable)loadLog();
  log=radarLog.record(log,r.matches,r.asOf);
  persist();historyView();
  await follow(r.asOf);persist();historyView();
 }catch{
  failed=true;$('warn').textContent='Scan unavailable. Retry shortly.';
  $('picks').replaceChildren();$('coverage').replaceChildren();
 }finally{
  busy=false;$('refresh').disabled=false;status();
  if(running&&!document.hidden)timer=setTimeout(scan,min);
 }
}
function tab(history,discovery=false){
 $('discovery').hidden=!discovery;$('discoverTab').setAttribute('aria-pressed',String(discovery));
 if(discovery&&!foundAt&&!$('find').disabled)discover();
 $('live').hidden=history||discovery;$('history').hidden=!history;$('export').hidden=!history;
 $('listTab').setAttribute('aria-pressed',String(!history&&!discovery));$('logTab').setAttribute('aria-pressed',String(history));
 historyView();
}
$('discoverTab').onclick=()=>tab(false,true);$('listTab').onclick=()=>tab(false);$('logTab').onclick=()=>tab(true);
$('refresh').onclick=scan;
$('pause').onclick=()=>{
 running=!running;clearTimeout(timer);$('pause').textContent=running?'Pause':'Resume';status();if(running)scan();
};
$('export').onclick=()=>{
 const version=$('cohort').value;
 const blob=new Blob([JSON.stringify({version,exportedAt:Date.now(),log:log.filter(x=>x.version===version)},null,2)],{type:'application/json'});
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=version+'-'+Date.now()+'.json';
 a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
};
document.addEventListener('visibilitychange',()=>{clearTimeout(timer);if(!document.hidden&&running)scan()});
window.addEventListener('pageshow',e=>{if(e.persisted&&running)scan()});
window.addEventListener('storage',e=>{if(e.key===key&&!busy){loadLog();historyView()}});
setInterval(status,15000);historyView();scan();
