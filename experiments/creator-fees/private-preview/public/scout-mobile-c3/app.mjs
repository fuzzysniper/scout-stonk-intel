
import {createClient} from '../scout-forensics/client.mjs';
import {parseMintInput,isMint,normalizeScan} from '../scout-forensics/model.mjs';
import {walletView} from '../scout-forensics/wallet.mjs';
import {feeView} from '../scout-forensics/fees.mjs';
import {marketRow,shortlist} from './adapter.mjs';
import {composeCheck} from './quick-adapter.mjs';
import {createPrivateLog,readPublicReport} from './quick-tracking.mjs';
import {quickCard,trackingPanel} from './quick-view.mjs';
import {demoCheck,demoReport,QUICK_DEMO_TIME} from './quick-fixtures.mjs';
const $=s=>document.querySelector(s);
const offline=globalThis.SCOUT_OFFLINE===true||location.protocol==='file:';
const client=createClient({offline});
const logs={real:createPrivateLog(),synthetic:createPrivateLog()};
const state={tab:'check',family:'second',item:null,radar:[],kind:'initial',coverage:'No population evaluated.',busy:false,synthetic:false,demoAt:QUICK_DEMO_TIME,cohort:'private',reports:{real:null,synthetic:null}};
let epoch=0,ctrl=null,debounce=null,composing=false,lastMint=null,lastAttempt=0,toastTimer;
const now=()=>state.synthetic?state.demoAt:Date.now();
function changeMode(synthetic){if(state.synthetic!==synthetic){state.item=null;state.radar=[];}state.synthetic=synthetic;}
const key=()=>state.synthetic?'synthetic':'real';
const log=()=>logs[key()];
const placeholder=mint=>({mint,row:{mint,name:'Token investigation',symbol:'TOKEN',marketCap:null,liquidity:null,observedAt:null},errors:{}});
function cancel(){epoch++;ctrl?.abort();ctrl=null;clearTimeout(debounce);state.busy=false;}
function toast(text){$('#toast').textContent=text;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').textContent='',4000);}
function paint(node,html){
 const scroll=scrollY,active=document.activeElement,focus=active?.closest('summary')?.parentElement.dataset.key;
 const action=node.contains(active)&&active?.matches('button,a')?{tag:active.tagName,copy:active.dataset.copy,inspect:active.dataset.inspect,href:active.getAttribute('href')}:null;
 const open=[...node.querySelectorAll('details[open]')].map(d=>d.dataset.key);
 node.innerHTML=html;
 for(const d of node.querySelectorAll('details'))if(open.includes(d.dataset.key)&&d.dataset.key)d.open=true;
 if(focus)node.querySelector('[data-key="'+focus+'"]>summary')?.focus({preventScroll:true});
 if(action)[...node.querySelectorAll('button,a')].find(n=>n.tagName===action.tag&&n.dataset.copy===action.copy&&n.dataset.inspect===action.inspect&&n.getAttribute('href')===action.href)?.focus({preventScroll:true});
 scrollTo(0,scroll);
}
function render(){
 $('.skip').href='#'+state.tab+'-panel';
 $('#demo-banner').hidden=!state.synthetic;
 $('#mode').textContent=state.synthetic?'Offline fixture':offline?'Offline review':'Private · read-only';
 for(const tab of document.querySelectorAll('[role=tab]')){
  const selected=tab.dataset.tab===state.tab;tab.setAttribute('aria-selected',String(selected));tab.tabIndex=selected?0:-1;
  $('#'+tab.dataset.tab+'-panel').hidden=!selected;
 }
 $('#check-panel').setAttribute('aria-busy',String(state.busy&&state.tab==='check'));
 $('#check-status').textContent=state.busy&&state.tab==='check'?'Reading available evidence…':state.synthetic?'DEMO / SYNTHETIC · fixed clock':state.item?'Read-only snapshot · not a trading recommendation':'Looks up automatically after a valid CA.';
 paint($('#check-result'),state.item?quickCard(state.item,now(),{synthetic:state.synthetic}):'<div class="empty"><h2>Follow the evidence.</h2><p>Paste any Solana token address.</p></div>');
 $('#refresh').hidden=!state.item;
 $('#radar-status').textContent=state.busy&&state.tab==='radar'?'Reading available candidates…':state.family==='new'?'New-pair discovery is not connected.':state.coverage;
 for(const b of document.querySelectorAll('[data-family]'))b.setAttribute('aria-pressed',String(b.dataset.family===state.family));
 $('#scan').disabled=state.family==='new'||state.busy;
 paint($('#radar-results'),state.family==='new'?'<div class="empty"><h2>No new-pair feed connected</h2><p>Manual CA checks remain available.</p></div>':state.radar.length?state.radar.slice(0,5).map(i=>quickCard(i,now(),{synthetic:state.synthetic,compact:true})).join(''):'<div class="empty"><h2>'+(state.kind==='quiet'?'No candidates in this scan':state.kind==='unavailable'?'Discovery unavailable':'Look for the second wave')+'</h2><p>'+(state.kind==='unavailable'?'Retry manually. No examples substituted.':'Scan candidates, then check the evidence.')+'</p></div>');
 const report=state.reports[key()],rows=state.cohort==='private'?log().rows():report?.rows||[];
 paint($('#tracking-content'),trackingPanel(rows,{report:state.cohort==='public'?report:null,cohort:state.cohort,now:now(),synthetic:state.synthetic}));
 for(const b of document.querySelectorAll('[data-cohort]'))b.setAttribute('aria-pressed',String(b.dataset.cohort===state.cohort));
 $('#legacy').hidden=offline;
}
function show(tab){
 cancel();state.tab=tab;render();
 document.querySelector('[data-tab="'+tab+'"]').focus({preventScroll:true});scrollTo(0,0);
}
function apply(item,route,value){
 if(route==='market'){item.market=value;item.row={...item.row,...marketRow(value,item.mint)};}
 if(route==='intel'){item.intel=value;item.wallet=walletView(value,item.mint,null,now());}
 if(route==='profile')item.profile=value;
 if(route==='lookup')item.fees=feeView(value,item.mint,null,now());
 if(route==='wave')item.wave=value; // retained for the existing research handoff; never guessed as quick/1
}
async function lookup(mint,{force=false}={}){
 if(!isMint(mint))return;
 if(state.synthetic){changeMode(false);render();}
 if(!force&&mint===lastMint&&Date.now()-lastAttempt<10000){
  state.item??=placeholder(mint);state.tab='check';$('#check-error').textContent='Checked recently. Wait a few seconds, then refresh.';render();return;
 }
 lastMint=mint;lastAttempt=Date.now();
 cancel();changeMode(false);state.cohort='private';state.tab='check';state.item=placeholder(mint);state.busy=true;$('#check-error').textContent='';render();
 const ticket=epoch,signal=(ctrl=new AbortController()).signal,item=state.item;
 try{
  await client.idle(signal);if(ticket!==epoch)return;
  const queue=['market','intel','profile','lookup','wave'];
  async function lane(){while(queue.length&&ticket===epoch){
   const route=queue.shift();
   try{const data=await client.get(route,mint,signal);if(ticket!==epoch)return;apply(item,route,data);}
   catch(e){if(ticket===epoch)item.errors[route]=e.message;}
   if(ticket===epoch)render();
  }}
  await Promise.all([lane(),lane()]);
  if(ticket!==epoch)return;
  if(!item.market&&!item.intel&&!item.fees)$('#check-error').textContent=offline?'Offline review: no source request was made.':'Evidence unavailable. Refresh manually.';
  const v=composeCheck(item,Date.now());
  log().record(item,v.decision||{version:'quick/1',state:'unknown',reason:'incomplete'},Date.now());
 }catch(e){if(ticket===epoch)$('#check-error').textContent=e.message;}
 finally{if(ticket===epoch){state.busy=false;render();}}
}
function schedule(){
 cancel();$('#check-error').textContent='';$('#ca').removeAttribute('aria-invalid');
 const raw=$('#ca').value.trim(),mint=parseMintInput(raw);
 if(mint!==state.item?.mint)state.item=null;
 render();
 if(!mint){if(raw)$('#check-status').textContent='Paste a complete Solana CA.';return;}
 if(composing)return;
 debounce=setTimeout(()=>lookup(mint),400);
}
async function scan(){
 if(state.family!=='second')return;
 cancel();changeMode(false);state.radar=[];state.busy=true;state.kind='initial';$('#radar-error').textContent='';render();
 const ticket=epoch,signal=(ctrl=new AbortController()).signal;
 try{
  await client.idle(signal);if(ticket!==epoch)return;
  const raw=await client.get('radar',null,signal);if(ticket!==epoch)return;
  const r=normalizeScan(raw);state.radar=shortlist(r.rows).map(row=>({mint:row.mint,row,errors:{}}));state.kind=r.checked?'quiet':'unavailable';
  state.coverage=r.checked+'/'+r.universe+' checked · '+r.passed+' passed · '+state.radar.length+' shown. Second-wave behavior remains unverified.';
  render();
  const queue=state.radar.flatMap(item=>['market','wave'].map(route=>({item,route})));
  async function lane(){while(queue.length&&ticket===epoch){const {item,route}=queue.shift();try{const d=await client.get(route,item.mint,signal);if(ticket!==epoch)return;apply(item,route,d);}catch(e){if(ticket===epoch)item.errors[route]=e.message;}if(ticket===epoch)render();}}
  await Promise.all([lane(),lane()]);
 }catch(e){if(ticket===epoch){state.kind='unavailable';$('#radar-error').textContent=e.message;}}
 finally{if(ticket===epoch){state.busy=false;render();}}
}
function synthetic(kind='watch'){
 cancel();changeMode(true);state.demoAt=QUICK_DEMO_TIME;state.item=demoCheck(kind);state.radar=[state.item];state.tab='check';state.coverage='DEMO / SYNTHETIC · one fictional example';$('#ca').value='';$('#check-error').textContent='';$('#review-tools').open=false;render();scrollTo(0,0);
}
$('#ca').addEventListener('input',schedule);
$('#ca').addEventListener('compositionstart',()=>{composing=true;cancel();});
$('#ca').addEventListener('compositionend',()=>{composing=false;schedule();});
$('#check-form').addEventListener('submit',e=>{
 e.preventDefault();clearTimeout(debounce);
 const mint=parseMintInput($('#ca').value);
 if(mint)lookup(mint);else{$('#check-error').textContent='Enter a valid Solana token address.';$('#ca').setAttribute('aria-invalid','true');$('#ca').focus();}
});
$('#paste').addEventListener('click',async()=>{
 const ticket=epoch;
 try{const value=await navigator.clipboard.readText();if(ticket!==epoch)return;$('#ca').value=value;$('#ca').focus();schedule();}
 catch{toast('Use your keyboard’s Paste action in the CA field.');$('#ca').focus();}
});
$('#refresh').addEventListener('click',()=>{const mint=parseMintInput($('#ca').value)||state.item?.mint;if(mint)lookup(mint,{force:true});});
$('#scan').addEventListener('click',scan);
document.addEventListener('click',async e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.dataset.tab)show(b.dataset.tab);
 if(b.dataset.family){cancel();state.family=b.dataset.family;render();}
 if(b.dataset.cohort){state.cohort=b.dataset.cohort;render();}
 if(b.dataset.inspect){$('#ca').value=b.dataset.inspect;state.tab='check';if(state.synthetic){state.item=state.radar.find(i=>i.mint===b.dataset.inspect);render();}else lookup(b.dataset.inspect);scrollTo(0,0);}
 if(b.dataset.demo)synthetic(b.dataset.demo);
 if(b.hasAttribute('data-demo-report')){cancel();changeMode(true);state.demoAt=QUICK_DEMO_TIME+480000;state.reports.synthetic=readPublicReport(demoReport(),state.demoAt);state.cohort='public';state.tab='tracking';$('#review-tools').open=false;render();scrollTo(0,0);}
 if(b.hasAttribute('data-real')){cancel();changeMode(false);state.item=null;state.radar=[];state.tab='check';$('#ca').value='';render();}
 if(b.hasAttribute('data-clear')){log().clear();state.reports[key()]=null;render();toast('Cleared in this tab.');}
 if(b.dataset.copy){try{await navigator.clipboard.writeText(b.dataset.copy);toast('Exact CA copied.');}catch{toast('Select the displayed CA to copy it.');}}
});
document.querySelector('[role=tablist]').addEventListener('keydown',e=>{
 const list=['radar','check','tracking'],index=list.indexOf(state.tab);
 const target=e.key==='ArrowRight'?list[(index+1)%3]:e.key==='ArrowLeft'?list[(index+2)%3]:e.key==='Home'?'radar':e.key==='End'?'tracking':null;
 if(target){e.preventDefault();show(target);}
});
$('#public-report').addEventListener('change',async e=>{
 const file=e.target.files[0];if(!file)return;
 cancel();const ticket=epoch;
 try{
  if(file.size>2000000)throw Error('Report exceeds 2 MB.');
  const value=JSON.parse(await file.text());if(ticket!==epoch)return;
  const isDemo=value.synthetic===true,at=isDemo?value.asOf:Date.now(),r=readPublicReport(value,at);
  changeMode(isDemo);if(isDemo)state.demoAt=at;state.reports[key()]=r;state.cohort='public';state.tab='tracking';$('#report-error').textContent='';render();
 }catch(err){if(ticket===epoch)$('#report-error').textContent=err.message;}
 e.target.value='';
});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)render();});
setInterval(()=>{if(!state.synthetic)render();},15000);
const shared=new URL(location.href).searchParams.get('mint');if(isMint(shared)){$('#ca').value=shared;$('#check-status').textContent='Address filled. Press Enter to check it.';}
render();
