
import {normalizeScan,selectRows,isMint,parseMintInput,fresh,clean} from './model.mjs';
import {walletView} from './wallet.mjs';
import {feeView} from './fees.mjs';
import {adaptWorkerReport,performanceImport} from './performance.mjs';
import {createClient} from './client.mjs';
import {createLocal} from './local.mjs';
import {esc,card,filterPanel,detail,performance,time,short,ago} from './view.mjs';
import {demoScan,demoIntel,demoFees,demoPerformance,DEMO_TIME} from './fixtures.mjs';
const $=s=>document.querySelector(s),root=$('#screen');
const offline=globalThis.SCOUT_OFFLINE===true||location.protocol==='file:';
const client=createClient({offline});
let storage=null;try{storage=localStorage;}catch{}
const local=createLocal(storage),demoLocal=createLocal();
const state={page:'radar',family:'radar-pilot-1',filters:{},sort:'earliest',scans:{},first:{},selected:null,detail:null,radarY:0,priorPage:'radar',
 mode:'public',loading:false,error:'',performance:null,horizon:'5m',lookup:'',watchOnly:false};
const cache=new Map(),disclosures={};
let controller=null,epoch=0,toastTimer;
const now=()=>state.mode==='synthetic'?DEMO_TIME:Date.now();
const list=()=>state.mode==='synthetic'?demoLocal:local;
const all=()=>Object.values(state.scans).flatMap(s=>s.rows);
function toast(message){$('#toast').textContent=message;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').textContent='',4500);}
function cancel(){epoch++;controller?.abort();controller=null;state.loading=false;}
function header(){
 $('#demo-banner').hidden=state.mode!=='synthetic';
 $('#mode-label').textContent=state.mode==='synthetic'?'Offline fixtures':offline?'Offline review':'Private · manual reads';
 for(const b of document.querySelectorAll('[data-nav]'))b.setAttribute('aria-current',b.dataset.nav===state.page?'page':'false');
}
function rowButton(r){return '<div class="list-row"><button data-local-inspect="'+esc(r.mint)+'"><strong>'+esc(r.symbol||short(r.mint))+'</strong><small>'+esc(r.name||'Saved CA')+' · saved '+esc(time(r.at))+'</small></button></div>';}
function localPanel(){
 const s=list().state();
 return '<details><summary>Watchlist · '+s.watch.length+' / Recent · '+s.recent.length+'</summary>'+
 (s.watch.length?s.watch.map(r=>rowButton(r)+(all().some(x=>x.mint===r.mint)?'':'<p class="unknown">Not in loaded Radar results. Last saved observation retained; current status unknown.</p>')).join(''):'<p class="muted">No watched tokens yet.</p>')+
 '<h3>Recently inspected</h3>'+s.recent.map(rowButton).join('')+
 (state.mode==='synthetic'?'<p class="muted">Synthetic watch and recent lists stay in memory, separate from real entries.</p>':'<label><input id="save-device" type="checkbox" '+(s.saved?'checked':'')+'> Save watchlist and recent CAs on this device</label><p class="muted">Only names, CAs and saved times. No wallet records, tracking or hosted writes.</p>')+
 (s.error?'<p class="warning">'+esc(s.error)+'</p>':'')+'<button class="ghost" data-clear-local>Clear this list</button></details>';
}
function renderRadar(){
 const scans=Object.values(state.scans),rows=selectRows(all(),state.filters,state.sort);
 root.innerHTML='<div class="page-title"><div><h1 tabindex="-1">Radar</h1></div><button data-scan '+(state.loading?'disabled':'')+'>'+(state.loading?'Scanning…':'Scan now')+'</button></div>'+
 '<p class="status">'+(state.loading?'One bounded scan. No automatic retries.':scans.length?scans.map(s=>(fresh(s.asOf,now())?'Observed':'Stale')+' '+time(s.asOf)).join(' · '):'No scan loaded · manual reads only')+'</p>'+
 '<div class="scan-controls"><select id="scan-family" aria-label="Discovery source"><option value="radar-pilot-1" '+(state.family==='radar-pilot-1'?'selected':'')+'>Shortlist V1</option><option value="radar-discovery-2" '+(state.family==='radar-discovery-2'?'selected':'')+'>Discovery V2</option></select></div>'+
 (state.error?'<p class="warning" role="alert">'+esc(state.error)+(scans.length?' Last results retained with original clocks.':'')+'</p>':'')+

 filterPanel(state,[...new Set(all().map(x=>x.venue))])+
 '<div id="cards">'+(rows.length?rows.map(r=>card(r,now(),list().state().watch.some(w=>w.mint===r.mint),state.mode==='synthetic')).join(''):
 '<div class="empty"><h2>'+(scans.length?'Quiet is a result.':'What’s waking up?')+'</h2><p>'+(scans.length?(all().length?'No loaded candidates match these filters.':scans.every(s=>s.checked>0)?'Nothing qualified in the evaluated subset. No recommendation manufactured.':'Insufficient complete evidence to evaluate candidates.'):'Run a scan or paste a CA in Lookup. No wallet needed.')+'</p></div>')+'</div>'+ (scans.length?'<details class="coverage"><summary>'+scans.map(s=>s.checked+'/'+s.universe+' evaluated · '+s.passed+' qualified'+(s.partial?' · PARTIAL':'')).join(' / ')+'</summary>'+scans.map(s=>'<p>'+esc(s.family)+' · '+s.screened+' in range · '+s.incomplete+' incomplete · '+s.rows.length+' returned of '+s.passed+' passing. Independent source times; not market-wide coverage.</p>').join('')+'</details>':'') +localPanel()+
 '<p class="muted">Research signals, not recommendations. No background monitoring.</p>';
}
function renderLookup(){
 if(state.selected){
  const d=state.detail||{};
  root.innerHTML='<div class="detail-body">'+detail(state.selected,{...d,loading:state.loading,now:now(),synthetic:state.mode==='synthetic'})+'</div>';
 }else{
  root.innerHTML='<div class="page-title"><div><p class="eyebrow">FOLLOW THE EVIDENCE</p><h1 tabindex="-1">Lookup</h1></div></div>'+
   '<p class="muted">One CA. Four questions. No wallet connection.</p><form class="lookup-form" id="lookup-form"><label for="mint-input">Solana token contract address</label><input id="mint-input" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Paste a token CA" value="'+esc(state.lookup)+'" aria-describedby="lookup-help"><div class="lookup-actions"><button>Check token</button><button type="button" class="ghost" data-paste>Paste</button></div><p id="lookup-help" class="muted">CA or supported Pump.fun coin link. A shared link fills this field; it never auto-queries.</p><p id="lookup-error" role="alert"></p></form>'+localPanel();
 }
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
 header();if(state.page==='radar')renderRadar();else if(state.page==='lookup')renderLookup();else renderPerformance();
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
 cancel();state.page=page;if(page==='lookup'&&!preserve){state.selected=null;state.detail=null;}
 render();history.replaceState(null,'','#'+page);
 requestAnimationFrame(()=>{if(page==='radar')scrollTo(0,state.radarY);else{scrollTo(0,0);root.querySelector('h1,button')?.focus({preventScroll:true});}});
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
  const r=state.mode==='synthetic'?demoScan():await client.get(state.family==='radar-pilot-1'?'radar':'discover',null,ctrl.signal);
  if(ticket!==epoch)return;putScan(r);
 }catch(e){if(ticket===epoch)state.error=e.message;}
 finally{if(ticket===epoch){state.loading=false;render();}}
}
function remember(r){list().inspect({mint:r.mint,name:r.name,symbol:r.symbol,at:r.observedAt||now()});}
async function inspect(mint,{refresh=false}={}){
 if(!isMint(mint)){toast('Check the exact Solana mint.');return;}
 if(state.page==='radar'){state.radarY=scrollY;state.priorPage='radar';}else if(!state.selected)state.priorPage='lookup';
 const row=all().find(r=>r.mint===mint)||{mint,name:'Token lookup',symbol:short(mint),ageMs:null,marketCap:null,liquidity:null,change5m:null,pace:null,observedAt:null};
 const old=cache.get(state.mode+':'+mint);
 cancel();const ticket=epoch,ctrl=controller=new AbortController();
 state.selected=row;state.page='lookup';state.detail={wallet:walletView(null,mint),fees:null,errors:{}};state.loading=true;
 remember(row);render();scrollTo(0,0);root.querySelector('[data-back]')?.focus({preventScroll:true});
 history.replaceState(null,'','#lookup='+mint);
 if(state.mode==='synthetic'){
  const raw=demoIntel(mint);
  state.detail={wallet:walletView(raw,mint,old?.intel,DEMO_TIME),fees:feeView(demoFees(mint),mint,null,DEMO_TIME),market:{...row,fetched:DEMO_TIME},errors:{}};
  cache.set('synthetic:'+mint,{intel:raw});state.loading=false;render();return;
 }
 const errors={},out={};state.detail.errors=errors;
 async function read(route){
  try{const value=await client.get(route,mint,ctrl.signal);if(ticket!==epoch)return;out[route]=value;
   if(route==='intel')state.detail.wallet=walletView(value,mint,old?.intel,now());
   else if(route==='lookup')state.detail.fees=feeView(value,mint,null,now());
   else if(route==='market'){state.detail.market=value;state.selected={...state.selected,name:clean(value.name)||row.name,symbol:clean(value.symbol,32)||row.symbol};}
   else state.detail.profile=value;
  }catch(e){if(ticket===epoch)errors[route]=e.message;}
  if(ticket===epoch){const y=scrollY;render();scrollTo(0,y);}
 }
 await Promise.all([read('market'),read('intel')]);
 if(ticket!==epoch)return;
 await Promise.all([read('lookup'),read('profile')]);
 if(ticket!==epoch)return;
 if(out.intel){cache.set('public:'+mint,{intel:out.intel});if(cache.size>30)cache.delete(cache.keys().next().value);}
 state.loading=false;remember(state.selected);const y=scrollY;render();scrollTo(0,y);
}
async function copy(text){try{await navigator.clipboard.writeText(text);toast('Copied.');}catch{toast('Copy unavailable. The exact CA is in the evidence disclosure.');}}
document.addEventListener('click',async e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.dataset.nav){go(b.dataset.nav);return;}
 if(b.hasAttribute('data-scan'))return scan();
 if(b.dataset.inspect||b.dataset.localInspect)return inspect(b.dataset.inspect||b.dataset.localInspect);
 if(b.hasAttribute('data-back')){state.selected=null;state.detail=null;go(state.priorPage);return;}
 if(b.hasAttribute('data-refresh-detail'))return inspect(state.selected.mint,{refresh:true});
 if(b.dataset.copy)return copy(b.dataset.copy);
 if(b.dataset.share){if(offline||state.mode==='synthetic')return toast('Offline/synthetic view: no shareable live lookup link.');return copy(location.origin+location.pathname+'#lookup='+b.dataset.share);}
 if(b.dataset.watch){
  const r=all().find(x=>x.mint===b.dataset.watch)||state.selected;
  if(!r)return;try{list().toggle({...r,at:r.observedAt||now()});toast(list().state().watch.some(x=>x.mint===r.mint)?'Added to local watchlist.':'Removed from watchlist.');if(state.page==='radar'){const y=scrollY;render();scrollTo(0,y);}}catch(err){toast(err.message);}return;
 }
 if(b.hasAttribute('data-paste')){try{$('#mint-input').value=await navigator.clipboard.readText();$('#mint-input').focus();}catch{toast('Clipboard permission unavailable. Touch and hold the CA field to paste.');$('#mint-input').focus();}return;}
 if(b.hasAttribute('data-clear-local')){list().clear();render();toast('Watchlist and recent CAs cleared.');return;}
 if(b.hasAttribute('data-clear-report')){state.performance=null;state.performanceSource=null;render();return;}
 if(b.hasAttribute('data-reset-filters')){state.filters={};state.sort='earliest';render();return;}
 if(b.hasAttribute('data-demo')){
  cancel();state.mode='synthetic';state.scans={};state.first={};state.selected=null;state.detail=null;state.performance=adaptWorkerReport(demoPerformance(),{synthetic:true});state.page='radar';state.filters={};state.error='';putScan(demoScan());render();scrollTo(0,0);return;
 }
 if(b.hasAttribute('data-demo-quiet')){if(state.mode!=='synthetic')return;putScan(demoScan(true));state.page='radar';render();return;}
 if(b.hasAttribute('data-exit-demo')){cancel();state.mode='public';state.scans={};state.first={};state.selected=null;state.detail=null;state.performance=null;state.error='';state.filters={};state.sort='earliest';state.family='radar-pilot-1';state.page='radar';render();return;}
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
 if(e.target.id==='scan-family')state.family=e.target.value;
 if(e.target.id==='save-device'){local.enable(e.target.checked);toast(local.state().error||(e.target.checked?'Saved locally on this device.':'Session-only mode.'));return;}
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
else if(['radar','lookup','performance'].includes(fragment))state.page=fragment;
render();

root.addEventListener('error',e=>{if(e.target.tagName==='IMG'){const avatar=e.target.parentElement;avatar.textContent=avatar.closest('.token-id')?.querySelector('strong')?.textContent?.slice(0,1)||'◇';}},true);
