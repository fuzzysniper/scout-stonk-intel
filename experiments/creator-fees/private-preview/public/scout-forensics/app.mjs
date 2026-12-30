
import {adaptIntelligence,intelligenceBrief,intelligenceCard,didiHistorical} from './intelligence.mjs';
import {bExample} from './b-example.mjs';
import {normalizeScan,selectRows,isMint,parseMintInput,fresh,clean} from './model.mjs';
import {walletView} from './wallet.mjs';
import {feeView} from './fees.mjs';
import {adaptWorkerReport,performanceImport} from './performance.mjs';
import {createClient} from './client.mjs';
import {createLocal} from './local.mjs';
import {esc,filterPanel,performance,time,short} from './view.mjs';
import {projectWave,unknownWave,rankWaves,uniqueCandidates} from './wave.mjs';
import {createWatch} from './watch.mjs';
import {compactCard,filterRadar,FILTERS,forensicInspect,historicalInspect} from './presentation.mjs';
import {projectSupply,woflReference} from './supply.mjs';
import {trackingView,recordCheck} from './tracking.mjs';
import {demoWave} from './wave-fixtures.mjs';
import {demoScan,demoIntel,demoFees,demoPerformance,DEMO_TIME} from './fixtures.mjs';
const $=s=>document.querySelector(s),root=$('#screen');
const offline=globalThis.SCOUT_OFFLINE===true||location.protocol==='file:';
const client=createClient({offline});
let storage=null;try{storage=localStorage;}catch{}
const local=createLocal(storage),demoLocal=createLocal();
const watch=createWatch(storage),demoWatch=createWatch();
const state={page:'radar',family:'radar-pilot-1',filters:{},sort:'earliest',scans:{},first:{},selected:null,detail:null,radarY:0,priorPage:'radar',
 mode:'public',loading:false,error:'',performance:null,horizon:'5m',lookup:'',watchOnly:false,waves:{},waveErrors:{},wavePending:new Set(),sortWave:true,radarFilter:'All',historical:false,checks:[],bPackets:{},bClock:null};
