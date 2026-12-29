export function runChecks(api){
 const passed=[];const test=(name,fn)=>{fn();passed.push(name);};
 const eq=(a,b)=>{if(JSON.stringify(a)!==JSON.stringify(b))throw Error(JSON.stringify({actual:a,expected:b}));};
 const ok=v=>{if(!v)throw Error('Assertion failed');};
 const throws=fn=>{let threw=false;try{fn();}catch{threw=true;}if(!threw)throw Error('Expected rejection');};
 const clone=v=>JSON.parse(JSON.stringify(v));
 const {validMint,KNOWN_MINT,DEMO_MINT,DEMO_CLOCK,SYNTHETIC_RESPONSE,adaptService,example,REFERENCE,answer,freshness,amount,exact,pretty,percent,receiptText,receiptSVG,renderResult,lookupError,RequestEpoch}=api;
 test('known mint is a real 32-byte base58 form',()=>ok(validMint(KNOWN_MINT)));
 test('invalid alphabet and decoded length rejected',()=>['','0'.repeat(44),'1'.repeat(31),'1'.repeat(33)].forEach(x=>ok(!validMint(x))));
 test('service-shaped synthetic projection succeeds',()=>{const v=adaptService(SYNTHETIC_RESPONSE,DEMO_MINT,'synthetic');eq(v.beneficiary.bps,10000);eq(v.unclaimed,'12.125');});
 test('service cannot smuggle reference or synthetic source modes',()=>{for(const key of ['mode','sourceMode','synthetic'])throws(()=>adaptService({...SYNTHETIC_RESPONSE,[key]:'reference'},DEMO_MINT));});
 test('wrong mint fails before rendering',()=>throws(()=>adaptService(SYNTHETIC_RESPONSE,KNOWN_MINT)));
 test('unsupported source mode rejected',()=>throws(()=>adaptService(SYNTHETIC_RESPONSE,DEMO_MINT,'reference')));
 for(const [label,mutate] of [
  ['sum',r=>r.recipients[0].bps=9999],['fractional allocation',r=>r.recipients[0].bps=1.5],
  ['duplicate',r=>{r.recipients[0].bps=5000;r.recipients.push({...r.recipients[0]});}],
  ['unknown recipient',r=>r.recipients[0].address='garbage'],['no recipients',r=>r.recipients=[]],
  ['missing authority',r=>delete r.adminRevoked],['missing account binding',r=>delete r.ids.config],
  ['beneficiary address',r=>r.beneficiary.address=r.ids.pool],['beneficiary allocation',r=>r.beneficiary.bps=1000],
  ['negative balance',r=>r.wrapped='-1'],['numeric balance',r=>r.sol=2],
  ['bad slot',r=>r.slot=1.5],['invalid clock',r=>r.fetched='later'],
  ['invalid calendar',r=>r.blockTime='2030-02-31T12:00:00Z'],
  ['beneficiary count',r=>r.beneficiary.count=-1],['beneficiary reference injection',r=>r.beneficiary.id='../evil'],
  ['fraction too precise',r=>r.sol='0.1234567891']
 ])test('reject '+label,()=>{const r=clone(SYNTHETIC_RESPONSE);mutate(r);throws(()=>adaptService(r,DEMO_MINT));});
 test('admin-active state is explicit, not a maliciousness verdict',()=>{const a=answer(example('editable'),DEMO_CLOCK);eq(a.alert.tone,'red');ok(a.alert.text.includes('not proof'));});
 test('mixed allocation never shows 100% to charity',()=>{const v=example('mixed');eq(answer(v,DEMO_CLOCK).headline,'10%');ok(renderResult(v,DEMO_CLOCK).includes('90%'));});
 test('unknown beneficiary is not an accused developer',()=>{const v=example('unknown');ok(answer(v,DEMO_CLOCK).destination.includes('Identity unknown'));ok(!receiptText(v,DEMO_CLOCK).includes('fraud'));});
 test('zero unclaimed remains zero',()=>{const v=example('zero');eq(v.unclaimed,'0');eq(pretty(v.unclaimed),'0');});
 test('one missing vault keeps total unknown',()=>{const r=clone(SYNTHETIC_RESPONSE);r.sol=null;eq(adaptService(r,DEMO_MINT).unclaimed,null);});
 test('large precision survives formatting',()=>{const n=amount('9007199254740993.123456789');eq(exact(n),'9007199254740993.123456789');eq(pretty(exact(n)),'9,007,199,254,740,993.1234');});
 test('sub-display dust is not displayed as zero',()=>eq(pretty('0.000000001'),'<0.0001'));
 test('percent preserves 100 and fractional BPS',()=>{eq(percent(10000),'100%');eq(percent(1),'0.01%');eq(percent(1000),'10%');});
 test('expiry boundary is stale',()=>eq(freshness(example('supported'),Date.parse('2030-01-02T09:02:00Z')).kind,'stale'));
 test('expired allocation is explicitly last observed',()=>{const a=answer(example('stale'),DEMO_CLOCK);eq(a.age.kind,'stale');ok(a.allocation.includes('Last observed'));});
 test('future and missing clocks cannot look current',()=>{const v=example('supported');eq(freshness(v,Date.parse('2029-01-01T00:00:00Z')).kind,'unknown');v.observedAt=null;eq(freshness(v,DEMO_CLOCK).kind,'unknown');});
 test('supplied reference never becomes a current chain observation',()=>{eq(freshness(REFERENCE,DEMO_CLOCK).kind,'reference');ok(receiptText(REFERENCE,DEMO_CLOCK).includes('not current or independently reproduced'));});
 test('reference preserves unknown bank receipt and no recipient binding',()=>{eq(REFERENCE.recipients[0].address,null);eq(REFERENCE.unclaimed,null);ok(receiptText(REFERENCE,DEMO_CLOCK).includes('recipient address not supplied'));});
 test('reference exact historical amounts preserved separately',()=>{eq(REFERENCE.beneficiary.total,'397.63725744');eq(REFERENCE.beneficiary.net,'19090.00');eq(REFERENCE.wrapped,'22.40054672');});
 test('reference date has no fabricated second precision or slot',()=>{eq(REFERENCE.observedAt,'2026-12-28');eq(REFERENCE.slot,null);eq(REFERENCE.fetched,null);});
 test('contradiction is red only in the explicit synthetic example',()=>{const a=answer(example('contradicted'),DEMO_CLOCK);eq(a.alert.tone,'red');ok(a.alert.text.includes('fictional'));});
 test('generic 422 never asserts no sharing as fact',()=>{const x=lookupError(422);ok(x.text.includes('cannot distinguish'));});
 test('429 is retryable without automatic retry',()=>{eq(lookupError(429).retry,true);ok(lookupError(429).text.includes('Wait'));});
 test('unsupported service path gives no invented source result',()=>eq(lookupError(404).retry,false));
 test('no-sharing example stays synthetic and unknown',()=>{const v=example('no-sharing');ok(receiptText(v,DEMO_CLOCK).includes('DEMO / SYNTHETIC'));ok(renderResult(v,DEMO_CLOCK).includes('Fee route not established'));});
 test('synthetic label survives text and SVG export',()=>{const v=example('mixed');ok(receiptText(v,DEMO_CLOCK).includes('DEMO / SYNTHETIC'));ok(receiptSVG(v,DEMO_CLOCK).includes('DEMO / SYNTHETIC'));});
 test('receipt preserves exact mint, admin, clocks, sources and bank unknown',()=>{const text=receiptText(example('supported'),DEMO_CLOCK);for(const s of [DEMO_MINT,'revoked','2030-01-02','Solana','Donate.gg','bank receipt unknown','No official endorsement'])ok(text.includes(s));});
 test('stale status survives export',()=>ok(receiptText(example('stale'),DEMO_CLOCK).includes('STALE')));
 test('HTML and SVG escape hostile beneficiary names',()=>{const v=example('supported');v.beneficiary.name='<img src=x onerror=alert(1)>';v.recipients[0].name=v.beneficiary.name;for(const text of [renderResult(v,DEMO_CLOCK),receiptSVG(v,DEMO_CLOCK)]){ok(!text.includes('<img'));ok(text.includes('&lt;img'));}});
 test('receipt contains no scripts, images, external resources or foreignObject',()=>{const svg=receiptSVG(example('supported'),DEMO_CLOCK);ok(!/<script|<image|foreignObject|href=/.test(svg));});
 test('long recipient remains available without truncating evidence',()=>{const v=example('long');ok(receiptText(v,DEMO_CLOCK).includes(v.beneficiary.name));ok(renderResult(v,DEMO_CLOCK).includes(v.beneficiary.name));});
 test('service does not supply verified token name or full lifetime ledger',()=>{const v=adaptService(SYNTHETIC_RESPONSE,DEMO_MINT);eq(v.name,'Token');ok(v.unknowns.includes('Complete lifetime fee history unverified.'));});
 test('request cancellation invalidates late responses',()=>{const x=new RequestEpoch(()=>({signal:{aborted:false},abort(){this.signal.aborted=true;}})),a=x.begin(),b=x.begin();ok(a.signal.aborted);ok(!x.current(a.id));ok(x.current(b.id));x.cancel();ok(b.signal.aborted);});
 return passed;
}
