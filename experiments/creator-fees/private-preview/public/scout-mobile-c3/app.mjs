
import {normalizeScan,isMint,parseMintInput,fresh} from '../scout-forensics/model.mjs';
import {createClient} from '../scout-forensics/client.mjs';
import {walletView} from '../scout-forensics/wallet.mjs';
import {feeView} from '../scout-forensics/fees.mjs';
import {esc,short} from '../scout-forensics/view.mjs';
import {adaptConsumer,marketRow,shortlist} from './adapter.mjs';
import {resultCard,emptyState} from './components.mjs';
import {example,layerExample} from './demo.mjs';
const $=s=>document.querySelector(s),results=$('#results');
const offline=globalThis.SCOUT_OFFLINE===true||location.protocol==='file:';
const client=createClient({offline});
const state={items:[],synthetic:false,demoAt:null,kind:'initial',coverage:'No population evaluated.',busy:false};
const tracked={public:new Map(),synthetic:new Map()};
let epoch=0,controller=null,toastTimer;
const clock=()=>state.synthetic?state.demoAt:Date.now();
const track=()=>tracked[state.synthetic?'synthetic':'public'];
function toast(s){$('#toast').textContent=s;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').textContent='',3500);}
function cancel(){epoch++;controller?.abort();controller=null;state.busy=false;$('#search').setAttribute('aria-busy','false');}
function render(){
 const y=scrollY,active=document.activeElement;
 const identity=active?.dataset?.track?['track',active.dataset.track]:active?.dataset?.copy?['copy',active.dataset.copy]:null;
 const summary=active?.tagName==='SUMMARY'?{mint:active.closest('[data-result]')?.dataset.result,sub:active.parentElement.dataset.sub||'main'}:null;
 const opened=[...results.querySelectorAll('details[open]')].map(d=>[d.closest('[data-result]').dataset.result,d.dataset.sub||'main']);
 results.innerHTML=state.items.length?shortlist(state.items.map(i=>i.row)).map(r=>resultCard(state.items.find(x=>x.mint===r.mint),{now:clock(),synthetic:state.synthetic,tracked:track().has(r.mint)})).join(''):emptyState(state.kind);
 for(const [mint,sub] of opened){
  const card=[...results.querySelectorAll('[data-result]')].find(n=>n.dataset.result===mint);
  const d=sub==='main'?card?.querySelector('.detail'):[...card?.querySelectorAll('[data-sub]')||[]].find(n=>n.dataset.sub===sub);if(d)d.open=true;
 }
 if(identity)[...results.querySelectorAll('button')].find(n=>n.dataset[identity[0]]===identity[1])?.focus({preventScroll:true});
 if(summary){const c=[...results.querySelectorAll('[data-result]')].find(n=>n.dataset.result===summary.mint);const d=summary.sub==='main'?c?.querySelector('.detail'):[...c?.querySelectorAll('[data-sub]')||[]].find(n=>n.dataset.sub===summary.sub);d?.querySelector('summary')?.focus({preventScroll:true});}
 $('#demo-banner').hidden=!state.synthetic;
 $('#mode').textContent=state.synthetic?'Offline fixture':offline?'Offline review':'Private · manual reads';
 $('#status').textContent=state.busy?'Reading available evidence…':state.synthetic?'Fixed synthetic clock. No live claims.':state.items.length?'Manual observations. Refresh with Scan.':'No automatic scans.';
 $('#coverage').textContent=state.coverage;
 $('#search').setAttribute('aria-busy',String(state.busy));
 $('#track-count').textContent=String(track().size);
 $('#tracked').innerHTML=[...track().values()].map(r=>'<div class="tracked-row"><span>'+esc(r.symbol)+'<small> · '+esc(short(r.mint))+'</small></span><button data-recall="'+esc(r.mint)+'">Fill CA</button><button data-remove="'+esc(r.mint)+'" aria-label="Remove '+esc(r.symbol)+'">Remove</button></div>').join('')||'<p>No tokens tracked in this view.</p>';
 if(offline)$('#legacy').hidden=true;
 scrollTo(0,y);
}
const placeholder=mint=>({mint,row:{mint,name:'Manual investigation',symbol:'TOKEN',marketCap:null,liquidity:null,observedAt:null,logo:null},errors:{}});
function apply(item,route,value){
 if(route==='market'){const row=marketRow(value,item.mint);item.market=value;item.row={...item.row,...row};}
 else if(route==='wave')item.packet=value;
 else if(route==='intel')item.wallet=walletView(value,item.mint,null,clock());
 else if(route==='lookup')item.fees=feeView(value,item.mint,null,clock());
 else if(route==='profile'){item.profile=value;if(Number.isSafeInteger(value.createdAt)&&value.createdAt>0&&value.createdAt<=clock())item.row.ageMs=clock()-value.createdAt;}
}
async function run(){
 const input=$('#ca').value.trim(),mint=input?parseMintInput(input):null;
 if(input&&!mint){$('#alert').textContent='Paste a valid Solana CA or Pump.fun coin link.';$('#ca').setAttribute('aria-invalid','true');$('#ca').focus();return;}
 $('#ca').removeAttribute('aria-invalid');$('#alert').textContent='';
 cancel();state.synthetic=false;state.demoAt=null;state.items=mint?[placeholder(mint)]:[];state.kind='initial';state.coverage=mint?'Manual lookup, outside the Radar population.':'Scan not completed.';state.busy=true;render();
 const ticket=epoch,ctrl=controller=new AbortController();
 try{
  await client.idle(ctrl.signal);if(ticket!==epoch)return;
  if(!mint){
   const scan=normalizeScan(await client.get('radar',null,ctrl.signal));if(ticket!==epoch)return;
   state.items=shortlist(scan.rows).map(row=>({mint:row.mint,row,errors:{}}));
   state.kind=scan.checked===0?'partial':'quiet';
   state.coverage=scan.checked+'/'+scan.universe+' checked · '+scan.passed+' passed · showing '+state.items.length+' · '+scan.incomplete+' incomplete'+(scan.partial?' · PARTIAL':'')+'. Source order, not a performance ranking.';
   render();
  }
  const queue=state.items.flatMap(item=>(mint?['market','wave','intel','lookup','profile']:['market','wave']).map(route=>({item,route})));
  async function lane(){
   while(queue.length&&ticket===epoch){
    const {item,route}=queue.shift();
    try{const value=await client.get(route,item.mint,ctrl.signal);if(ticket!==epoch)return;apply(item,route,value);}
    catch(e){if(ticket===epoch)item.errors[route]=e.message;}
    if(ticket===epoch)render();
   }
  }
  await Promise.all([lane(),lane()]);
  if(ticket===epoch&&state.items.length&&state.items.every(i=>!i.market&&!i.packet&&!i.wallet&&!i.fees))$('#alert').textContent=offline?'Offline review: no source request was made.':'Evidence unavailable. Retry with Scan; no examples substituted.';
 }catch(e){if(ticket===epoch){$('#alert').textContent=e.message;state.kind='unavailable';}}
 finally{if(ticket===epoch){state.busy=false;render();}}
}
function showDemo(quiet=false){
 cancel();state.synthetic=true;state.demoAt=layerExample.observedAt;state.items=quiet?[]:[example()];state.kind=quiet?'quiet':'initial';state.coverage='DEMO / SYNTHETIC · one fictional example, not a measured population.';
 $('#ca').value='';$('#alert').textContent='';$('#tools').open=false;render();scrollTo(0,0);$('#scan').focus({preventScroll:true});
}
$('#search').addEventListener('submit',e=>{e.preventDefault();run();});
$('#ca').addEventListener('input',()=>{if(state.busy){cancel();$('#status').textContent='Input changed. Press Scan to inspect it.';}$('#alert').textContent='';$('#ca').removeAttribute('aria-invalid');});
document.addEventListener('click',async e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.hasAttribute('data-demo'))return showDemo();
 if(b.hasAttribute('data-quiet'))return showDemo(true);
 if(b.hasAttribute('data-reset')){cancel();state.synthetic=false;state.demoAt=null;state.items=[];state.kind='initial';state.coverage='No population evaluated.';$('#ca').value='';$('#alert').textContent='';render();return;}
 if(b.dataset.fill||b.dataset.recall){cancel();$('#ca').value=b.dataset.fill||b.dataset.recall;$('#ca').focus();$('#status').textContent='Address filled. Press Scan to read available evidence.';return;}
 if(b.dataset.track){const item=state.items.find(i=>i.mint===b.dataset.track);if(!item)return;const t=track();if(t.has(item.mint))t.delete(item.mint);else if(t.size<40)t.set(item.mint,{...item.row});else return toast('Forty tokens tracked; remove one first.');render();toast('Updated in this tab. No background collection.');}
 if(b.dataset.remove){track().delete(b.dataset.remove);render();}
 if(b.dataset.copy){try{await navigator.clipboard.writeText(b.dataset.copy);toast('Exact CA copied.');}catch{toast('Copy unavailable. Select the exact CA above.');}}
});
$('#report').addEventListener('change',async e=>{
 const file=e.target.files[0];if(!file)return;
 cancel();const ticket=epoch;
 try{
  if(file.size>1000000)throw Error('Report exceeds 1 MB.');
  const packet=JSON.parse(await file.text());if(ticket!==epoch)return;
  const parent=packet.version==='wave-wallet-context-b/1'?packet.layers:packet;
  const mint=parent.mint,synthetic=parent.synthetic===true;
  const now=synthetic?parent.observedAt:Date.now();
  const b=adaptConsumer(packet,mint,now,{synthetic});
  if(b.status==='UNKNOWN')throw Error('Unsupported or malformed B report. Existing view retained.');
  state.synthetic=synthetic;state.demoAt=synthetic?now:null;state.items=[{...placeholder(mint),packet,row:{...placeholder(mint).row,symbol:synthetic?'B DEMO':'TOKEN',name:synthetic?'Synthetic B output':'Supplied unverified report',observedAt:parent.observedAt}}];
  state.kind='initial';state.coverage='Local supplied report, outside Radar. Not uploaded or persisted.';$('#alert').textContent='';render();
 }catch(err){if(ticket===epoch)$('#alert').textContent=err.message;}
 e.target.value='';
});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)render();});
setInterval(()=>{if(state.items.length&&!state.synthetic&&state.items.some(i=>!fresh(i.row.observedAt,Date.now())))render();},15000);
const link=new URL(location.href).searchParams.get('mint');if(isMint(link))$('#ca').value=link;
render();
