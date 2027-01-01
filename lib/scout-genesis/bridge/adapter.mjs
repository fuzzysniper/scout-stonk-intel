import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {mint,integer,validateEvidence} from '../protocol.mjs';
import {need} from '../crypto.mjs';
import {validateBridgeEvidence} from './evidence.mjs';
import {READ_PROFILE} from './read-profile.mjs';

export const BRIDGE_VERSION='genesis-live-bridge/1';
export const ADAPTER_PIN=Object.freeze(JSON.parse(readFileSync(new URL('./pins.json',import.meta.url),'utf8')));
Object.freeze(ADAPTER_PIN.files);
export const READ_TIMEOUT_MS=READ_PROFILE.timeoutMs;
const MAX_BYTES=262144;
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
const freeze=x=>{if(x&&typeof x==='object'){for(const v of Object.values(x))freeze(v);Object.freeze(x);}return x;};
const loaded=new WeakSet();

/** Local, trusted assembly path only; never a URL or browser input. Load exact published A bytes.
 * Import alone performs no network I/O. A observe() is NOT called by the transport: its pure
 * decoder is reused behind B's bounded read, since observe() cannot receive our budgeted fetch. */
export async function loadPinnedAdapter(directory){
 for(const [file,hash] of Object.entries(ADAPTER_PIN.files))need(digest(readFileSync(resolve(directory,file)))===hash,'genesis_bridge_source_pin');
 const protocol=await import(pathToFileURL(resolve(directory,'protocol.mjs')).href);
 const adapter=await import(pathToFileURL(resolve(directory,'adapter.mjs')).href);
 const value=Object.freeze({protocol,adapter});loaded.add(value);return value;
}

/** Actual A genesis/1, deliberately limited to details=false. No invented A field names.
 * Optional DEX/index evidence and marginal SOL marks are not executable prices or net returns. */
