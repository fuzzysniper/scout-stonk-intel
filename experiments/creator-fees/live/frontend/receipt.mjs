import {answer,percent,utc} from './model.mjs';
export const escapeHTML=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const SHEEP='M17 21C16 16 19 12 24 12C24 7 30 6 33 10C38 6 44 9 44 14C49 14 51 18 48 22L60 21C60 26 56 29 54 29L54 33L51 33L51 36L47 36L47 29L44 30L44 39C43 49 39 56 32 56C25 56 20 49 19 39L18 29C10 32 5 29 4 21L17 23Z';
export function receiptLines(v,now){
 const a=answer(v,now),synthetic=['synthetic','no-sharing'].includes(v.mode);
 const lines=['UNFARMD / SCOUT — FOLLOW THE FEES',
  synthetic?'DEMO / SYNTHETIC — fictional evidence':v.mode==='reference'?'SUPPLIED HISTORICAL REFERENCE — not current or independently reproduced':'LOCAL SERVICE RESULT — RPC-reported; not independent consensus proof',
  v.name+' — '+v.identityNote,'Mint: '+v.mint,'State: '+a.age.label,
  ...v.recipients.map(r=>percent(r.bps)+' → '+(r.name||'Unidentified wallet')+(r.address?' ['+r.address+']':' [recipient address not supplied]')),
  ...(v.recipients.length?[]:['Allocation unknown.']),
  a.authority,'Observed: '+utc(v.observedAt)+(v.mode==='reference'?' (date precision)':''),
  'Retrieved: '+utc(v.fetched),'Slot: '+(v.slot??'Unknown'),'Source: '+v.source,
  ...(v.contradiction?['CONTRADICTED: '+v.contradiction]:[]),
  a.alert.title+': '+a.alert.text,...v.unknowns,
  'Allocation ≠ processor settlement ≠ beneficiary bank receipt.',
  v.scope,'No official endorsement or investment recommendation.'];
 return lines;
}
export const receiptText=(v,now)=>receiptLines(v,now).join('\n');
function wrapText(s,width){
 const lines=[];let line='';
 for(const word of s.split(/\s+/)){
  let rest=word;
  if(line&&(line+' '+rest).length>width){lines.push(line);line='';}
  while(rest.length>width){if(line){lines.push(line);line='';}lines.push(rest.slice(0,width));rest=rest.slice(width);}
  line+=(line?' ':'')+rest;
 }
 if(line)lines.push(line);return lines;
}
export function receiptSVG(v,now){
 const lines=receiptLines(v,now).flatMap((s,i)=>wrapText(s,70).map(text=>({text,heading:i===0,mode:i===1})));
 const height=120+lines.reduce((n,l)=>n+(l.heading?46:l.mode?38:30),0);
 let y=56;
 const text=lines.map(l=>{const node='<text x="38" y="'+y+'" fill="'+(l.mode?'#e9c68b':l.heading?'#e9efe9':'#bcc8c0')+
  '" font-family="system-ui, sans-serif" font-size="'+(l.heading?24:18)+'" font-weight="'+(l.heading||l.mode?700:400)+'">'+escapeHTML(l.text)+'</text>';y+=l.heading?46:l.mode?38:30;return node;}).join('');
 return '<svg xmlns="http://www.w3.org/2000/svg" width="840" height="'+height+'" viewBox="0 0 840 '+height+'"><rect width="840" height="'+height+'" fill="#0c1110"/>'+
 '<path d="'+SHEEP+'" transform="translate(744 22) scale(.8)" fill="#bbd9c7"/>'+text+'</svg>';
}
