// Frontend seam for the existing unversioned live/lookup.mjs response.
// Never imports the lookup module or acquires provider data.
export const KNOWN_MINT='4fLuSiBTiMsJRmYqnY5sGuVsaDR7UwRt3cZTur4npump';
export const MAX_AGE=120000; // Existing two-minute display policy; not provider SLA.
const alphabet='123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
export function validMint(s){
 if(typeof s!=='string'||s.length<32||s.length>44)return false;
 let n=0n;for(const c of s){const i=alphabet.indexOf(c);if(i<0)return false;n=n*58n+BigInt(i);}
 let bytes=0;while(n){bytes++;n>>=8n;}
 return bytes+(s.match(/^1*/)?.[0].length||0)===32;
}
export function amount(s,places=9){
 if(s===null||s===undefined)return null;
 if(typeof s!=='string'||s.length>42||!new RegExp('^(0|[1-9][0-9]*)(\\.[0-9]{1,'+places+'})?$').test(s))throw Error('Unsupported amount');
 const [a,b='']=s.split('.');return BigInt(a)*10n**BigInt(places)+BigInt(b.padEnd(places,'0'));
}
export function exact(n,places=9){
 if(n===null)return null;
 const base=10n**BigInt(places),fraction=(n%base).toString().padStart(places,'0').replace(/0+$/,'');
 return (n/base).toString()+(fraction?'.'+fraction:'');
}
export function pretty(s,places=9,max=4){
 if(s===null||s===undefined)return 'Unknown';
 const n=amount(s,places),denom=10n**BigInt(places),whole=n/denom;
 const frac=(n%denom).toString().padStart(places,'0').slice(0,max).replace(/0+$/,'');
 if(n>0n&&whole===0n&&!frac)return '<0.'+'0'.repeat(max-1)+'1';
 return whole.toString().replace(/\B(?=(\d{3})+(?!\d))/g,',')+(frac?'.'+frac:'');
}
export const shortMint=s=>s.slice(0,5)+'…'+s.slice(-5);
export const percent=bps=>(bps/100).toFixed(2).replace(/\.?0+$/,'')+'%';
export const utc=s=>s===null?'Unknown':s.replace('T',' ').replace('.000Z',' UTC').replace(/Z$/,' UTC');
function clock(s){
 if(s===null)return null;
 if(typeof s!=='string'||!/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{3})?Z$/.test(s)||!Number.isFinite(Date.parse(s)))throw Error('Unsupported observation clock');
 if(new Date(s).toISOString().replace('.000Z','Z')!==s.replace('.000Z','Z'))throw Error('Invalid calendar clock');
 return s;
}
export function adaptService(raw,mint,mode='live'){
 if(!['live','synthetic'].includes(mode)||!validMint(mint)||!raw||raw.mint!==mint)throw Error('Result does not match the requested mint');
 if('mode' in raw||'sourceMode' in raw||'synthetic' in raw)throw Error('Unexpected source-mode envelope');
 if(!Number.isSafeInteger(raw.slot)||raw.slot<=0||typeof raw.adminRevoked!=='boolean')throw Error('Unsupported service envelope');
 const observedAt=clock(raw.blockTime),fetched=clock(raw.fetched);
 if(!Array.isArray(raw.recipients)||raw.recipients.length<1||raw.recipients.length>10)throw Error('No supported sharing evidence');
 const seen=new Set();
 const recipients=raw.recipients.map(r=>{
  if(!validMint(r.address)||seen.has(r.address)||!Number.isInteger(r.bps)||r.bps<=0||r.bps>10000)throw Error('Invalid recipient');
  seen.add(r.address);return {address:r.address,bps:r.bps,name:null,kind:'wallet'};
 });
 if(recipients.reduce((s,r)=>s+r.bps,0)!==10000)throw Error('Allocation does not total 100%');
 const ids={};for(const k of ['config','pool','swapVault','bondingVault']){
  if(!validMint(raw.ids?.[k]))throw Error('Missing account identity');ids[k]=raw.ids[k];
 }
 let beneficiary=null;
 if(raw.beneficiary!==null){
  const b=raw.beneficiary,member=recipients.find(r=>r.address===b?.address);
  if(!b||!member||b.bps!==member.bps||typeof b.name!=='string'||!b.name.trim()||b.name.length>160||
    !validMint(b.config)||typeof b.id!=='string'||b.id.length>128||!/^[a-zA-Z0-9-]+$/.test(b.id))throw Error('Beneficiary binding unavailable');
  amount(b.total);amount(b.net,6);
  if(b.count!==null&&(!Number.isSafeInteger(b.count)||b.count<0))throw Error('Invalid settlement count');
  beneficiary={address:b.address,bps:b.bps,name:b.name.trim(),config:b.config,id:b.id,
   ein:typeof b.ein==='string'?b.ein.slice(0,64):null,total:b.total??null,net:b.net??null,count:b.count,last:clock(b.last)};
  member.name=beneficiary.name;member.kind='relay';
 }
 amount(raw.wrapped);amount(raw.sol);
 const unclaimed=raw.wrapped!==null&&raw.wrapped!==undefined&&raw.sol!==null&&raw.sol!==undefined
  ?exact(amount(raw.wrapped)+amount(raw.sol)):null;
 return {version:'fee-view/1',mode,mint,
  name:mode==='synthetic'?'DEMO TOKEN':mint===KNOWN_MINT?'FREENET':'Token',
  identityNote:mode==='synthetic'?'Fictional token and values':mint===KNOWN_MINT?'Known example label · token metadata not verified':'Exact mint identity · token metadata unavailable',
  observedAt,fetched,slot:raw.slot,adminRevoked:raw.adminRevoked,recipients,beneficiary,ids,
  unclaimed,wrapped:raw.wrapped??null,sol:raw.sol??null,contradiction:null,
  source:beneficiary?'Solana public RPC · finalized requested; Donate.gg beneficiary / settlement':'Solana public RPC · finalized requested; beneficiary evidence unavailable',
  unknowns:['Beneficiary bank receipt unknown.','Official endorsement unknown.','Complete lifetime fee history unverified.'],
  scope:'Snapshot allocation only. Relay counter is not a complete lifetime ledger. Processor settlement is not a bank receipt.'};
}
export function freshness(view,now){
 if(view.mode==='reference')return {kind:'reference',label:'SUPPLIED HISTORICAL REFERENCE · not independently reproduced'};
 if(view.mode==='no-sharing')return {kind:'unknown',label:'DEMO / SYNTHETIC · no sharing evidence'};
 const t=Date.parse(view.observedAt),f=Date.parse(view.fetched);
 if(!Number.isFinite(now)||!Number.isFinite(t)||!Number.isFinite(f)||t>now+30000||f>now+30000||t>f+30000)return {kind:'unknown',label:'Observation time unavailable or inconsistent'};
 if(now-t>=MAX_AGE||now-f>=MAX_AGE)return {kind:'stale',label:'STALE · last observation, not current'};
 return {kind:'current',label:view.mode==='synthetic'?'DEMO / SYNTHETIC · fictional snapshot':'RPC-reported finalized · snapshot'};
}
export function answer(view,now){
 const age=freshness(view,now),b=view.beneficiary;
 const uncertain=['stale','unknown'].includes(age.kind);
 const allocation=uncertain?'Last observed creator-fee allocation':'Creator fees routed to';
 const headline=b?percent(b.bps):view.recipients.length===1?'100%':view.recipients.length+' recipients';
 const destination=b?b.name:view.recipients.length===1?'One wallet. Identity unknown.':'Split across '+view.recipients.length+' wallets';
 const authority=view.adminRevoked===null?'Creator administration unknown.':
  (uncertain?'At observation: ':'')+'Creator administration '+(view.adminRevoked?'revoked.':'active — routing can change.');
 const alert=view.contradiction?{tone:'red',title:'Claim contradicted',text:view.contradiction}:
  view.adminRevoked===false?{tone:'red',title:'Routing can change',text:'Creator administration remains active. This is not proof of malicious intent.'}:
  uncertain?{tone:'amber',title:age.kind==='stale'?'Snapshot expired':'Current routing unknown',text:'Recheck before relying on this allocation.'}:
  b&&b.bps<10000?{tone:'amber',title:'Only '+percent(b.bps)+' reaches this relay',text:'The remaining '+percent(10000-b.bps)+' is allocated to other wallets.'}:
  {tone:'gray',title:'Allocation ≠ receipt',text:'A fee route is not proof of a bank deposit or endorsement.'};
 return {age,allocation,headline,destination,authority,alert};
}
export function lookupError(status){
 if(status===429)return {title:'Give it a moment.',text:'The local service is rate-limited. Wait a few seconds, then retry.',retry:true};
 if(status===422)return {title:'No verified fee route.',text:'This may be an unsupported split, no active sharing, or unavailable evidence. We cannot distinguish those from this response.',retry:true};
 if(status===403||status===404)return {title:'Open the local service.',text:'This interface needs ORACLE’s existing loopback service. No hosted lookup is configured.',retry:false};
 return {title:'The check didn’t finish.',text:'The service could not return a matching result. Nothing here establishes safety or fraud.',retry:true};
}
export class RequestEpoch {
 constructor(makeAbort=()=>new AbortController()){this.id=0;this.abort=null;this.makeAbort=makeAbort;}
 begin(){this.cancel();this.abort=this.makeAbort();return {id:this.id,signal:this.abort.signal};}
 current(id){return id===this.id;}
 cancel(){this.id++;this.abort?.abort();this.abort=null;}
}
