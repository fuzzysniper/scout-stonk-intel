import {isMint,fresh,clean} from './model.mjs';
import {esc,time,short,usd} from './view.mjs';
export const B_HEAD='10502e3a5168be5f6408235b49024c31933f634d';
const states=['ACTIVE DISTRIBUTION','ABSORBING SUPPLY','DISTRIBUTION SLOWING','POSSIBLE EXHAUSTION','INDEPENDENT ACCUMULATION','EXPANSION','FAILED RECOVERY','INSUFFICIENT EVIDENCE'];
const raw=x=>typeof x==='string'&&/^(0|[1-9]\d{0,79})$/.test(x);
const need=(x,m)=>{if(!x)throw Error(m);};
export function adaptIntelligence(x,mint,now,{synthetic=false}={}){
 const unknown=reason=>({state:'INSUFFICIENT EVIDENCE',reason,status:'UNKNOWN',at:null,inventory:null,trend:'Unknown',distributor:'Unknown',market:'Unknown',accumulatingCount:null,accumulators:[],retention:[],receipts:[],gaps:[reason],synthetic});
 try{
  need(x?.version==='wave-intelligence/2','B output unavailable');
  need(JSON.stringify(x).length<=1000000,'B report too large');
  need(x.activate===false&&x.genuineProspectiveSamples===0&&x.evidenceConfidence?.probability===null,'Invalid B safety fields');
  need(x.mint===mint&&isMint(mint)&&isMint(x.pool)&&isMint(x.quoteMint),'B identity mismatch');
  need(x.synthetic===synthetic&&states.includes(x.primaryState),'B mode or state mismatch');
  need(Number.isSafeInteger(x.observedAt)&&x.observedAt>0&&x.observedAt<=now+15000,'B observation time invalid');
  need(Array.isArray(x.evidence)&&x.evidence.length<=500&&Array.isArray(x.signalReasons)&&Array.isArray(x.limitations)&&Array.isArray(x.dataCoverage?.gaps),'B evidence shape invalid');
  const seen=new Set();
  for(const r of x.evidence){
   need(/^[A-Za-z0-9_-]{1,80}$/.test(r.id)&&!seen.has(r.id)&&r.mint===mint&&r.quoteMint===x.quoteMint&&(r.pool===null||isMint(r.pool))&&/^[a-f0-9]{64}$/.test(r.bodySha256),'B receipt identity invalid');
   need(Number.isSafeInteger(r.receivedAt)&&r.receivedAt>0&&r.receivedAt<=x.observedAt&&(r.sourceAt===null||Number.isSafeInteger(r.sourceAt)&&r.sourceAt>0&&r.sourceAt<=r.receivedAt),'B receipt clock invalid');
   need(synthetic||r.synthetic!==true&&r.sourceType!=='synthetic','Mixed synthetic receipt');seen.add(r.id);
  }
  const current=fresh(x.observedAt,now);
  // This exact B release cannot authenticate genuine input. Never lift its promotion hold.
  const trustedDemo=synthetic&&x.evidenceConfidence.state==='synthetic_test_only'&&x.dataCoverage.valid===true&&seen.size>0;
  need(synthetic||x.primaryState==='INSUFFICIENT EVIDENCE','Unapproved genuine promotion');
  const usable=current&&trustedDemo,inv=x.remainingInventory;
  if(inv){need(inv.asOf===x.observedAt&&Array.isArray(inv.reconciliationIssues)&&raw(inv.denominatorSupplyRaw),'B inventory invalid');
   for(const k of ['raw','verifiedSellableRaw'])need(inv[k]===null||raw(inv[k]),'B raw units invalid');
   need(inv.raw===null||inv.verifiedSellableRaw===null||BigInt(inv.verifiedSellableRaw)<=BigInt(inv.raw),'B inventory conflict');}
  const win=x.distributionVelocity?.['15m'];
  if(win){need(win.end===x.observedAt&&Number.isSafeInteger(win.start)&&win.end-win.start===900000&&typeof win.complete==='boolean'&&typeof win.attributionComplete==='boolean'&&['observed','incomplete'].includes(win.state)&&Array.isArray(win.evidenceIds)&&win.evidenceIds.every(id=>seen.has(id)),'B distribution window invalid');need(win.grossSoldRaw===null||raw(win.grossSoldRaw),'B sold amount invalid');}
  const a=x.independentAccumulation,ret=x.whaleRetention;
  need(!a||Array.isArray(a.selected)&&a.selected.length<=1000&&a.selected.every(r=>isMint(r.wallet)),'B wallet rows invalid');
  need(!ret||Array.isArray(ret.rows)&&ret.rows.length<=1000&&ret.rows.every(r=>isMint(r.wallet)),'B retention rows invalid');
  return {state:usable?x.primaryState:'INSUFFICIENT EVIDENCE',status:!current?'STALE':synthetic?'SYNTHETIC':'UNVERIFIED',at:x.observedAt,synthetic,
   inventory:usable&&inv&&!inv.reconciliationIssues.length?inv.verifiedSellableRaw:null,decimals:x.baseDecimals,
   reason:usable?clean(x.distributionTrend?.interpretation,220):!current?'Stale evidence; current direction is unknown.':'A source authentication is pending; genuine conclusions remain unknown.',
   trend:usable&&x.distributionTrend?x.distributionTrend.slowing?'Slowing · not exhausted':'No persistent slowing established':'Unknown',
   distributor:usable&&win?.complete&&win.attributionComplete&&win.grossSoldRaw!==null?win.grossSoldRaw==='0'?'No attributed sales in covered 15m':'Attributed selling observed · 15m':'Unknown',
   market:'General market selling is not independently quantified by this output.',
   accumulatingCount:usable&&a?.state==='observed'&&a.supported===true&&Number.isSafeInteger(a.repeatRetainingBuyers)&&a.repeatRetainingBuyers>=0?a.repeatRetainingBuyers:null,accumulators:usable&&a?.state==='observed'?a.selected:[],retention:usable?ret?.rows||[]:[],
   receipts:x.evidence.map(r=>({...r,source:clean(r.source),id:r.id})),gaps:[...x.dataCoverage.gaps,...x.limitations].map(s=>clean(s,300)),sample:0};
 }catch(e){return unknown(e.message);}
}
function amount(b){if(b.inventory===null)return 'Unknown';if(!Number.isInteger(b.decimals)||b.decimals<0||b.decimals>18)return b.inventory+' base units';const s=b.inventory.padStart(b.decimals+1,'0');return (b.decimals?s.slice(0,-b.decimals)+'.'+s.slice(-b.decimals):s)+' tokens';}
export function intelligenceBrief(b){
 return '<section class="supply b-intelligence" aria-label="B distribution intelligence"><p class="eyebrow">'+esc(b.synthetic?'DEMO / SYNTHETIC · B engine':'UNVERIFIED B REPORT')+'</p><h2 class="supply-state '+(['ACTIVE DISTRIBUTION','FAILED RECOVERY'].includes(b.state)?'adverse':'uncertain')+'">'+esc(b.state)+'</h2><p class="take">'+esc(b.reason)+'</p><dl class="tracking-health"><div><dt>Who is still selling?</dt><dd>'+esc(b.distributor)+'</dd></div><div><dt>Remaining sellable inventory</dt><dd>'+esc(amount(b))+'</dd></div><div><dt>Who is accumulating?</dt><dd>'+esc(b.accumulatingCount!==null?b.accumulatingCount+' repeat retaining buyers reported by B':'Unknown')+'</dd></div><div><dt>Distribution trend</dt><dd>'+esc(b.trend)+'</dd></div></dl><p class="market-clock muted">'+esc(b.status)+' · '+esc(time(b.at))+'</p><p class="unknown">'+esc(b.market)+'</p>'+
 '<details><summary>Wallet intelligence</summary><p>Genuine prospective sample: 0. Verified historical trading performance: unavailable. B does not supply wallet P&amp;L or a complete trading history.</p>'+
 b.accumulators.map(r=>'<p>'+esc(short(r.wallet))+' · monitored candidate, not a verified profitable trader</p><code>'+esc(r.wallet)+'</code>').join('')+
 b.retention.map(r=>'<p>'+esc(short(r.wallet))+' · '+esc(r.cohort)+' · current balance '+esc(r.currentRaw??'Unknown')+' base units</p>').join('')+
 '<p>Exiting wallets: unestablished. Reduced retention is not proof of a sale. Relationship coverage does not establish common ownership.</p></details>'+
 '<details><summary>B evidence &amp; limitations</summary>'+b.receipts.map(r=>'<article class="receipt"><strong>'+esc(r.id)+' · '+esc(r.source)+'</strong><p>'+esc(time(r.sourceAt))+' · received '+esc(time(r.receivedAt))+'</p><code>'+esc(r.bodySha256)+'</code><p>Original transaction/account locator is not supplied by this B output.</p></article>').join('')+b.gaps.map(s=>'<p class="unknown">'+esc(s)+'</p>').join('')+'</details></section>';
}
export function intelligenceCard(r,b){
 return '<article class="candidate compact-card"><div class="card-top"><strong>'+esc(r.symbol)+'</strong><span>'+esc(usd(r.marketCap))+' MC</span></div><p class="signal-line '+(['ACTIVE DISTRIBUTION','FAILED RECOVERY'].includes(b.state)?'adverse':'uncertain')+'">'+esc(b.state)+'</p><p>'+esc(b.reason)+'</p><p class="muted">Sellable inventory: '+esc(amount(b))+'<br>Distribution: '+esc(b.trend)+'</p><small>'+esc(b.status)+' · '+esc(time(b.at))+'</small><button data-inspect="'+esc(r.mint)+'">Inspect</button></article>';
}
export function didiHistorical(){return '<div class="detail-body"><h1 tabindex="-1">DIDI</h1><p class="warning">HISTORICAL CASE · EVIDENCE UNAVAILABLE</p><p>No exact mint, observation time, inventory or transaction receipts were supplied. No identity or distribution claim can be established.</p><p class="unknown">Sellers · inventory · accumulation · trend: Unknown.</p><button data-exit-historical>Exit historical case</button></div>';}