export function normalizeGenesis(e,{published,mint:expected,startedAt,receivedAt,now,due,deadline,synthetic=false,rights}){
 need(loaded.has(published)&&mint(expected),'genesis_bridge_pinned_decoder');
 const {protocol:p,adapter:a}=published;
 need(e&&e.version==='genesis/1'&&e.mint===expected&&e.snapshot?.mint===expected,'genesis_bridge_identity');
 need(integer(startedAt)&&integer(receivedAt)&&integer(now)&&startedAt>=due&&startedAt<=receivedAt&&receivedAt<=deadline&&receivedAt<=now&&now-receivedAt<=3000,'genesis_bridge_window');
 need(e.receivedAt===receivedAt&&e.sourceAt===null&&e.priceVerified===false&&Array.isArray(e.quotes)&&e.quotes.length===0&&e.graduation===null,'genesis_bridge_unverified_economics');
 need(synthetic?rights==='synthetic':rights==='private-research-approved','genesis_bridge_rights');
 const s=e.snapshot,observedAt=Date.parse(s.observedAt);
 need(integer(observedAt)&&observedAt>=startedAt&&observedAt<=receivedAt&&new Date(observedAt).toISOString()===s.observedAt,'genesis_bridge_source_receipt');
 need(e.stage===s.stage&&['PRE_BOND','MIGRATING','POST_BOND','UNKNOWN'].includes(s.stage),'genesis_bridge_stage');
 const {addresses}=p.pumpKeys(expected);
 const pool=s.stage==='PRE_BOND'?addresses[1]:s.stage==='POST_BOND'?addresses[2]:null;
 need(e.pool===pool&&s.pool===(s.stage==='POST_BOND'?pool:null)&&e.quoteMint===s.quote,'genesis_bridge_venue');
 need(s.stage==='UNKNOWN'?s.quote===null:s.quote===p.WSOL,'genesis_bridge_quote');
 need(s.stage==='UNKNOWN'?s.curve===null:s.curve===addresses[1],'genesis_bridge_curve');
 need(s.execution===null&&Object.keys(e.market).length===0&&e.flow===null&&e.marketError===null,'genesis_bridge_details_not_admitted');
 need(Array.isArray(e.sources)&&e.sources.length===(s.stage==='UNKNOWN'?0:1),'genesis_bridge_sources');
 const known=s.stage!=='UNKNOWN';
 if(known){
  need(integer(s.slot)&&s.slot>0&&s.proof?.commitment==='finalized'&&s.proof.revision===p.revision,'genesis_bridge_finality');
  const source=e.sources[0];need(source.id==='solana-finalized'&&source.receivedAt===observedAt&&source.responseHash===s.proof.responseSha256,'genesis_bridge_source_hash');
  // Verify the exact account set, owners and reviewed layout lengths; no ticker or alternate pool.
  const token=s.proof.accounts?.[0]?.owner;
  need(['TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA','TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb'].includes(token),'genesis_bridge_token_program');
  const bi=token.startsWith('Tokenkeg')?4:5;
  const required=known&&s.stage==='POST_BOND'?[0,1,3,2,bi,6]:[0,1,3];
  need(s.proof.accounts.length===required.length,'genesis_bridge_account_set');
  const owners=[token,p.PUMP,p.AMM,p.PUMP,token,token,'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA'];
  for(let i=0;i<required.length;i++){
   const index=required[i],account=s.proof.accounts[i];need(account.address===addresses[index]&&account.owner===owners[index],'genesis_bridge_account_identity');
   const size=account.size;
   // Token-2022 permits the unextended SPL layouts too. A's pinned decoder already
   // checks extension account-type bytes when present; never infer an extension here.
   need(index===0?(size===82||(token.startsWith('Tokenz')&&size>=166)):index===1?size===206:index===3?size===1104:index===2?[287,301].includes(size):index===5?size>=165:size===165,'genesis_bridge_account_layout');
  }
 }
 need(e.priceSol===a.mark(s),'genesis_bridge_reserve_mark');
 // No block timestamp exists in this contract. Do not relabel receipt time or slot as source time.
 const source=e.sources[0];
 const info={version:BRIDGE_VERSION,adapterCommit:ADAPTER_PIN.commit,mint:expected,stage:s.stage,pool,quoteMint:s.quote,curve:s.curve,
  slot:known?s.slot:null,finality:known?'finalized':'unavailable',sourceAt:null,requestStartedAt:startedAt,receivedAt,finalizedReceivedAt:observedAt,
  responseHash:source?.responseHash??null,accounts:known?s.proof.accounts:[],reserveMarkSol:e.priceSol,markKind:'marginal-reserve-ratio-not-executable',
  economics:'unavailable',reason:known?null:'unverified_or_unavailable'};
 validateBridgeEvidence(info);
 const n={version:'genesis-normalized/1',synthetic,mint:expected,stage:s.stage,state:known?'observed':'unavailable',pool,quoteMint:s.quote,receivedAt,sourceAt:null,
  sources:source?[{...source,rights}]:[],priceUsd:null,priceVerified:false,liquidityUsd:null,ageMs:null,classification:'INSUFFICIENT EVIDENCE',ruleVersion:BRIDGE_VERSION,quotes:[],graduation:null,adapterEvidence:info};
 // An UNKNOWN parsed receipt without source bytes is not a successful observation. The bounded
 // transport below supplies its real response hash; direct unknown A results remain failures.
 need(n.sources.length>0,'genesis_bridge_missing_source_bytes');
 return freeze(validateEvidence(n,{mint:expected,now,due,deadline,synthetic}));
}

/** Assembly requires a separately approved fixed-provider request port. No global fetch fallback.
 * request receives one fixed finalized getMultipleAccounts plan. No index/DEX/transaction methods.
 * OFF performs zero I/O; production runtime bind and database source gates remain unchanged/OFF. */
