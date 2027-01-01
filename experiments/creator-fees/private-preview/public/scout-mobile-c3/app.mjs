import {genesisTrackingState} from './genesis-model.mjs';

import {createClient} from '../scout-forensics/client.mjs';
import {parseMintInput,isMint,normalizeScan} from '../scout-forensics/model.mjs';
import {esc} from '../scout-forensics/view.mjs';
import {walletView} from '../scout-forensics/wallet.mjs';
import {feeView} from '../scout-forensics/fees.mjs';
import {marketRow,shortlist} from './adapter.mjs';
import {readPublicReport} from './quick-tracking.mjs';
import {quickCard} from './quick-view.mjs';
import {trackingContent} from './tracking-view.mjs';
import {createPrivateChecks,trackingLabel,radarPreference} from './private-checks.mjs';
import {newPairsPort} from './private-port.mjs';
import {privatePort} from './genesis-port.mjs';
import {createGenesisSession} from './genesis-session.mjs';
import {genesisTracking} from './genesis-view.mjs';

import {readNewPairsReport,newPairItem} from './new-pairs-adapter.mjs';
import {demoCheck,demoReport,QUICK_DEMO_TIME} from './quick-fixtures.mjs';
const $=s=>document.querySelector(s),offline=globalThis.SCOUT_OFFLINE===true||location.protocol==='file:';
let storage=null;try{storage=localStorage;}catch{/* browser privacy mode */}
const preference=radarPreference(storage),client=createClient({offline});
const state={tab:'check',family:preference.read(),item:null,radar:[],kind:'initial',coverage:'No scan yet.',busy:false,synthetic:false,demoAt:QUICK_DEMO_TIME,cohort:'private',filter:{sort:'newest'},reports:{real:null,synthetic:null},newReports:{real:null,synthetic:null}};
let epoch=0,ctrl=null,debounce=null,composing=false,lastMint=null,lastAttempt=0,toastTimer;
const now=()=>state.synthetic?state.demoAt:Date.now(),key=()=>state.synthetic?'synthetic':'real';
let ready=false;
const session=createGenesisSession({port:offline?null:privatePort,changed:()=>{if(ready){applyPrivate();render();}}});
const checks=createPrivateChecks({port:offline?null:privatePort,changed:()=>{if(ready)render();}});
function applyPrivate(){
 if(state.synthetic||!state.item)return;
 const ack=checks.get(state.item.checkId)?.ack,id=ack?.receiptId||state.item.genesis?.row.id;
 const detail=session.state.details[id];
 if(detail?.row.mint===state.item.mint)state.item={...state.item,genesis:detail};
}
async function refreshPrivate(performance=false){
 const ack=checks.get(state.item?.checkId)?.ack;
 await session.refresh({id:state.tab==='check'?(ack?.receiptId||state.item?.genesis?.row.id):null,mint:state.tab==='check'?state.item?.mint:null,performance});
}
function changeMode(synthetic){if(state.synthetic!==synthetic){state.item=null;state.radar=[];}state.synthetic=synthetic;}
const placeholder=mint=>({mint,row:{mint,name:'Token investigation',symbol:'TOKEN',marketCap:null,liquidity:null,observedAt:null},errors:{}});
function cancel(){epoch++;ctrl?.abort();ctrl=null;clearTimeout(debounce);session.cancel();state.busy=false;}
function toast(text){$('#toast').textContent=text;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').textContent='',4000);}
function paint(node,html){
 const scroll=scrollY,active=document.activeElement,focus=active?.closest('summary')?.parentElement.dataset.key;
 const action=node.contains(active)&&active?.matches('button,a')?{tag:active.tagName,copy:active.dataset.copy,inspect:active.dataset.inspect,retry:active.dataset.retry,genesis:active.dataset.genesis,more:active.hasAttribute('data-more-checks'),href:active.getAttribute('href')}:null;
 const open=[...node.querySelectorAll('details[open]')].map(d=>d.dataset.key);node.innerHTML=html;
 for(const d of node.querySelectorAll('details'))if(open.includes(d.dataset.key)&&d.dataset.key)d.open=true;
 if(focus)node.querySelector('[data-key="'+focus+'"]>summary')?.focus({preventScroll:true});
 if(action)[...node.querySelectorAll('button,a')].find(n=>n.tagName===action.tag&&n.dataset.copy===action.copy&&n.dataset.inspect===action.inspect&&n.dataset.retry===action.retry&&n.dataset.genesis===action.genesis&&n.hasAttribute('data-more-checks')===action.more&&n.getAttribute('href')===action.href)?.focus({preventScroll:true});
 scrollTo(0,scroll);
}
function newItems(){const r=state.newReports[key()];return r?r.rows.filter(x=>x.state!=='IGNORE').slice(0,5).map(d=>newPairItem(d,r)):[];}
function render(){
 $('.skip').href='#'+state.tab+'-panel';$('#demo-banner').hidden=!(state.synthetic||Object.values(session.state.details).some(d=>d.row.initial?.synthetic||d.row.checkpoints.some(c=>c.evidence?.synthetic)));
 $('#mode').textContent=state.synthetic?'Offline fixture':offline?'Offline review':'Private · read-only';
 for(const tab of document.querySelectorAll('[role=tab]')){const selected=tab.dataset.tab===state.tab;tab.setAttribute('aria-selected',String(selected));tab.tabIndex=selected?0:-1;$('#'+tab.dataset.tab+'-panel').hidden=!selected;}
 $('#check-panel').setAttribute('aria-busy',String(state.busy&&state.tab==='check'));
 $('#check-status').textContent=state.busy&&state.tab==='check'?'Checking…':state.synthetic?'SYNTHETIC · no live claims':state.item?'Snapshot · evidence may be incomplete':'Paste a CA. We’ll check it.';
 const record=state.item?.checkId?checks.get(state.item.checkId):null;
 const tracking=genesisTrackingState({row:state.item?.genesis?.row,entry:record,health:session.state.health,error:session.state.error,online:navigator.onLine!==false,now:Date.now()});
 paint($('#save-status'),record?(record.status==='unavailable'?'<button data-retry="'+esc(record.checkId)+'">'+esc(trackingLabel(record))+'</button>':'<span class="'+(record.status==='confirmed'?'saved':'')+'">'+esc(record.ack?.contractVersion==='genesis-check/1'?tracking.label:trackingLabel(record))+(record.status==='confirmed'?'<span class="sr-only"> · server accepted tracking</span>':'')+'</span>'):state.synthetic?'Synthetic example · not saved':state.item?.genesis?esc(tracking.label)+'<span class="sr-only"> · server accepted tracking · restored from private history</span>':'');
 paint($('#check-result'),state.item?quickCard(state.item,now(),{synthetic:state.synthetic}):'<div class="empty"><h2>What’s worth your attention?</h2><p>Start with a Solana token address.</p></div>');
 $('#refresh').hidden=!state.item;$('#refresh').textContent=record?.status==='confirmed'?'Refresh saved record':'Refresh check';
 const nr=state.newReports[key()],rows=state.family==='new'?newItems():state.family==='graduation'?[]:state.radar;
 $('#radar-status').textContent=state.busy&&state.tab==='radar'?'Checking candidates…':state.family==='new'?nr?nr.rows.length+' observed · '+rows.length+' shown':'Genesis discovery unavailable.':state.family==='graduation'?'Graduation discovery unavailable.':state.coverage;
 for(const b of document.querySelectorAll('[data-family]'))b.setAttribute('aria-pressed',String(b.dataset.family===state.family));
 $('#scan').disabled=state.busy||state.family==='graduation'||(state.family==='new'&&(!newPairsPort||offline||state.synthetic));
 paint($('#radar-results'),rows.length?rows.slice(0,5).map(i=>quickCard(i,now(),{synthetic:state.synthetic,compact:true})).join(''):'<div class="empty"><h2>'+(state.family==='new'?nr?'No candidates in this report':'Genesis discovery unavailable':state.family==='graduation'?'Graduation data unavailable':state.kind==='quiet'?'No candidates in this scan':state.kind==='unavailable'?'Discovery unavailable':'Look for the second wave')+'</h2><p>Manual CA checks remain available.</p></div>');
 paint($('#tracking-content'),!state.synthetic&&['private','performance'].includes(state.cohort)?genesisTracking(session.state,checks.rows(),Date.now(),{performance:state.cohort==='performance',filter:state.filter,online:navigator.onLine!==false}):trackingContent({privateRows:state.synthetic?[]:checks.rows(),newReport:nr,quickReport:state.reports[key()],cohort:state.cohort,filter:state.filter,now:now(),synthetic:state.synthetic,privateSession:state.synthetic?null:session.state}));
 for(const b of document.querySelectorAll('[data-cohort]'))b.setAttribute('aria-pressed',String(b.dataset.cohort===state.cohort));
 $('#legacy').hidden=offline;
}
function show(tab){cancel();state.tab=tab;render();if(tab==='tracking'&&!state.synthetic&&!offline)void refreshPrivate(state.cohort==='performance');document.querySelector('[data-tab="'+tab+'"]').focus({preventScroll:true});scrollTo(0,0);}
function apply(item,route,value){
 if(route==='market'){item.market=value;item.row={...item.row,...marketRow(value,item.mint)};}
 if(route==='intel'){item.intel=value;item.wallet=walletView(value,item.mint,null,now());}
 if(route==='profile')item.profile=value;
 if(route==='lookup')item.fees=feeView(value,item.mint,null,now());
 if(route==='wave')item.wave=value;
 if(item.checkId)checks.enrich(item.checkId,item);
}
async function lookup(mint,{force=false,origin='manual'}={}){
 if(!isMint(mint))return;
 cancel();changeMode(false);state.cohort='private';state.tab='check';$('#check-error').textContent='';
 const cached=state.item?.mint===mint?state.item:newItems().find(x=>x.mint===mint)||null;
 if(!force&&mint===lastMint&&Date.now()-lastAttempt<10000){state.item=cached||placeholder(mint);$('#check-error').textContent='Checked recently. Wait a few seconds, then refresh.';render();return;}
 state.item=cached||placeholder(mint);state.item={...state.item,checkId:null};
 try{state.item.checkId=checks.begin(mint,{origin});}catch(e){$('#check-error').textContent=e.message;}
 lastMint=mint;lastAttempt=Date.now();state.item={...(cached||placeholder(mint)),checkId:state.item.checkId};state.busy=true;render();
 const ticket=epoch,signal=(ctrl=new AbortController()).signal,item=state.item;
 try{
  await checks.settled(item.checkId);if(ticket!==epoch)return;
  const saved=checks.get(item.checkId);
  if(!offline&&!saved?.serviceInactive){
   // An accepted OR ambiguous request may already own acquisition. Never double it.
   await refreshPrivate();if(ticket!==epoch)return;
   // Finite read-only receipt follow-up; never resubmit admission or start another acquisition.
   for(let poll=0;saved?.status==='confirmed'&&!state.item.genesis?.row.initial&&poll<4&&!document.hidden;poll++){
    await new Promise(resolve=>{const timer=setTimeout(done,2500);function done(){clearTimeout(timer);signal.removeEventListener('abort',done);resolve();}signal.addEventListener('abort',done,{once:true});});
    if(ticket!==epoch||signal.aborted)return;await refreshPrivate();if(ticket!==epoch)return;
   }
   applyPrivate();
   if(!state.item.genesis?.row.initial)$('#check-error').textContent=saved?.status==='confirmed'?'Saved. Waiting for the worker’s first evidence.':'Save unconfirmed. Retry tracking with the same check identity.';
   return;
  }
  await client.idle(signal);if(ticket!==epoch)return;
  // Literal inactive response: no B job could be admitted. Preserve the existing bounded lookup.
  // Market + profile first; wallet and fee enrichment follows without blocking initial paint.
  const queue=['market','profile','intel','lookup','wave'];
  async function lane(){while(queue.length&&ticket===epoch){
   const route=queue.shift();try{const data=await client.get(route,mint,signal);if(ticket!==epoch)return;apply(item,route,data);}catch(e){if(ticket===epoch)item.errors[route]=e.message;}
   if(ticket===epoch)render();
  }}
  await Promise.all([lane(),lane()]);if(ticket!==epoch)return;
  if(!item.market&&!item.intel&&!item.fees)$('#check-error').textContent=offline?'Offline review: no source request was made.':'Evidence unavailable. Refresh manually.';
 }catch(e){if(ticket===epoch)$('#check-error').textContent=e.message;}
 finally{if(ticket===epoch){state.busy=false;render();}}
}
function schedule(){
 cancel();$('#check-error').textContent='';$('#ca').removeAttribute('aria-invalid');
 const raw=$('#ca').value.trim(),mint=parseMintInput(raw);if(mint!==state.item?.mint)state.item=null;render();
 if(!mint){if(raw)$('#check-status').textContent='Paste a complete Solana CA.';return;}
 if(!composing)debounce=setTimeout(()=>lookup(mint),400);
}
async function scan(){
 cancel();const family=state.family;changeMode(false);state.busy=true;state.kind='initial';$('#radar-error').textContent='';if(family==='second')state.radar=[];render();
 const ticket=epoch,signal=(ctrl=new AbortController()).signal;
 try{
  if(family==='graduation')throw Error('Graduation discovery unavailable.');
  if(family==='new'){
   if(offline||!newPairsPort||typeof newPairsPort.read!=='function')throw Error('Genesis discovery unavailable.');
   const r=readNewPairsReport(await newPairsPort.read({signal}),Date.now());if(ticket!==epoch)return;
   if(r.mode!=='public-research')throw Error('Synthetic report refused in real-data mode.');state.newReports.real=r;return;
  }
  await client.idle(signal);if(ticket!==epoch)return;const raw=await client.get('radar',null,signal);if(ticket!==epoch)return;
  const r=normalizeScan(raw);state.radar=shortlist(r.rows).map(row=>({mint:row.mint,row,errors:{},origin:'second'}));state.kind=r.checked?'quiet':'unavailable';state.coverage=state.radar.length+' candidates · '+r.checked+' checked';render();
  const queue=state.radar.flatMap(item=>['market','wave'].map(route=>({item,route})));
  async function lane(){while(queue.length&&ticket===epoch){const {item,route}=queue.shift();try{const d=await client.get(route,item.mint,signal);if(ticket!==epoch)return;apply(item,route,d);}catch(e){if(ticket===epoch)item.errors[route]=e.message;}if(ticket===epoch)render();}}
  await Promise.all([lane(),lane()]);
 }catch(e){if(ticket===epoch){state.kind='unavailable';$('#radar-error').textContent=e.message;}}
 finally{if(ticket===epoch){state.busy=false;render();}}
}
function synthetic(kind='watch',name=null){
 cancel();changeMode(true);state.demoAt=QUICK_DEMO_TIME;state.item=demoCheck(kind);if(name){state.item.row.symbol=name+' · FIXTURE';state.item.row.name='Synthetic regression case';if(name==='WOFL'){state.item.mint='EhxwYnkgFB5aJcU7xeR9toJk9tk8PGKSSzpA96UgiFhX';state.item.row.mint=state.item.mint;state.item.market.mint=state.item.mint;state.item.quickMint=state.item.mint;}if(name==='zCATS'){delete state.item.quickDecision;state.item.market.fetched=null;}if(name==='WOFL')state.item.market.fetched=QUICK_DEMO_TIME-180001;}
 state.radar=[state.item];state.tab='check';state.family='second';state.coverage='One synthetic example';$('#ca').value='';$('#check-error').textContent='';$('#review-tools').open=false;render();scrollTo(0,0);
}
$('#ca').addEventListener('input',schedule);$('#ca').addEventListener('compositionstart',()=>{composing=true;cancel();});$('#ca').addEventListener('compositionend',()=>{composing=false;schedule();});
$('#check-form').addEventListener('submit',e=>{e.preventDefault();clearTimeout(debounce);const mint=parseMintInput($('#ca').value);if(mint)lookup(mint);else{$('#check-error').textContent='Enter a valid Solana token address.';$('#ca').setAttribute('aria-invalid','true');$('#ca').focus();}});
$('#paste').addEventListener('click',async()=>{const ticket=epoch;try{const value=await navigator.clipboard.readText();if(ticket!==epoch)return;$('#ca').value=value;$('#ca').focus();schedule();}catch{toast('Use your keyboard’s Paste action in the CA field.');$('#ca').focus();}});
$('#refresh').addEventListener('click',async()=>{
 const r=checks.get(state.item?.checkId);
 if((r&&!r.serviceInactive||state.item?.genesis)&&!offline){if(r?.status==='unavailable'){checks.retry(r.checkId);await checks.settled(r.checkId);}await refreshPrivate();applyPrivate();render();return;}
 const mint=parseMintInput($('#ca').value)||state.item?.mint;if(mint)lookup(mint,{force:true});
});
$('#refresh-tracking').addEventListener('click',()=>{if(!state.synthetic&&!offline)void refreshPrivate(state.cohort==='performance');});
$('#scan').addEventListener('click',scan);
document.addEventListener('click',async e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.dataset.tab)show(b.dataset.tab);
 if(b.dataset.family){cancel();state.family=b.dataset.family;preference.write(state.family);render();}
 if(b.dataset.cohort){state.cohort=b.dataset.cohort;render();if(state.cohort==='performance'&&!state.synthetic&&!offline)void refreshPrivate(true);}
 if(b.dataset.retry){checks.retry(b.dataset.retry);await checks.settled(b.dataset.retry);if(!offline&&!state.synthetic)await refreshPrivate();}
 if(b.dataset.inspect){$('#ca').value=b.dataset.inspect;if(state.synthetic){state.item=[...newItems(),...state.radar].find(i=>i.mint===b.dataset.inspect)||placeholder(b.dataset.inspect);state.tab='check';render();}else lookup(b.dataset.inspect,{origin:state.tab==='radar'?state.family:'manual'});scrollTo(0,0);}
 if(b.dataset.genesis){
  cancel();const id=b.dataset.genesis,row=session.state.index?.rows.find(x=>x.id===id);
  if(row?.mint){changeMode(false);state.tab='check';state.item={...placeholder(row.mint),genesis:session.state.details[id]||null};$('#ca').value=row.mint;render();const ticket=epoch;await session.refresh({id,mint:row.mint});if(ticket===epoch){const d=session.state.details[id];if(d){state.item.genesis=d;render();}else $('#check-error').textContent='Evidence unavailable. Retry from Tracking.';}}
 }
 if(b.hasAttribute('data-more-checks')){session.state.limit=Math.min(500,session.state.limit+5);render();}
 if(b.dataset.demo)synthetic(b.dataset.demo);
 if(b.dataset.case)synthetic(({Afterglow:'watch',GI:'pass',FIREWORK:'momentum',zCATS:'watch',WOFL:'watch'})[b.dataset.case],b.dataset.case);
 if(b.hasAttribute('data-demo-report')){cancel();changeMode(true);state.demoAt=QUICK_DEMO_TIME+480000;state.reports.synthetic=readPublicReport(demoReport(),state.demoAt);state.cohort='public';state.tab='tracking';$('#review-tools').open=false;render();scrollTo(0,0);}
 if(b.hasAttribute('data-real')){cancel();changeMode(false);state.item=null;state.radar=[];state.tab='check';$('#ca').value='';render();}
 if(b.hasAttribute('data-clear')){if(!state.synthetic){checks.clear();session.clear();}state.reports[key()]=null;state.newReports[key()]=null;render();toast('Cleared this tab. Server records, if any, are unchanged.');}
 if(b.dataset.copy){try{await navigator.clipboard.writeText(b.dataset.copy);toast('Exact CA copied.');}catch{toast('Select the displayed CA to copy it.');}}
});
document.querySelector('[role=tablist]').addEventListener('keydown',e=>{const list=['radar','check','tracking'],index=list.indexOf(state.tab),target=e.key==='ArrowRight'?list[(index+1)%3]:e.key==='ArrowLeft'?list[(index+2)%3]:e.key==='Home'?'radar':e.key==='End'?'tracking':null;if(target){e.preventDefault();show(target);}});
for(const input of document.querySelectorAll('[data-filter]'))input.addEventListener('change',()=>{state.filter[input.dataset.filter]=input.value;render();});
$('#public-report').addEventListener('change',async e=>{
 const file=e.target.files[0];if(!file)return;cancel();const ticket=epoch;
 try{
  if(file.size>2000000)throw Error('Report exceeds 2 MB.');const value=JSON.parse(await file.text());if(ticket!==epoch)return;
  const isNew=value.version==='new-pairs/1',isDemo=isNew?value.mode==='synthetic':value.synthetic===true,at=isDemo?value.asOf:Date.now(),r=isNew?readNewPairsReport(value,at):readPublicReport(value,at);
  changeMode(isDemo);if(isDemo)state.demoAt=at;if(isNew)state.newReports[key()]=r;else state.reports[key()]=r;
  state.cohort='public';state.tab='tracking';$('#report-error').textContent='';render();
 }catch(err){if(ticket===epoch)$('#report-error').textContent=err.message;}e.target.value='';
});
document.addEventListener('visibilitychange',()=>{if(document.hidden)cancel();render();});
window.addEventListener('offline',()=>{cancel();$('#check-error').textContent='You’re offline. Saved receipts stay visible.';render();});
window.addEventListener('online',()=>{toast('Back online. Refresh when ready.');render();});
document.addEventListener('toggle',async e=>{
 if(e.target?.dataset?.key!=='fees'||!e.target.open||!state.item||state.item.fees||offline||state.synthetic||state.busy)return;
 const ticket=epoch,item=state.item,signal=(ctrl=new AbortController()).signal;
 try{const value=await client.get('lookup',item.mint,signal);if(ticket===epoch&&state.item?.mint===item.mint){apply(state.item,'lookup',value);render();}}
 catch{if(ticket===epoch){state.item.errors.lookup='Fee evidence unavailable. Close and reopen to retry.';render();}}
},true);
setInterval(()=>{if(!state.synthetic)render();},1000);
const shared=new URL(location.href).searchParams.get('mint');if(isMint(shared))$('#ca').value=shared;
ready=true;render();
