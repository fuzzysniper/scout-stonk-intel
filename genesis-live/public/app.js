'use strict';
const $ = id => document.getElementById(id);
const stages = {PRE_BOND:'Pre-bond', POST_BOND:'Post-bond', MIGRATING:'Migrating'};
const windows = {'15s':15,'30s':30,'60s':60,'3m':180,'5m':300,'15m':900,'1h':3600,'6h':21600,'24h':86400};
const states = new Map([
  ['running','Tracking active'], ['active','Tracking active'], ['pending','Tracking pending'],
  ['queued','Tracking queued'], ['completed','Checks finished'], ['complete','Checks finished'],
  ['failed','Tracking failed'], ['stopped','Tracking stopped'], ['inactive','Tracking inactive'],
  ['blocked','Tracking blocked'], ['paused','Tracking paused']
]);
const storageKey = 'genesis.checks.1';
const text = (id,value) => { $(id).textContent = value; };
const clean = value => typeof value==='string' ? value.replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g,'').trim().slice(0,128) : '';
const mintOK = mint => typeof mint==='string' && /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(mint);
const idOK = id => typeof id==='string' && /^[A-Za-z0-9_-]{1,200}$/.test(id);
const validTime = ms => Number.isSafeInteger(ms) && ms>0 && ms<8640000000000000;
const time = ms => validTime(ms) ? new Date(ms).toLocaleTimeString([],{hour:'numeric',minute:'2-digit',second:'2-digit'}) : '—';
const short = s => s.slice(0,5)+'…'+s.slice(-5);
const dollars = x => Number.isFinite(x) && x>=0 ? '$'+x.toLocaleString('en-US',{notation:'compact',maximumFractionDigits:2}) : '—';
const count = x => Number.isSafeInteger(x)&&x>=0 ? x.toLocaleString('en-US') : '—';
const meta = new Map();
let recent=[], selected=null, timer=0, fetching=false, epoch=0, busy=false;
function persist(){
  try {
    if(recent.length) localStorage.setItem(storageKey,JSON.stringify(recent.map(({id,acceptedAt})=>({id,acceptedAt}))));
    else localStorage.removeItem(storageKey);
    text('storage','');
  } catch {text('storage','This device could not save the list.');}
}
function historyView(){
  $('recent').replaceChildren();
  $('empty').hidden=!!recent.length;
  $('forget').hidden=$('privacy').hidden=!recent.length;
  for(const record of recent){
    const item=document.createElement('li'), button=document.createElement('button');
    const tag=document.createElement('span'), detail=document.createElement('span');
    tag.className='token';detail.className='small';
    tag.textContent=meta.get(record.id)||'Open check';
    detail.textContent=new Date(record.acceptedAt).toLocaleString([],{month:'short',day:'numeric',hour:'numeric',minute:'2-digit',second:'2-digit'})+' ›';
    if(record.id===selected?.id) button.setAttribute('aria-current','true');
    button.append(tag,detail);button.disabled=busy;
    button.addEventListener('click',()=>{open(record);$('check').scrollIntoView({block:'start'});});
    item.append(button);$('recent').append(item);
  }
}
async function post(url,body){
  const ctrl=new AbortController(),timeout=setTimeout(()=>ctrl.abort(),15000);
  try{
    const res=await fetch(url,{method:'POST',credentials:'same-origin',mode:'same-origin',redirect:'error',
      cache:'no-store',referrerPolicy:'same-origin',signal:ctrl.signal,
      headers:{'Content-Type':'application/json','X-Scout':'inspect'},body:JSON.stringify(body)});
    if(!res.headers.get('content-type')?.includes('application/json'))throw Error('Preview unavailable. Check your sign-in.');
    const data=await res.json();
    if(!res.ok||data?.error)throw Error(res.status===429?'Request limit reached. Try again later.':
      res.status===403||res.status===401?'Check your preview sign-in.':
      res.status===404?'Check unavailable or expired.':res.status===400?'Check the mint address.':'Service unavailable.');
    return data;
  }catch(e){if(e.name==='AbortError'||e instanceof TypeError)throw Error('No response. Check your connection.');throw e;}
  finally{clearTimeout(timeout);}
}
function alertUser(msg=''){text('error',msg);$('error').hidden=!msg;}
function entry(p,record){
  const label=clean(p.symbol).replace(/^\$+/,'');
  meta.set(record.id,label?'$'+label:short(p.mint));
  text('symbol',meta.get(record.id));text('name',clean(p.name)||short(p.mint));
  const stage=Object.hasOwn(stages,p.stage)?stages[p.stage]:null;
  text('stage',stage||'Stage unknown');$('stage').className=stage?'badge':'badge warn';
  text('time','Entry · '+time(record.acceptedAt));
  text('cap',dollars(p.marketCap));text('liq',dollars(p.liquidity));
  text('vol',dollars(p.volume5m));text('flow',count(p.buys)+' / '+count(p.sells));
  $('evidence').replaceChildren();
  for(const [title,value] of [['Mint',p.mint],['Pool',clean(p.pool)||'—'],['Reserve price · SOL',Number.isFinite(p.priceSol)&&p.priceSol>0?String(p.priceSol):'—'],
    ['Price · USD',Number.isFinite(p.priceUsd)&&p.priceUsd>0?String(p.priceUsd):null],['Slot',Number.isSafeInteger(p.slot)&&p.slot>0?String(p.slot):'—'],
    ['Received',validTime(p.receivedAt)?new Date(p.receivedAt).toISOString():'—'],['Source note',clean(p.reason)]]){
    if(!value)continue;
    const term=document.createElement('dt'), desc=document.createElement('dd');
    term.textContent=title;desc.textContent=value;$('evidence').append(term,desc);
  }
  $('result').hidden=false;
  historyView();
}
function renderStatus(){
  const {points,initial,acceptedAt,status,updatedAt}=selected;
  const active=['running','active'].includes(status)&&Date.now()-updatedAt<60000;
  const pending=['pending','queued'].includes(status);
  const label=states.get(status);
  const summary=active||pending||!['running','active'].includes(status)?label:null;
  text('worker',(summary||'Tracking unconfirmed')+(updatedAt?' · Updated '+time(updatedAt):''));
  $('worker').className='worker '+(active?'good':pending?'dim':'warn');
  $('points').replaceChildren();
  for(const [name,seconds] of Object.entries(windows)){
    const point=points.find(x=>x?.horizon===name);
    const row=document.createElement('div'),tag=document.createElement('span'),value=document.createElement('b');
    tag.textContent=name;
    const missing=Date.now()<acceptedAt+seconds*1000?'Pending':'Due';
    let note=(active||pending)?missing:'—',tone='dim';
    if(point){
      if(point.status==='changed'||(point.pool&&initial.pool&&point.pool!==initial.pool)) note='Changed';
      else if(point.status==='observed'&&Number.isFinite(point.changePct)&&point.mint===initial.mint&&point.pool&&point.pool===initial.pool){
        const n=point.changePct;
        note=(n>0?'+':'')+n.toFixed(1)+'%';tone=n<0?'bad':n>0?'good':'';
      }else if(point.status==='missed')note='Missed';
      else if(point.status==='pending'||point.status==='queued')note=missing;
      else note='—';
    }
    row.className='cell';value.className=tone;value.textContent=note;
    if(point&&validTime(point.receivedAt))row.title=time(point.receivedAt);
    row.append(tag,value);$('points').append(row);
  }
}
function schedule(){
  clearTimeout(timer);
  if(!selected||document.hidden||busy||['complete','completed','stopped','failed','inactive','blocked'].includes(selected.status))return;
  const age=Date.now()-selected.acceptedAt;
  const delay=age<70000?7500:age<310000?20000:60000;
  timer=setTimeout(refresh,selected.status?delay:60000);
}
async function refresh(){
  if(!selected||fetching||busy)return;
  const record=selected,ticket=epoch;
  fetching=true;$('refresh').disabled=true;
  try{
    const data=await post('/api/status',{id:record.id});
    if(ticket!==epoch)return;
    if(data?.acceptedAt!==record.acceptedAt||!Array.isArray(data.points))throw Error('Could not verify this check.');
    const p=data.points.find(x=>x?.horizon==='initial')||record.initial;
    if(!p||!mintOK(p.mint)||(record.initial&&p.mint!==record.initial.mint)||data.points.some(x=>x?.mint&&x.mint!==p.mint))throw Error('Waiting for entry evidence.');
    Object.assign(record,{initial:p,points:data.points,status:states.has(data.status)?data.status:null,updatedAt:Date.now()});
    alertUser();entry(p,record);renderStatus();
  }catch(e){
    if(ticket!==epoch)return;
    record.status=null;alertUser(e.message);if(record.initial)renderStatus();
  }finally{
    if(ticket===epoch){fetching=false;$('refresh').disabled=false;schedule();}
  }
}
function open(record,initial=null){
  epoch++;clearTimeout(timer);fetching=false;alertUser();$('result').hidden=true;
  $('evidence').parentElement.open=false;
  selected={...record,initial,points:[],status:null,updatedAt:0};
  historyView();
  if(initial){entry(initial,record);renderStatus();}
  refresh();
}
$('check').addEventListener('submit',async e=>{
  e.preventDefault();if(busy)return;
  const mint=$('mint').value.trim();
  if(!mintOK(mint)){alertUser('Paste a complete Solana mint address.');return;}
  busy=true;epoch++;clearTimeout(timer);fetching=false;selected=null;$('result').hidden=true;
  $('submit').disabled=$('paste').disabled=$('forget').disabled=$('mint').disabled=true;
  text('submit','Checking…');text('notice','Checking mint');alertUser();historyView();
  let response;
  try{
    const data=await post('/api/check',{mint});
    if(!idOK(data?.id)||!validTime(data.acceptedAt)||data.initial?.mint!==mint)throw Error('Receipt unverified.');
    response=data;
  }catch(err){alertUser(err.message+' No check confirmed.');}
  finally{
    busy=false;$('submit').disabled=$('paste').disabled=$('forget').disabled=$('mint').disabled=false;
    text('submit','Check');text('notice','');historyView();
  }
  if(response){
    const {id,acceptedAt,initial}=response,record={id,acceptedAt};
    recent=[record,...recent.filter(x=>x.id!==id)].slice(0,20);persist();
    $('mint').value='';open(record,initial);text('notice','Check received.');
  }
});
$('paste').addEventListener('click',async()=>{
  try{const value=await navigator.clipboard.readText();if(!busy)$('mint').value=value.trim();}
  catch{alertUser('Use your keyboard to paste the address.');}
  $('mint').focus();
});
$('refresh').addEventListener('click',refresh);
$('forget').addEventListener('click',()=>{
  if(!confirm('Clear the list on this device? Server records will remain.'))return;
  epoch++;clearTimeout(timer);selected=null;recent=[];meta.clear();persist();historyView();$('result').hidden=true;alertUser();
});
document.addEventListener('visibilitychange',()=>{if(document.hidden)clearTimeout(timer);else if(selected){if(selected.initial)renderStatus();refresh();}});
try{
  const list=JSON.parse(localStorage.getItem(storageKey)||'[]');
  if(Array.isArray(list))recent=list.filter(r=>idOK(r?.id)&&validTime(r.acceptedAt)).slice(0,20).map(({id,acceptedAt})=>({id,acceptedAt}));
}catch{text('storage','Could not restore recent checks.');}
historyView();if(recent.length)open(recent[0]);
