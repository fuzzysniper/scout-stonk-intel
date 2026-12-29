import {isMint,project,FREENET} from './contract.mjs';
import {benchmark,scenarios,manualReport} from './fixtures.mjs';
import {renderReport} from './view.mjs';
const content=document.querySelector('#content'), feedback=document.querySelector('#feedback'), mode=document.querySelector('#mode');
function show(report) {
  const view=project(report,report.asOf);
  document.querySelector('#scenarios').value=report.id??'';
  const input=document.querySelector('#mint');
  input.removeAttribute('aria-invalid');
  input.value=report.receipts.length?'':report.mint;
  mode.textContent=view.notice;
  content.innerHTML=renderReport(view);
  if(!report.receipts.length && report.mode==='supplied-reference' && report.mint===FREENET){
    const open=document.createElement('button');
    open.textContent='View Freenet snapshot · Dec 28, 2026';
    open.className='secondary';
    open.addEventListener('click',()=>show(benchmark));
    content.querySelector('section').append(open);
  }
  document.querySelector('#address-entry').open=false;
  document.querySelector('#examples').open=false;
  feedback.textContent='';
  window.scrollTo(0,0);
  document.querySelector('#result-title').focus({preventScroll:true});
}
document.querySelector('#reference').addEventListener('click',()=>show(benchmark));
document.querySelector('#scenarios').addEventListener('change',event=>{
 const selected=scenarios.find(r=>r.id===event.target.value);
 if(selected)show(selected);
});
document.querySelector('#mint-form').addEventListener('submit',event=>{
 event.preventDefault();const input=document.querySelector('#mint');const mint=input.value.trim();
 if(!isMint(mint)){feedback.textContent='Enter a valid 32-byte Solana mint address. Nothing was queried.';input.setAttribute('aria-invalid','true');input.focus();return;}
 input.removeAttribute('aria-invalid');
 show(manualReport(mint));
 feedback.textContent=mint===FREENET?'Offline match found. Open the dated snapshot below.':'Address accepted. No original evidence is available offline.';
});
document.querySelector('#clear').addEventListener('click',()=>{
 content.innerHTML='<div class="empty"><h2>Where is the money going?</h2><p>Paste a mint to start. No live evidence is connected.</p></div>';
 document.querySelector('#mint').value='';document.querySelector('#mint').removeAttribute('aria-invalid');document.querySelector('#scenarios').value='';
 document.querySelector('#address-entry').open=true;
 mode.textContent='OFFLINE EXPERIMENT · NO LIVE VERIFICATION';feedback.textContent='Session cleared.';document.querySelector('#mint').focus();
});
content.addEventListener('click',async event=>{
 const button=event.target.closest('button');if(!button)return;
 if(button.hasAttribute('data-copy')){
  const input=document.querySelector('#exact-mint');
  try {if(!navigator.clipboard?.writeText)throw Error('Clipboard unavailable');await navigator.clipboard.writeText(input.value);feedback.textContent='Mint copied.';}
  catch {input.focus();input.select();feedback.textContent='Mint selected. Use your device’s Copy action.';}
 }
 if(button.dataset.evidence){
  const details=document.querySelector('#receipts');details.open=true;
  const target=document.getElementById('receipt-'+button.dataset.evidence.split(',')[0]);if(target){target.tabIndex=-1;target.focus();target.scrollIntoView({block:'center'});}
 }
});
