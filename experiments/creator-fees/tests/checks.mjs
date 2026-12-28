// Pure checks shared by Node and the tool V8 runner. No DOM or SDK execution is implied.
export function checks(api) {
 const results=[];const eq=(actual,expected)=>{if(JSON.stringify(actual)!==JSON.stringify(expected))throw Error(JSON.stringify({actual,expected}));};
 const ok=x=>{if(!x)throw Error('Assertion failed');};
 const throws=fn=>{let hit=false;try{fn();}catch{hit=true;}if(!hit)throw Error('Expected rejection');};
 const copy=x=>JSON.parse(JSON.stringify(x));
 const test=(name,fn)=>{fn();results.push(name);};
 const {benchmark,scenarios,project,validateReport,decimal,isMint,FREENET,validateAllocation,apportion,
 nativeClaimable,distributionTotal,settlementDifference,renderReport,donationFeePdaAdapter,donateSettlementAdapter,decodeLayout,layouts}=api;
 const a='11111111111111111111111111111112',b='11111111111111111111111111111113',c='11111111111111111111111111111114';
 test('known mint accepts exactly 32 decoded bytes',()=>ok(isMint(FREENET)));
 test('invalid alphabet and lengths rejected',()=>['','0'.repeat(44),'1'.repeat(31),'1'.repeat(33),'<script>'].forEach(x=>ok(!isMint(x))));
 test('supplied account references are syntactically valid, not derived',()=>Object.values(api.ACCOUNTS).forEach(x=>ok(isMint(x))));
 test('benchmark never upgrades supplied claims to VERIFIED',()=>ok(project(benchmark,benchmark.asOf).claims.every(c=>c.status==='UNKNOWN')));
 test('reference metrics remain UNKNOWN even when reported',()=>ok(project(benchmark,benchmark.asOf).metrics.every(c=>c.status==='UNKNOWN')));
 test('reference date precision and absent slot preserved',()=>{eq(benchmark.receipts[0].precision,'date');eq(benchmark.receipts[0].slot,null);});
 test('FREENET values match independent literals',()=>{const v=benchmark.metrics;eq(v[0].value,'22400546720');eq(v[1].value,'397637257440');eq(v[2].value,'1909000');eq(v[3].value,'2386250');eq(v[5].value,'43');});
 test('USD arithmetic difference is 4772.50, not a bank receipt',()=>eq(settlementDifference('2386250','1909000'),'477250'));
 test('net above gross fails closed',()=>throws(()=>settlementDifference('1','2')));
 test('unavailable money stays unavailable',()=>{eq(settlementDifference(null,'1'),null);eq(decimal(null),'Unknown');eq(nativeClaimable(null,'1'),null);});
 test('large amounts preserve integer precision',()=>eq(decimal('9007199254740993123'),'9007199254.740993123'));
 test('zero is rendered as zero',()=>eq(decimal('0'),'0'));
 test('negative and floating amounts rejected',()=>['-1','1.2',1,NaN,'01'].forEach(x=>throws(()=>decimal(x))));
 test('rent is excluded exactly',()=>eq(nativeClaimable('2039281','2039280'),'1'));
 test('below-rent balance is not silently zeroed',()=>throws(()=>nativeClaimable('1','2')));
 test('10000 BPS allocation accepted',()=>ok(validateAllocation([{address:a,bps:10000}])));
 test('duplicate shareholders rejected',()=>ok(!validateAllocation([{address:a,bps:5000},{address:a,bps:5000}])));
 test('invalid sum and fractional BPS rejected',()=>{ok(!validateAllocation([{address:a,bps:9999}]));ok(!validateAllocation([{address:a,bps:10000.1}]));});
 test('rounding retains dust instead of inventing recipient',()=>{const x=apportion('10',[{address:a,bps:3333},{address:b,bps:3333},{address:c,bps:3334}]);eq(x.shares.map(s=>s.amount),['3','3','3']);eq(x.remainder,'1');});
 test('internal sweeps excluded and duplicate receipts deduplicated',()=>{const e={id:'synthetic-tx:0',kind:'distribution',amount:'7',unit:'lamports',failed:false};eq(distributionTotal([e,e,{...e,id:'synthetic-tx:1',kind:'internal',amount:'7'}]).amount,'7');});
 test('conflicting duplicate transfer rejected',()=>{const e={id:'x',kind:'distribution',amount:'7',unit:'lamports',failed:false};throws(()=>distributionTotal([e,{...e,amount:'8'}]));});
 test('failed and unclassified transfers cannot enter totals',()=>{throws(()=>distributionTotal([{id:'x',kind:'distribution',amount:'1',unit:'lamports',failed:true}]));throws(()=>distributionTotal([{id:'x',kind:'unknown',amount:'1',unit:'lamports',failed:false}]));});
 for(const [id,status] of [['A','CONTRADICTED'],['B','CONTRADICTED'],['C','CONTRADICTED'],['D','CONTRADICTED'],['E','CONTRADICTED'],['F','UNKNOWN'],['G','VERIFIED'],['H','CONTRADICTED'],['I','STALE'],['J','VERIFIED']]){
  test('synthetic '+id+' first outcome '+status,()=>{const s=scenarios.find(s=>s.id===id),p=project(s,s.asOf);eq(p.claims.find(c=>!['bank','endorsement'].includes(c.id)).status,status);ok(p.notice.includes('DEMO / SYNTHETIC'));});
 }
 test('all synthetic examples keep bank receipt and endorsement unknown',()=>scenarios.forEach(s=>{const p=project(s,s.asOf);eq(p.claims.find(c=>c.id==='bank').status,'UNKNOWN');eq(p.claims.find(c=>c.id==='endorsement').status,'UNKNOWN');}));
 test('expiry invalidates supported conclusions at boundary',()=>{const s=scenarios.find(s=>s.id==='J');eq(project(s,'2030-01-02T09:15:00Z').claims.find(c=>c.id==='identity').status,'STALE');});
 test('future receipt cannot support a current claim',()=>{const s=copy(scenarios.find(s=>s.id==='J'));eq(project(s,'2030-01-02T08:00:00Z').claims.find(c=>c.id==='identity').status,'UNKNOWN');});
 test('missing clock cannot support a current claim',()=>{const s=copy(scenarios.find(s=>s.id==='J'));s.receipts[0].observedAt=null;eq(project(s,s.asOf).claims.find(c=>c.id==='identity').status,'UNKNOWN');});
 test('unknown receipt ID rejected',()=>{const s=copy(benchmark);s.claims[0].receiptIds=['not-found'];throws(()=>validateReport(s));});
 test('duplicate receipts rejected',()=>{const s=copy(benchmark);s.receipts.push(s.receipts[0]);throws(()=>validateReport(s));});
 test('mixed synthetic and supplied evidence rejected',()=>{const s=copy(benchmark);s.receipts[0].sourceType='synthetic';throws(()=>validateReport(s));});
 test('live mode cannot enter offline contract',()=>{const s=copy(benchmark);s.mode='live';throws(()=>validateReport(s));});
 test('invalid date rejected',()=>{const s=copy(benchmark);s.receipts[0].observedAt='no';throws(()=>validateReport(s));});
 test('manual mint does not load benchmark values',()=>{const p=project(api.manualReport(FREENET),'2026-12-28T00:00:00Z');eq(p.metrics.length,0);eq(p.receipts.length,0);ok(p.claims.every(c=>c.status==='UNKNOWN'));});
 test('donation adapter will not guess program seeds or balances',()=>{const r=donationFeePdaAdapter(api.ACCOUNTS.donation);eq(r.status,'UNKNOWN');eq(r.amount,null);});
 test('settlement adapter cannot create receipt or endorsement',()=>{const r=donateSettlementAdapter({netUsd:'19090'});eq(r.status,'UNKNOWN');eq(r.confirmedBeneficiaryReceipt,null);eq(r.endorsement,null);});
 test('PDA derivation rejects absent established SDK',()=>throws(()=>api.derivePumpAddresses(null,FREENET)));
 test('HTML escapes all report-controlled strings',()=>{const s=copy(benchmark);s.name='<img src=x onerror=alert(1)>';const html=renderReport(project(s,s.asOf));ok(!html.includes('<img'));ok(html.includes('&lt;img'));});
 test('stale conclusion does not retain a current headline',()=>{const s=scenarios.find(s=>s.id==='J');const html=renderReport(project(s,'2030-01-02T09:15:00Z'));ok(html.includes('Evidence is stale. Current routing unknown.'));ok(!html.includes('<h3>'+s.headline+'</h3>'));});
 test('all benchmark accounts remain accessible in receipt links',()=>{const html=renderReport(project(benchmark,benchmark.asOf));Object.values(api.ACCOUNTS).forEach(a=>ok(html.includes('https://explorer.solana.com/address/'+a)));});
 test('missing transaction signatures and last distribution stay unknown',()=>{ok(benchmark.receipts.every(r=>r.transaction===null));eq(benchmark.lastDistribution,null);});
 // Independent raw byte fixture, hand-specified offsets from pinned IDL. No PDA or chain verification claim.
 const data=new Uint8Array(114);
 data.set([216,74,9,0,56,140,93,75]); data[8]=254;data[9]=2;data[10]=1;
 data[43]=1;data[75]=1;data[76]=1;data[80]=2;data[113]=39;data[112]=16;
 class TestByteKey {constructor(bytes){this.bytes=bytes;}toBase58(){return [...this.bytes].map(n=>n.toString(16).padStart(2,'0')).join('');}}
 test('SharingConfig raw decoder preserves independently placed fields',()=>{const x=decodeLayout(data,layouts.feesidl,'SharingConfig',TestByteKey);eq(x.bump,254);eq(x.version,2);eq(x.status,'Active');eq(x.admin_revoked,true);eq(x.shareholders.length,1);eq(x.shareholders[0].share_bps,10000);});
 test('wrong discriminator rejected',()=>{const d=data.slice();d[0]=0;throws(()=>decodeLayout(d,layouts.feesidl,'SharingConfig',TestByteKey));});
 test('truncated raw account rejected',()=>throws(()=>decodeLayout(data.slice(0,113),layouts.feesidl,'SharingConfig',TestByteKey)));
 test('noncanonical boolean rejected',()=>{const d=data.slice();d[75]=2;throws(()=>decodeLayout(d,layouts.feesidl,'SharingConfig',TestByteKey));});
 test('oversized shareholder vector rejected',()=>{const d=data.slice();d[76]=11;throws(()=>decodeLayout(d,layouts.feesidl,'SharingConfig',TestByteKey));});
 test('unknown enum rejected',()=>{const d=data.slice();d[10]=2;throws(()=>decodeLayout(d,layouts.feesidl,'SharingConfig',TestByteKey));});
 test('unknown trailing data rejected',()=>{const d=new Uint8Array(115);d.set(data);d[114]=1;throws(()=>decodeLayout(d,layouts.feesidl,'SharingConfig',TestByteKey));});
 return results;
}
