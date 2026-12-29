'use strict';
const $=id=>document.getElementById(id),key='scout-radar-pilot-1',min=60000;
const usd=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',notation:'compact',maximumFractionDigits:1});
const price=n=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumSignificantDigits:5}).format(n);
const time=t=>new Date(t).toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit',second:'2-digit'});
const rate=n=>(n>0?'+':'')+Number(n.toFixed(1))+'%';
const horizons={'15m':15,'1h':60,'6h':360,'24h':1440};
const short=s=>s.slice(0,4)+'…'+s.slice(-4);
const el=(parent,tag,value='',cls='')=>{
 const n=document.createElement(tag);n.className=cls;n.textContent=value;parent.append(n);return n;
};
let log=[],readable=true,running=true,busy=false,last=0,timer,failed=false;
function loadLog(){
 try{
  const list=JSON.parse(localStorage.getItem(key)||'[]');
  if(!Array.isArray(list)||list.some(e=>e?.version!=='radar-pilot-1'||!e.checkpoints||typeof e.mint!=='string'))throw Error();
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
 const near=x.misses.length>0;
 const a=el(parent,'a','',near?'card near':'card');a.href='/#'+x.mint;
 const row=el(a,'div','','name');
 const avatar=el(row,'div',x.symbol?.[0]||'◇','logo');
 if(x.logo?.startsWith('https://cdn.dexscreener.com/cms/images/')){
  const img=new Image();img.alt='';img.referrerPolicy='no-referrer';img.onload=()=>avatar.replaceChildren(img);img.src=x.logo;
 }
 const id=el(row,'div','','ident');
 el(id,'strong',x.symbol?'$'+x.symbol.replace(/^\$+/,''):short(x.mint));
 el(id,'small',short(x.mint)+' · '+usd.format(x.marketCap)+' MC');
 const speed=el(row,'div',(x.pace>999?'>999':Number(x.pace.toFixed(2)))+'×','speed');
 el(speed,'small',history?'Entry pace':'5m pace');
 if(history){
  el(a,'small',new Date(x.observedAt).toLocaleString()+' · '+price(x.priceUsd));
  numberRow(a,Object.keys(horizons).map(h=>{
   const c=x.checkpoints[h];return [h,c?rate(c.returnPct):c===null?'Missed':'Pending',c?.returnPct<0?'negative':''];
  }));
 }else{
  numberRow(a,[['5m pair vol',usd.format(x.volume5m)],['Traders',x.traders.toLocaleString('en-US')],['Token net',usd.format(x.net),x.net<0?'negative':''],['5m price',rate(x.change5m),x.change5m<0?'negative':'']]);
  if(near)el(a,'small',x.misses[0],'note');
 }
}
function historyView(){
 $('logTab').textContent='Log · '+log.length;
 if($('history').hidden)return;
 const records=$('records');records.replaceChildren();
 const completed=log.filter(x=>x.checkpoints['1h']);
 $('summary').textContent=log.length?completed.length+' of '+log.length+' observed at 1h · '+log.filter(x=>x.checkpoints['1h']===null).length+' missed':'No matches recorded yet.';
 for(const x of [...log].reverse())card(records,x,true);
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
function tab(history){
 $('live').hidden=history;$('history').hidden=!history;$('export').hidden=!history;
 $('listTab').setAttribute('aria-pressed',String(!history));$('logTab').setAttribute('aria-pressed',String(history));
 historyView();
}
$('listTab').onclick=()=>tab(false);$('logTab').onclick=()=>tab(true);
$('refresh').onclick=scan;
$('pause').onclick=()=>{
 running=!running;clearTimeout(timer);$('pause').textContent=running?'Pause':'Resume';status();if(running)scan();
};
$('export').onclick=()=>{
 const blob=new Blob([JSON.stringify({version:'radar-pilot-1',exportedAt:Date.now(),log},null,2)],{type:'application/json'});
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='scout-radar-'+Date.now()+'.json';
 a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
};
document.addEventListener('visibilitychange',()=>{clearTimeout(timer);if(!document.hidden&&running)scan()});
window.addEventListener('pageshow',e=>{if(e.persisted&&running)scan()});
window.addEventListener('storage',e=>{if(e.key===key&&!busy){loadLog();historyView()}});
setInterval(status,15000);historyView();scan();