const cache=new Map(),disclosures={};
let controller=null,epoch=0,toastTimer;
const now=()=>state.mode==='synthetic'?(state.bClock||DEMO_TIME):Date.now();
const list=()=>state.mode==='synthetic'?demoLocal:local;
const watchStore=()=>state.mode==='synthetic'?demoWatch:watch;
const waveFor=mint=>state.waves[mint]?projectWave(state.waves[mint],mint,now(),{synthetic:state.mode==='synthetic'}):unknownWave(mint,state.waveErrors[mint]||'Wave evidence has not been collected.');
const all=()=>Object.values(state.scans).flatMap(s=>s.rows);
function toast(message){$('#toast').textContent=message;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').textContent='',4500);}
function cancel(){epoch++;controller?.abort();controller=null;state.loading=false;}
function header(){
 $('#demo-banner').hidden=state.mode!=='synthetic'&&!state.historical;
 $('#demo-banner').textContent=state.historical?'HISTORICAL ILLUSTRATION · NOT LIVE / NOT VERIFIED':'DEMO / SYNTHETIC · Not live data';
 $('#mode-label').textContent=state.mode==='synthetic'?'Offline fixtures':offline?'Offline review':'Private · manual reads';
 for(const b of document.querySelectorAll('[data-nav]'))b.setAttribute('aria-current',b.dataset.nav===state.page?'page':'false');
}
function rowButton(r){return '<div class="list-row"><button data-local-inspect="'+esc(r.mint)+'"><strong>'+esc(r.symbol||short(r.mint))+'</strong><small>'+esc(r.name||'Saved CA')+' · saved '+esc(time(r.at))+'</small></button></div>';}
function localPanel(){
 const s=list().state();
 return '<details><summary>Recently inspected · '+s.recent.length+'</summary>'+s.recent.map(rowButton).join('')+
 (state.mode==='synthetic'?'<p class="muted">Synthetic recent CAs stay in memory.</p>':'<label><input id="save-device" type="checkbox" '+(s.saved?'checked':'')+'> Save recent CAs on this device</label>')+
 '<button class="ghost" data-clear-local>Clear recent CAs</button></details>';
}
function renderRadar(){
 const scans=Object.values(state.scans),filtered=uniqueCandidates(selectRows(all(),state.filters,state.sort)),views=Object.fromEntries(filtered.map(r=>[r.mint,state.bPackets[r.mint]?{...waveFor(r.mint),state:adaptIntelligence(state.bPackets[r.mint],r.mint,now(),{synthetic:state.mode==='synthetic'}).state}:waveFor(r.mint)]));
 const ranked=state.sortWave?rankWaves(filtered,views,now()):filtered,rows=filterRadar(ranked,views,state.radarFilter);
 root.innerHTML='<div class="page-title"><h1 tabindex="-1">Radar</h1><button data-scan '+(state.loading?'disabled':'')+'>'+(state.loading?'Scanning…':'Scan now')+'</button></div>'+
 '<p class="status">'+(state.loading?'Reading available evidence…':scans.length?'Manual scan · '+time(Math.max(...scans.map(s=>s.asOf))):'What deserves a closer look?')+'</p>'+
 '<div class="radar-tabs" role="group" aria-label="Candidate filter">'+FILTERS.map(x=>'<button class="ghost" data-radar-filter="'+x+'" aria-pressed="'+(state.radarFilter===x)+'">'+x+'</button>').join('')+'</div>'+
 (state.error?'<p class="warning" role="alert">'+esc(state.error)+(scans.length?' Previous observations retained with original clocks.':'')+'</p>':'')+
 '<div id="cards">'+(rows.length?rows.map(r=>state.bPackets[r.mint]?intelligenceCard(r,adaptIntelligence(state.bPackets[r.mint],r.mint,now(),{synthetic:state.mode==='synthetic'})):compactCard(r,views[r.mint],now(),watchStore().state().rows.some(w=>w.mint===r.mint),state.mode==='synthetic')).join(''):
 '<div class="empty"><h2>'+(scans.length?(all().length?'No supported matches.':'Quiet is a result.'):'See the shift. Check the evidence.')+'</h2><p>'+
 (scans.length?(all().length?'No loaded candidate has evidence for this filter. Try All to see unclassified observations.':scans.every(s=>s.checked>0)?'Nothing qualified in the evaluated subset. No recommendation manufactured.':'Insufficient complete evidence to evaluate candidates.'):'Run a manual scan or inspect any token. No wallet needed.')+
 '</p><button class="ghost" data-nav="lookup">Paste a CA</button></div>')+'</div>'+
 '<details class="scan-options"><summary>Coverage &amp; scan settings</summary><p class="muted">Manual reads only. State then freshness is a display order, not predicted performance. At most five candidates receive a wave check; unchecked evidence remains unknown.</p>'+
 (scans.length?scans.map(s=>'<p>'+s.checked+'/'+s.universe+' evaluated · '+s.passed+' qualified · '+s.incomplete+' incomplete'+(s.partial?' · PARTIAL':'')+'</p>').join(''):'<p>No scan loaded.</p>')+
 '<label><input id="wave-sort" type="checkbox" '+(state.sortWave?'checked':'')+'> Group by wave state</label><label>Discovery source<select id="scan-family"><option value="radar-pilot-1" '+(state.family==='radar-pilot-1'?'selected':'')+'>Shortlist V1</option><option value="radar-discovery-2" '+(state.family==='radar-discovery-2'?'selected':'')+'>Discovery V2</option></select></label>'+
 filterPanel(state,[...new Set(all().map(x=>x.venue))])+'</details>'+localPanel();
}
function renderLookup(){
 if(state.historical==='DIDI'){root.innerHTML=didiHistorical();return;}
 if(state.historical){root.innerHTML='<div class="detail-body">'+historicalInspect(woflReference())+'</div>';return;}
 if(state.selected){
  const d=state.detail||{};
  root.innerHTML='<div class="detail-body">'+forensicInspect(state.selected,{...d,loading:state.loading,now:now(),synthetic:state.mode==='synthetic',watched:watchStore().state().rows.some(r=>r.mint===state.selected.mint)},waveFor(state.selected.mint),projectSupply(d.supply,state.selected.mint,now(),{synthetic:state.mode==='synthetic'}))+'</div>';
  if(state.bPackets[state.selected.mint])root.querySelector('.supply').outerHTML=intelligenceBrief(adaptIntelligence(state.bPackets[state.selected.mint],state.selected.mint,now(),{synthetic:state.mode==='synthetic'}));
 }else{
  root.innerHTML='<div class="page-title"><div><h1 tabindex="-1">Inspect</h1></div></div>'+
   '<p class="muted">Any Solana CA. No discovery minimum. No wallet connection.</p><form class="lookup-form" id="lookup-form"><label for="mint-input">Solana token contract address</label><input id="mint-input" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Paste a token CA" value="'+esc(state.lookup)+'" aria-describedby="lookup-help"><div class="lookup-actions"><button>Check token</button><button type="button" class="ghost" data-paste>Paste</button></div><p id="lookup-help" class="muted">CA or supported Pump.fun coin link. A shared link fills this field; it never auto-queries.</p><p id="lookup-error" role="alert"></p></form>'+testCases()+localPanel();
 }
}
function testCases(){
 const cases=[['ST','D69K7CpWYCd3WxPsygBPBP9HoNdssAiEb2SRTWARfpcV'],['CIV','C1VDzq69QYzNvzbDipsA4ofCeFbenXarbnT6thgW7siP'],['Nemotron','Dq6yzGfuSub6K3adMhRB375AzFgyRZo31U95b3uiPtJ3'],['Freenet','4fLuSiBTiMsJRmYqnY5sGuVsaDR7UwRt3cZTur4npump']];
 return '<details><summary>Named live-test inputs · not results</summary><p>No current result is supplied. These buttons only fill the address.</p>'+cases.map(([name,mint])=>'<button class="ghost" data-prefill="'+mint+'">'+name+'</button>').join(' ')+'</details>';
}
function renderPerformance(){
 root.innerHTML='<div class="page-title"><div><p class="eyebrow">OBSERVE. THEN EVALUATE.</p><h1 tabindex="-1">Performance</h1></div></div>'+performance(state.performance,state.horizon)+
 '<details><summary>Load a local report</summary><label for="report-file">B’s V2 / V1 report or existing browser export · JSON<input type="file" id="report-file" accept=".json,application/json"></label><p class="muted">Read only in this tab, maximum 1 MiB. Not uploaded or persisted. Browser cohorts remain separate. B V2 is pinned to #314. Service tokens are never accepted here; owner-authenticated proxy integration remains pending.</p><p id="report-error" role="alert"></p><button class="ghost" data-clear-report>Clear report</button></details>';
}
function render(){
 const active=document.activeElement,owned=root.contains(active);
 const focus=owned?{id:active.id,tag:active.tagName,text:active.tagName==='SUMMARY'?active.textContent:null,data:Object.entries(active.dataset||{})}:null;
 const opened=[...root.querySelectorAll('details[open]')].map(d=>d.querySelector('summary')?.textContent);
 if(root.dataset.page)disclosures[root.dataset.page]=opened;
 const reopen=root.dataset.page===state.page?opened:(disclosures[state.page]||[]);
 if(state.detail?.wallet?.updatedAt&&!fresh(state.detail.wallet.updatedAt,now())){
  state.detail.wallet.status='STALE';for(const x of state.detail.wallet.facts||[])if(x.value!==null)x.status='STALE';
 }
 if(state.detail?.fees&&!fresh(state.detail.fees.fetched,now()))state.detail.fees.state='STALE';
 header();if(state.page==='radar')renderRadar();else if(state.page==='lookup')renderLookup();else if(state.page==='watchlist')root.innerHTML=trackingView(watchStore(),state.checks,now(),state.mode==='synthetic',new Set(all().map(r=>r.mint)),state.performance,state.performanceSource);else renderPerformance();
 root.dataset.page=state.page;
 for(const d of root.querySelectorAll('details'))if(reopen.includes(d.querySelector('summary')?.textContent))d.open=true;
 if(focus){
  const next=[...root.querySelectorAll('button,input,select,summary,a')].find(n=>
   focus.id?n.id===focus.id:focus.tag===n.tagName&&(focus.text?n.textContent===focus.text:focus.data.length&&focus.data.every(([k,v])=>n.dataset[k]===v)));
  next?.focus({preventScroll:true});
 }
}
function go(page,{preserve=false}={}){
 if(state.page==='radar')state.radarY=scrollY;
 cancel();state.historical=false;state.page=page;if(page==='lookup'&&!preserve){state.selected=null;state.detail=null;}
 render();history.replaceState(null,'','#'+page);
 const navigationEpoch=epoch;
 requestAnimationFrame(()=>{if(epoch!==navigationEpoch||state.page!==page||root.contains(document.activeElement)&&document.activeElement?.matches('input,select,button,a,summary'))return;if(page==='radar')scrollTo(0,state.radarY);else{scrollTo(0,0);root.querySelector('h1,button')?.focus({preventScroll:true});}});
}
function putScan(raw){
 const scan=normalizeScan(raw,state.first,state.mode);
 for(const r of scan.rows)state.first[r.family+':'+r.mint]??=r.firstSeen;
 state.scans[scan.family]=scan;state.family=scan.family;
}
async function scan(){
 cancel();state.error='';state.loading=true;render();
 const ticket=epoch,ctrl=controller=new AbortController();
 try{
  await client.idle(ctrl.signal);if(ticket!==epoch)return;
  const r=state.mode==='synthetic'?demoScan():await client.get(state.family==='radar-pilot-1'?'radar':'discover',null,ctrl.signal);
  if(ticket!==epoch)return;putScan(r);render();
  const queue=state.scans[r.version].rows.slice(0,5);
  async function enrich(){while(queue.length&&ticket===epoch){
   const row=queue.shift();
   try{const packet=state.mode==='synthetic'?demoWave(row.mint):await client.get('wave',row.mint,ctrl.signal);
    if(ticket!==epoch)return;if(packet?.version==='wave-intelligence/2')state.bPackets[row.mint]=packet;else if(packet?.intelligence?.version==='wave-intelligence/2')state.bPackets[row.mint]=packet.intelligence;state.waves[row.mint]=packet;delete state.waveErrors[row.mint];
   }catch(e){if(ticket===epoch){delete state.waves[row.mint];state.waveErrors[row.mint]=e.message;}}
   if(ticket===epoch){watchStore().observe(row.mint,checkpoint(row));const y=scrollY;render();scrollTo(0,y);}
  }}
  await Promise.all([enrich(),enrich()]);
 }catch(e){if(ticket===epoch)state.error=e.message;}
 finally{if(ticket===epoch){state.loading=false;render();}}
}
function remember(r){list().inspect({mint:r.mint,name:r.name,symbol:r.symbol,at:r.observedAt||now()});}
async function inspect(mint){
 state.historical=false;
 if(!isMint(mint)){toast('Check the exact Solana mint.');return;}
 if(state.mode==='synthetic'&&!demoScan().matches.some(r=>r.mint===mint)){toast('Exit examples before investigating a real CA. No request was made.');return;}
 if(state.page==='radar'){state.radarY=scrollY;state.priorPage='radar';}else if(state.page==='watchlist')state.priorPage='watchlist';else if(!state.selected)state.priorPage='lookup';
 const saved=watchStore().state().rows.find(r=>r.mint===mint);
 const row=all().find(r=>r.mint===mint)||{mint,name:saved?.name||'Token investigation',symbol:saved?.symbol||short(mint),ageMs:null,marketCap:null,liquidity:null,change5m:null,pace:null,observedAt:null};
 const old=cache.get(state.mode+':'+mint);
 cancel();const ticket=epoch,ctrl=controller=new AbortController();
 state.selected=row;state.page='lookup';state.detail={wallet:walletView(null,mint),fees:null,errors:{}};state.loading=true;
 remember(row);render();scrollTo(0,0);root.querySelector('[data-back]')?.focus({preventScroll:true});
 history.replaceState(null,'','#lookup='+mint);
 if(state.mode==='synthetic'){
  const raw=demoIntel(mint);
  state.waves[mint]=demoWave(mint,mint===demoScan().matches[1].mint?'DISTRIBUTING':'REAWAKENING');
  state.detail={wallet:walletView(raw,mint,old?.intel,DEMO_TIME),fees:feeView(demoFees(mint),mint,null,DEMO_TIME),market:{...row,fetched:DEMO_TIME},errors:{}};
  cache.set('synthetic:'+mint,{intel:raw});state.loading=false;saveObservation();render();return;
 }
 const errors={},out={};state.detail.errors=errors;
 async function read(route){
  try{const value=await client.get(route,mint,ctrl.signal);if(ticket!==epoch)return;out[route]=value;
   if(route==='wave'){if(value?.version==='wave-intelligence/2')state.bPackets[mint]=value;else if(value?.intelligence?.version==='wave-intelligence/2')state.bPackets[mint]=value.intelligence;state.waves[mint]=value;delete state.waveErrors[mint];}
   else if(route==='intel')state.detail.wallet=walletView(value,mint,old?.intel,now());
   else if(route==='lookup')state.detail.fees=feeView(value,mint,null,now());
   else if(route==='market'){state.detail.market=value;state.selected={...state.selected,name:clean(value.name)||row.name,symbol:clean(value.symbol,32)||row.symbol};}
   else state.detail.profile=value;
  }catch(e){if(ticket===epoch){errors[route]=e.message;if(route==='wave'){delete state.waves[mint];state.waveErrors[mint]=e.message;}}}
  if(ticket===epoch){const y=scrollY;render();scrollTo(0,y);}
 }
 try{await client.idle(ctrl.signal);}catch(e){if(ticket===epoch){errors.transport=e.message;state.loading=false;render();}return;}
 if(ticket!==epoch)return;
 const queue=['market','wave','intel','lookup','profile'];
 async function lane(){while(queue.length&&ticket===epoch)await read(queue.shift());}
 await Promise.all([lane(),lane()]);
 if(ticket!==epoch)return;
 if(out.intel){cache.set('public:'+mint,{intel:out.intel});if(cache.size>30)cache.delete(cache.keys().next().value);}
 state.loading=false;remember(state.selected);saveObservation();const y=scrollY;render();scrollTo(0,y);
}
function checkpoint(r,market=null){
 const w=waveFor(r.mint),at=market?.fetched??r.observedAt;
 if(!Number.isSafeInteger(at)||at<=0)return null;
 return {at,pool:market?.pair??r.pair??null,marketCap:market?.marketCap??r.marketCap??null,liquidity:market?.liquidity??r.liquidity??null,state:w.state,waveAt:w.asOf};
}
function saveObservation(){
 if(!state.selected)return;
 state.checks=recordCheck(state.checks,state.selected.mint,state.detail?.market,now());watchStore().updateIdentity(state.selected);
 watchStore().observe(state.selected.mint,checkpoint(state.selected,state.detail?.market));
}
async function copy(text){try{await navigator.clipboard.writeText(text);toast('Copied.');}catch{toast('Copy unavailable. The exact CA is in the evidence disclosure.');}}
document.addEventListener('click',async e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.hasAttribute('data-b-example')){cancel();state.mode='synthetic';state.scans={};state.first={};state.waves={};state.checks=[];state.performance=null;state.performanceSource=null;state.bClock=bExample.observedAt;state.historical=false;state.bPackets={[bExample.mint]:bExample};state.page='lookup';state.selected={mint:bExample.mint,symbol:'B DEMO',name:'Actual B engine · synthetic',marketCap:null,liquidity:null,ageMs:null};state.detail={};render();scrollTo(0,0);return;}
 if(b.hasAttribute('data-didi')){cancel();state.historical='DIDI';state.page='lookup';render();scrollTo(0,0);return;}
 if(b.hasAttribute('data-wofl')){cancel();state.historical=true;state.page='lookup';render();scrollTo(0,0);root.querySelector('h1')?.focus({preventScroll:true});return;}
 if(b.hasAttribute('data-exit-historical')){state.historical=false;go('lookup');return;}
 if(b.dataset.radarFilter){state.radarFilter=b.dataset.radarFilter;render();return;}
 if(b.dataset.nav){go(b.dataset.nav);return;}
 if(b.hasAttribute('data-scan'))return scan();
 if(b.dataset.inspect||b.dataset.localInspect)return inspect(b.dataset.inspect||b.dataset.localInspect);
 if(b.hasAttribute('data-back')){state.selected=null;state.detail=null;go(state.priorPage);return;}
 if(b.hasAttribute('data-refresh-detail'))return inspect(state.selected.mint,{refresh:true});
 if(b.dataset.copy)return copy(b.dataset.copy);
 if(b.dataset.share){if(offline||state.mode==='synthetic')return toast('Offline/synthetic view: no shareable live lookup link.');return copy(location.origin+location.pathname+'#lookup='+b.dataset.share);}
 if(b.dataset.watch){
  const r=all().find(x=>x.mint===b.dataset.watch)||state.selected;
  if(!r)return;
  try{const s=watchStore();if(s.state().rows.some(x=>x.mint===r.mint)){s.remove(r.mint);toast('Removed from V4 watchlist.');}else{s.add({...r,addedAt:now()},checkpoint(r,state.selected?.mint===r.mint?state.detail?.market:null));toast(state.mode==='synthetic'?'Synthetic watch saved in memory.':s.state().persistent?'Saved on this device. Refresh manually.':'Saved in this session.');}const y=scrollY;render();scrollTo(0,y);}catch(e){toast(e.message);}return;
 }
 if(b.dataset.removeWatch){watchStore().remove(b.dataset.removeWatch);render();return;}
 if(b.hasAttribute('data-clear-watch')){watchStore().clear();render();toast('V4 watchlist cleared.');return;}
 if(b.dataset.prefill){$('#mint-input').value=b.dataset.prefill;$('#mint-input').focus();return;}
 if(b.hasAttribute('data-paste')){try{$('#mint-input').value=await navigator.clipboard.readText();$('#mint-input').focus();}catch{toast('Clipboard permission unavailable. Touch and hold the CA field to paste.');$('#mint-input').focus();}return;}
 if(b.hasAttribute('data-clear-local')){list().clear();render();toast('Recent CAs cleared. V4 watchlist unchanged.');return;}
 if(b.hasAttribute('data-clear-report')){state.performance=null;state.performanceSource=null;render();return;}
 if(b.hasAttribute('data-reset-filters')){state.filters={};state.sort='earliest';render();return;}
 if(b.hasAttribute('data-demo')){
  cancel();state.bPackets={};state.bClock=null;state.historical=false;state.checks=[];state.radarFilter='All';state.mode='synthetic';state.scans={};state.first={};state.selected=null;state.detail=null;state.waves={};state.waveErrors={};state.performance=adaptWorkerReport(demoPerformance(),{synthetic:true});state.page='radar';state.filters={};state.error='';putScan(demoScan());for(const [i,r]of all().entries())state.waves[r.mint]=demoWave(r.mint,i?'DISTRIBUTING':'REAWAKENING');render();scrollTo(0,0);return;
 }
 if(b.hasAttribute('data-demo-quiet')){if(state.mode!=='synthetic')return;putScan(demoScan(true));state.page='radar';render();return;}
 if(b.hasAttribute('data-exit-demo')){cancel();state.bPackets={};state.bClock=null;state.historical=false;state.checks=[];state.radarFilter='All';state.performanceSource=null;state.waves={};state.waveErrors={};state.mode='public';state.scans={};state.first={};state.selected=null;state.detail=null;state.performance=null;state.error='';state.filters={};state.sort='earliest';state.family='radar-pilot-1';state.page='radar';render();return;}
});
root.addEventListener('submit',e=>{
 e.preventDefault();
 if(e.target.id==='lookup-form'){
  const mint=parseMintInput($('#mint-input').value);state.lookup=$('#mint-input').value;
  if(!mint){$('#lookup-error').textContent='Enter a complete Solana token CA or supported Pump.fun coin link.';$('#mint-input').setAttribute('aria-invalid','true');$('#mint-input').focus();return;}
  document.activeElement?.blur();inspect(mint);
 }
 if(e.target.id==='filter-form'){
  const values=Object.fromEntries(new FormData(e.target).entries());
  try{selectRows(all(),values,values.sort);state.filters=values;state.sort=values.sort;render();}
  catch(err){$('#filter-error').textContent=err.message;}
 }
});
root.addEventListener('change',async e=>{
 if(e.target.id==='wave-sort'){state.sortWave=e.target.checked;render();return;}
 if(e.target.id==='scan-family')state.family=e.target.value;
 if(e.target.id==='save-device'){local.enable(e.target.checked);toast(local.state().error||(e.target.checked?'Recent CAs saved locally.':'Recent CAs in this session only.'));return;}
 if(e.target.id==='performance-family'){state.performance=performanceImport(state.performanceSource,{family:e.target.value});render();$('#performance-family')?.focus();return;}
 if(e.target.id==='horizon'){state.horizon=e.target.value;render();$('#horizon')?.focus();return;}
 if(e.target.id==='report-file'){
  const file=e.target.files?.[0];if(!file)return;
  if(state.mode==='synthetic'){$('#report-error').textContent='Exit synthetic examples before importing a real report.';return;}
  const ticket=epoch;
  try{if(file.size>1048576)throw Error('Report exceeds 1 MiB.');const data=JSON.parse(await file.text());if(ticket!==epoch||state.mode==='synthetic')return;state.performance=performanceImport(data);state.performanceSource=data;render();}
  catch(err){$('#report-error').textContent=err.message;}
 }
});
document.addEventListener('focusin',e=>{if(e.target.matches('input,select'))document.body.classList.add('typing');});
document.addEventListener('focusout',()=>setTimeout(()=>{if(!document.activeElement?.matches('input,select'))document.body.classList.remove('typing');},0));
document.addEventListener('visibilitychange',()=>{if(document.hidden)cancel();else {if(state.page==='lookup'&&state.detail){if(state.detail.wallet&&state.detail.wallet.updatedAt&&!fresh(state.detail.wallet.updatedAt,now()))state.detail.wallet.status='STALE';}render();}});
// Clocks may become stale while reading; no requests and no DOM replacement while typing.
setInterval(()=>{if(!document.hidden&&!document.activeElement?.matches('input,select')&&!state.loading)render();},30000);
const fragment=location.hash.slice(1);
if(fragment.startsWith('lookup=')){state.page='lookup';const mint=fragment.slice(7);state.lookup=isMint(mint)?mint:'';}
else if(['radar','lookup','watchlist','performance'].includes(fragment))state.page=fragment;
else if(fragment==='inspect')state.page='lookup';else if(fragment==='tracking')state.page='watchlist';
render();

root.addEventListener('error',e=>{if(e.target.tagName==='IMG'){const avatar=e.target.parentElement;avatar.textContent=avatar.closest('.token-id')?.querySelector('strong')?.textContent?.slice(0,1)||'◇';}},true);
