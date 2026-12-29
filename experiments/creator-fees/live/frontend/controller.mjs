import {KNOWN_MINT,validMint,adaptService,freshness,lookupError,RequestEpoch} from './model.mjs';
import {example,EXAMPLES,DEMO_CLOCK} from './fixtures.mjs';
import {renderResult,renderReceipt} from './view.mjs';
import {escapeHTML,receiptText,receiptLines,receiptSVG,SHEEP} from './receipt.mjs';
// PAGE_MODE is a build-time literal: service | preview | synthetic-service-test.
const $=id=>document.getElementById(id),epoch=new RequestEpoch();
let current=null,lastMint='',fixtureId=null,ageTimer=null,timeout=null;
const now=()=>current&&['synthetic','no-sharing'].includes(current.mode)&&PAGE_MODE!=='synthetic-service-test'?DEMO_CLOCK:Date.now();
const isPreview=PAGE_MODE==='preview';
const isTest=PAGE_MODE==='synthetic-service-test';
function notice(s){$('notice').textContent=s;}
function clearCopy(){$('copy-fallback').hidden=true;$('copy-fallback').value='';}
function banner(view=null){
 if(!isPreview&&!isTest)return;
 $('preview-banner').hidden=false;
 $('preview-banner').textContent=isTest?'DEMO / SYNTHETIC SERVICE TEST · no authentic source data':
  view?.mode==='reference'?'SUPPLIED HISTORICAL REFERENCE · Dec 28 · not current':
  view?'DEMO / SYNTHETIC · fictional evidence':'OFFLINE DESIGN PREVIEW · no source calls';
}
function clearTimers(){clearInterval(ageTimer);clearTimeout(timeout);}
function home(){
 banner();
 epoch.cancel();clearTimers();current=null;fixtureId=null;lastMint='';
 $('result').replaceChildren();$('result').hidden=true;$('activity').hidden=true;$('home').hidden=false;
 $('mint').value='';$('mint').removeAttribute('aria-invalid');$('scenario').value='';
 $('copy-fallback').hidden=true;$('copy-fallback').value='';notice('');
 if($('receipt-dialog').open)$('receipt-dialog').close();
 $('mint').focus({preventScroll:true});
}
function loading(mint){
 clearCopy();banner();
 $('home').hidden=true;$('result').hidden=true;$('result').replaceChildren();$('activity').hidden=false;
 $('activity').innerHTML='<div class="loading"><h1 tabindex="-1" id="loading-title">Following the money.</h1><div class="pulse" aria-hidden="true"></div><p>Checking the fee split, vaults and available beneficiary records.</p><code>'+escapeHTML(mint)+'</code><button class="plain" data-action="new">Cancel & new search</button><p class="small">Cancel discards this result. An already-started server read may finish.</p></div>';
 notice('Check in progress.');$('loading-title').focus({preventScroll:true});
}
function showError(status){
 clearCopy();banner();
 current=null;clearTimers();$('home').hidden=true;$('result').hidden=true;$('result').replaceChildren();$('activity').hidden=false;
 const x=lookupError(status);
 $('activity').innerHTML='<div class="error"><p class="error-label">EVIDENCE UNAVAILABLE</p><h1 tabindex="-1" id="error-title">'+escapeHTML(x.title)+'</h1><p>'+escapeHTML(x.text)+'</p><div class="error-actions">'+(x.retry?'<button class="primary" data-action="retry">Retry check</button>':'')+'<button class="secondary" data-action="new">New search</button></div></div>';
 notice('');$('error-title').focus({preventScroll:true});
}
function show(view){
 clearCopy();banner(view);
 current=view;$('home').hidden=true;$('activity').hidden=true;$('result').hidden=false;
 $('result').innerHTML=renderResult(view,now());notice('');$('result-title').focus({preventScroll:true});
 window.scrollTo({top:0,behavior:'auto'});
 clearInterval(ageTimer);
 let previous=freshness(view,now()).kind;
 ageTimer=setInterval(()=>{
  if(!current)return;
  const next=freshness(current,now()).kind;
  if(next!==previous){
   previous=next;
   // Preserve current focus/disclosures: update individual text regions, not the entire result.
   const fresh=document.createElement('div');fresh.innerHTML=renderResult(current,now());
   for(const selector of ['.snapshot','.answer-label','.authority','.finding']){
    const old=$('result').querySelector(selector),replacement=fresh.querySelector(selector);
    if(old&&replacement){old.className=replacement.className;old.innerHTML=replacement.innerHTML;}
   }
   notice('Snapshot expired. Current routing needs a new explicit check.');
   if($('receipt-dialog').open){const text=$('receipt-text');if(text)text.textContent=receiptText(current,now());}
  }
 },1000);
}
async function check(mint){
 if(!validMint(mint)){current=null;$('result').replaceChildren();$('result').hidden=true;$('home').hidden=false;$('activity').hidden=true;$('mint').setAttribute('aria-invalid','true');notice('That address doesn’t look complete. Paste the exact Solana mint.');$('mint').focus();return;}
 $('mint').removeAttribute('aria-invalid');lastMint=mint;current=null;fixtureId=null;clearTimers();
 const run=epoch.begin();loading(mint);
 if(isPreview){
  timeout=setTimeout(()=>{if(!epoch.current(run.id))return;if(mint===KNOWN_MINT){fixtureId='reference';show(example('reference'));}else showError(422);},550);
  return;
 }
 timeout=setTimeout(()=>{if(epoch.current(run.id)){epoch.cancel();showError(408);}},35000);
 try{
  const response=await fetch('/lookup/'+encodeURIComponent(mint),{headers:{'X-Scout':'inspect'},credentials:'omit',cache:'no-store',signal:run.signal});
  if(!epoch.current(run.id))return;
  if(!response.ok){showError(response.status);return;}
  const text=await response.text();if(text.length>100000)throw Error('Oversized result');
  const data=JSON.parse(text);if(!epoch.current(run.id))return;
  const v=adaptService(data,mint,isTest?'synthetic':'live');
  clearTimeout(timeout);show(v);
 }catch{if(epoch.current(run.id))showError(0);}
 finally{if(epoch.current(run.id))clearTimeout(timeout);}
}
async function copy(s){
 try{if(!navigator.clipboard?.writeText)throw Error('unavailable');await navigator.clipboard.writeText(s);return true;}
 catch{
  const field=$('copy-fallback');field.value=s;field.hidden=false;field.focus();field.select();
  notice('Text selected. Use your device’s Copy action.');return false;
 }
}
function download(blob,name){
 const href=URL.createObjectURL(blob),a=document.createElement('a');a.href=href;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(href),10000);
}
function paintPNG(view,time){
 return new Promise((resolve,reject)=>{
  try{
   const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');if(!ctx)throw Error('Canvas unavailable');
   canvas.width=840;ctx.font='20px system-ui';
   const rows=[];
   for(const text of receiptLines(view,time)){
    let line='';
    for(const token of text.split(/\s+/)){
     let rest=token;
     if(line&&ctx.measureText(line+' '+rest).width>744){rows.push(line);line='';}
     while(ctx.measureText(rest).width>744){let end=rest.length;while(end>1&&ctx.measureText(rest.slice(0,end)).width>744)end--;rows.push(rest.slice(0,end));rest=rest.slice(end);}
     line+=(line?' ':'')+rest;
    }
    if(line)rows.push(line);
   }
   canvas.height=130+rows.length*32;
   ctx.fillStyle='#0c1110';ctx.fillRect(0,0,canvas.width,canvas.height);
   ctx.fillStyle='#bbd9c7';ctx.save();ctx.translate(746,18);ctx.scale(.8,.8);ctx.fill(new Path2D(SHEEP));ctx.restore();
   ctx.font='20px system-ui';ctx.textBaseline='top';
   rows.forEach((line,i)=>{ctx.fillStyle=i===1?'#e9c68b':'#e9efe9';ctx.fillText(line,38,58+i*32);});
   canvas.toBlob(blob=>blob?resolve(blob):reject(Error('PNG unavailable')),'image/png');
  }catch(e){reject(e);}
 });
}
async function action(name){
 if(name==='new'){home();return;}
 if(name==='retry'){if(lastMint)await check(lastMint);else home();return;}
 if(!current)return;
 if(name==='refresh'){if(fixtureId){show(example(fixtureId));}else await check(current.mint);return;}
 if(name==='copy-mint'){if(await copy(current.mint))notice('Exact mint copied.');return;}
 if(name==='receipt'){
  $('receipt-content').innerHTML=renderReceipt(current,now());$('export-notice').textContent='';
  if(typeof $('receipt-dialog').showModal==='function')$('receipt-dialog').showModal();else $('receipt-dialog').setAttribute('open','');
  $('receipt-dialog').querySelector('button').focus();return;
 }
 if(name==='close-receipt'){$('receipt-dialog').close();return;}
 if(name==='copy-receipt'){
  // Close first so the fallback selectable field is not behind a modal.
  const text=receiptText(current,now());$('receipt-dialog').close();if(await copy(text))notice('Evidence receipt copied. Nothing was posted.');return;
 }
 if(name==='svg'){download(new Blob([receiptSVG(current,now())],{type:'image/svg+xml'}),'UNFARMD-evidence.svg');$('export-notice').textContent='SVG saved locally. Nothing was posted.';return;}
 if(name==='png'){
  const v=current,time=now();
  try{download(await paintPNG(v,time),'UNFARMD-evidence.png');$('export-notice').textContent='PNG saved locally. Nothing was posted.';}
  catch{download(new Blob([receiptSVG(v,time)],{type:'image/svg+xml'}),'UNFARMD-evidence.svg');$('export-notice').textContent='PNG unavailable here. Saved the same evidence as SVG.';}
 }
}
$('search').addEventListener('submit',e=>{e.preventDefault();check($('mint').value.trim());});
$('mint').addEventListener('input',()=>{$('mint').removeAttribute('aria-invalid');notice('');});
$('try-example').addEventListener('click',()=>{$('mint').value=KNOWN_MINT;check(KNOWN_MINT);});
$('paste').addEventListener('click',async()=>{
 try{if(!navigator.clipboard?.readText)throw Error('unavailable');$('mint').value=(await navigator.clipboard.readText()).trim().slice(0,80);$('mint').focus();notice('Address pasted. Tap Check when ready.');}
 catch{$('mint').focus();notice('Clipboard access isn’t available. Touch and hold the input to paste.');}
});
document.addEventListener('click',e=>{const button=e.target.closest('button[data-action]');if(button)action(button.dataset.action);});
$('receipt-dialog').addEventListener('close',()=>{$('result').querySelector('[data-action="receipt"]')?.focus({preventScroll:true});});
window.addEventListener('pagehide',()=>{epoch.cancel();clearTimers();current=null;});
if(isPreview||isTest){
 $('preview-banner').hidden=false;$('preview-banner').textContent=isTest?'DEMO / SYNTHETIC SERVICE TEST · no authentic source data':'OFFLINE DESIGN PREVIEW · no source calls';
 if(isPreview){$('review-tools').hidden=false;$('privacy-detail').textContent='This downloaded preview makes no source requests. Try Freenet opens a supplied historical reference.';}
}
if(isPreview){
 $('scenario').addEventListener('change',e=>{if(!e.target.value)return;epoch.cancel();clearTimers();fixtureId=e.target.value;lastMint='';show(example(fixtureId));});
 $('reference').addEventListener('click',()=>{epoch.cancel();clearTimers();fixtureId='reference';lastMint='';show(example('reference'));});
 $('demo-error').addEventListener('click',()=>{epoch.cancel();clearTimers();lastMint=KNOWN_MINT;showError(422);});
}