export function createBridgeBinding({published,enabled=false,request,rights=null,synthetic=false,clock=Date.now}={}){
 need(loaded.has(published),'genesis_bridge_pinned_decoder');
 if(synthetic)need(process.env.NODE_ENV==='test'&&rights==='synthetic','genesis_bridge_synthetic');
 const receipts=new WeakMap();
 const transport=Object.freeze({read:async(key,{mint:expected,signal})=>{
  need(enabled&&typeof request==='function'&&(synthetic?rights==='synthetic':rights==='private-research-approved'),'genesis_bridge_off_or_rights');
  need(key==='state'&&mint(expected)&&signal&&!signal.aborted,'genesis_bridge_read_plan');
  const startedAt=clock(),addresses=published.protocol.pumpKeys(expected).addresses;
  let response;try{response=await request(freeze({method:'getMultipleAccounts',params:[addresses,{encoding:'base64',commitment:'finalized'}]}),signal);}catch{throw Error('genesis_bridge_transport');}
  if(signal.aborted){await response?.body?.cancel().catch(()=>{});throw Error('genesis_bridge_aborted');}
  if(response?.status===429){await response.body?.cancel();const err=Error('genesis_bridge_rate_limited');err.code=429;throw err;}
  if(!(response?.status===200&&response.body&&Number(response.headers.get('content-length')??0)<=MAX_BYTES)){await response?.body?.cancel().catch(()=>{});throw Error('genesis_bridge_http');}
  const reader=response.body.getReader(),chunks=[];let size=0;
  const onAbort=()=>{reader.cancel().catch(()=>{});};signal.addEventListener('abort',onAbort,{once:true});
  try{for(;;){signal.throwIfAborted();const {done,value}=await reader.read();if(done)break;size+=value.byteLength;need(size<=MAX_BYTES,'genesis_bridge_response_bound');chunks.push(value);}}finally{signal.removeEventListener('abort',onAbort);await reader.cancel().catch(()=>{});reader.releaseLock();}
  signal.throwIfAborted();const raw=Buffer.concat(chunks),receivedAt=clock();need(receivedAt>=startedAt,'genesis_bridge_clock_rollback');
  let parsed;try{parsed=JSON.parse(new TextDecoder('utf8',{fatal:true}).decode(raw));}catch{throw Error('genesis_bridge_json');}
  if(parsed?.jsonrpc==='2.0'&&parsed.id===1&&parsed.error?.code===429){const err=Error('genesis_bridge_rate_limited');err.code=429;throw err;}
  need(parsed?.jsonrpc==='2.0'&&parsed.id===1&&!parsed.error,'genesis_bridge_rpc');
  let snapshot;try{snapshot=published.protocol.readSnapshot(expected,parsed.result);}catch{throw Error('genesis_bridge_unverified_venue');}
  snapshot={...snapshot,proof:{...snapshot.proof,responseSha256:digest(raw)},observedAt:new Date(receivedAt).toISOString(),elapsedMs:receivedAt-startedAt};
  const e={version:'genesis/1',mint:expected,stage:snapshot.stage,pool:snapshot.stage==='PRE_BOND'?snapshot.curve:snapshot.pool,quoteMint:snapshot.quote,snapshot,receivedAt,sourceAt:null,priceVerified:false,quotes:[],graduation:null,market:{},flow:null,sources:[{id:'solana-finalized',receivedAt,responseHash:digest(raw)}],marketError:null,priceSol:published.adapter.mark(snapshot)};
  const token=Object.freeze({version:BRIDGE_VERSION});receipts.set(token,{e,expected,startedAt,receivedAt});return token;
 }});
 const source=Object.freeze({capture:async(ctx,read)=>{
  const token=await read('state'),r=receipts.get(token);need(r&&r.expected===ctx.mint,'genesis_bridge_receipt_identity');receipts.delete(token);
  // Worker supplies its exact SQL job window, never browser clocks or caller-selected tolerances.
  const normalized=normalizeGenesis(r.e,{published,mint:ctx.mint,startedAt:r.startedAt,receivedAt:r.receivedAt,now:clock(),due:ctx.dueAt,deadline:ctx.deadline,synthetic,rights}),next=normalized.adapterEvidence;
  const phase={PRE_BOND:0,MIGRATING:1,POST_BOND:2};
  for(const item of ctx.previous??[]){
   const prior=item.evidence?.adapterEvidence;if(!prior)continue;validateBridgeEvidence(prior);
   need(prior.mint===next.mint&&next.slot>=prior.slot,'genesis_bridge_slot_regression');
   need(phase[next.stage]>=phase[prior.stage],'genesis_bridge_phase_regression');
   if(next.slot===prior.slot)need(next.stage===prior.stage&&next.pool===prior.pool&&next.quoteMint===prior.quoteMint&&JSON.stringify(next.accounts)===JSON.stringify(prior.accounts),'genesis_bridge_same_slot_conflict');
  }
  return normalized;
 }});
 return Object.freeze({version:BRIDGE_VERSION,readProfile:READ_PROFILE,source,transport,readTimeoutMs:READ_TIMEOUT_MS,sourceGo:false});
}
