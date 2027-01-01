
import {test,expect} from '../../../consumer-mvp/web/node_modules/@playwright/test/index.mjs';
import AxeBuilder from '../../../consumer-mvp/web/node_modules/@axe-core/playwright/dist/index.mjs';
import {demoReport,DEMO_MINT as M,DEMO_PAIR as P} from '../../private-preview/public/scout-mobile-c3/quick-fixtures.mjs';
import {demo as newDemo,row as newRow,scan as newScan,T as NT} from '../../quick-mobile-v5/vendor/new-pairs/fixtures.mjs';
import {report as newReport} from '../../quick-mobile-v5/vendor/new-pairs/report.mjs';
import {open as newOpen,ingest} from '../../quick-mobile-v5/vendor/new-pairs/journal.mjs';
import {demoScan} from '../../private-preview/public/scout-forensics/fixtures.mjs';
const origin='http://127.0.0.1:4181',WOFL='EhxwYnkgFB5aJcU7xeR9toJk9tk8PGKSSzpA96UgiFhX',DIDI='9GC5eq7DFZsTaxni3443UTrNUdnH5X9VuudZwaFrpump';
async function guard(page){
 const api=[],external=[],errors=[];page.on('request',r=>{if(r.url().includes('/api/'))api.push(r.url());if(/^https?:/.test(r.url())&&!r.url().startsWith(origin+'/'))external.push(r.url());});page.on('pageerror',e=>{errors.push(e.message);console.log('SYNTHETIC_BROWSER_ERROR',e.message);});
 await page.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());return {api,external,errors};
}
const noOverflow=async page=>expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
const axe=async page=>expect((await new AxeBuilder({page}).analyze()).violations).toEqual([]);
async function example(page,name='Synthetic review needed'){await page.goto('/review.html');await page.locator('#review-tools>summary').click();await page.getByRole('button',{name,exact:true}).click();}
function market(mint){return {mint,pair:P,name:'LOCAL SYNTHETIC WIRE',symbol:mint===DIDI?'DIDI TEST':'WOFL TEST',marketCap:175000,liquidity:28000,volume5m:12000,buys:12,sells:20,fetched:Date.now()};}
async function reads(page,hook=null){
 await page.route('**/api/**',async r=>{
  const u=new URL(r.request().url());if(u.pathname.startsWith('/api/scout-genesis')){await r.fulfill({status:503,contentType:'application/json',body:JSON.stringify({version:'genesis-tracking/1',status:'inactive',sourceGo:false,activation:false})});return;}const mint=u.searchParams.get('mint'),name=u.pathname.split('/').pop();
  if(hook&&await hook(r,{mint,name}))return;
  const d=name==='market'?market(mint):name==='profile'?{mint,createdAt:Date.now()-7200000,fetched:Date.now()}:name==='lookup'?{mint,kind:'split',adminRevoked:true,fetched:Date.now(),recipients:[{address:P,bps:10000}],sol:'0',wrapped:null}:name==='intel'?{mint,source:'Jupiter',fetched:Date.now(),updatedAt:new Date().toISOString(),stale:false,holders:44,windows:{m5:{buyUSD:100,sellUSD:200,traders:5}}}:{mint};
  await r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(d)}).catch(()=>{});
 });
}
async function paste(page,mint){await page.locator('#ca').evaluate((n,m)=>{n.focus();n.dispatchEvent(new Event('paste',{bubbles:true}));n.value=m;n.dispatchEvent(new InputEvent('input',{bubbles:true,inputType:'insertFromPaste',data:m}));},mint);}
test('three tabs, empty real state, keyboard navigation and zero automatic reads',async({page},info)=>{
 const g=await guard(page);await page.goto('/review.html');await expect(page.getByRole('tab')).toHaveCount(3);await expect(page.getByRole('tab',{name:'CHECK',exact:true})).toHaveAttribute('aria-selected','true');
 await expect(page.getByRole('textbox')).toHaveCount(1);await expect(page.locator('.quick-result')).toHaveCount(0);await axe(page);await noOverflow(page);
 await page.screenshot({path:info.outputPath('V5-empty-check.png'),fullPage:true});
 await page.getByRole('tab',{name:'CHECK',exact:true}).focus();await page.keyboard.press('ArrowRight');await expect(page.getByRole('tab',{name:'TRACKING',exact:true})).toBeFocused();await expect(page.locator('#tracking-content')).toContainText('No checks to show');
 await page.keyboard.press('Home');await expect(page.getByRole('tab',{name:'RADAR',exact:true})).toHaveAttribute('aria-selected','true');
 await page.getByRole('button',{name:'Genesis',exact:true}).click();await expect(page.locator('#radar-results')).toContainText('Genesis discovery unavailable');await expect(page.locator('#scan')).toBeDisabled();
 expect(g.api).toEqual([]);expect(g.external).toEqual([]);expect(g.errors).toEqual([]);
});
test('actual B synthetic decision, at most three reasons, compact hierarchy and mobile axe',async({page},info)=>{
 const g=await guard(page);await example(page);await expect(page.locator('#demo-banner')).toBeVisible();await expect(page.locator('#check-result .verdict h3')).toHaveText('WATCH');expect(await page.locator('#check-result .verdict li').count()).toBeLessThanOrEqual(3);
 if(await page.locator('[data-key=check-details]').getAttribute('open')===null)await page.locator('[data-key=check-details]>summary').click();await page.getByText('Supply & developer inventory',{exact:true}).click();await expect(page.locator('#check-result .supply-strip')).toContainText('7% reported');await expect(page.locator('#check-result .supply-strip')).toContainText('21% reported');
 expect(await page.locator('#check-result .verdict').evaluate(e=>e.getBoundingClientRect().bottom)).toBeLessThan(570);
 await noOverflow(page);await axe(page);const img=await page.screenshot({path:info.outputPath('V5-SYNTHETIC-check.png'),fullPage:true});if(info.project.name==='390')console.log('V5_IMAGE='+img.toString('base64'));
 const detail=page.getByText('Wallet activity',{exact:true});if(info.project.use.hasTouch)await detail.tap();else await detail.click();await expect(page.locator('[data-key=wallet]')).toContainText('ownership');await axe(page);
 await page.addStyleTag({content:':root{font-size:32px}'});await noOverflow(page);await page.screenshot({path:info.outputPath('V5-SYNTHETIC-reflow.png'),fullPage:true});
 expect(g.api).toEqual([]);expect(g.external).toEqual([]);expect(g.errors).toEqual([]);
});
test('native paste starts lookup, keeps focus, records an explicit private attempt and preserves fees',async({page},info)=>{
 const g=await guard(page);await reads(page);await page.goto('/scout-mobile-c3/');await paste(page,WOFL);
 await expect(page.locator('.token h2')).toHaveText('WOFL TEST');await expect(page.locator('#check-panel')).toHaveAttribute('aria-busy','false');await expect(page.locator('#ca')).toBeFocused();expect(g.api.length).toBe(6);
 await expect(page.locator('#check-result .verdict h3')).toHaveText('INSUFFICIENT DATA');await expect(page.locator('#save-status')).toContainText('Tracking unavailable — retry');
 await expect(page.locator('.check-metrics')).toContainText('Holders');await expect(page.locator('.check-metrics')).toContainText('44');
 if(await page.locator('[data-key=check-details]').getAttribute('open')===null)await page.locator('[data-key=check-details]>summary').click();await page.getByText('Creator fees & beneficiaries',{exact:true}).click();await expect(page.locator('[data-key=fees]')).toContainText('100% allocated');await expect(page.locator('[data-key=fees]')).toContainText('Creator administration revoked');
 await page.getByRole('tab',{name:'TRACKING',exact:true}).click();await expect(page.locator('.track-card')).toHaveCount(1);await expect(page.locator('#tracking-content')).toContainText('Background collection unconfirmed');await expect(page.locator('.horizons>div')).toHaveCount(0);
 await expect(page.locator('#tracking-content')).toContainText('Private history unavailable');await expect(page.locator('#tracking-content')).not.toContainText('Tracking automatically');
 await page.evaluate(()=>{const b=document.querySelector('#demo-banner');b.hidden=false;b.textContent='LOCAL SYNTHETIC WIRE · No live acceptance';});
 await page.screenshot({path:info.outputPath('V5-LOCAL-WIRE-private-tracking.png'),fullPage:true});await noOverflow(page);await axe(page);
 expect(g.external).toEqual([]);expect(g.errors).toEqual([]);
});
test('slow old responses cannot overwrite a newer pasted CA, even across tabs',async({page})=>{
 const g=await guard(page);let release,seen=false;const gate=new Promise(r=>release=r);
 await reads(page,async(r,{mint,name})=>{if(mint===WOFL&&name==='market'){seen=true;await gate;await r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(market(mint))}).catch(()=>{});return true;}return false;});
 await page.goto('/scout-mobile-c3/');await paste(page,WOFL);await expect.poll(()=>seen).toBe(true);
 await paste(page,DIDI);release();await expect(page.locator('.token h2')).toHaveText('DIDI TEST');await expect(page.locator('#check-panel')).toHaveAttribute('aria-busy','false');await expect(page.locator('#ca')).toHaveValue(DIDI);await expect(page.locator('#check-result')).not.toContainText('WOFL TEST');
 await page.getByRole('tab',{name:'RADAR',exact:true}).click();await page.getByRole('tab',{name:'CHECK',exact:true}).click();await expect(page.locator('.token h2')).toHaveText('DIDI TEST');await noOverflow(page);expect(g.external).toEqual([]);expect(g.errors).toEqual([]);
});
test('paste button handles permission refusal; invalid and incomplete input makes no requests',async({page})=>{
 const g=await guard(page);await page.addInitScript(()=>Object.defineProperty(navigator,'clipboard',{value:{readText:async()=>{throw Error('Denied');}},configurable:true}));
 await page.goto('/scout-mobile-c3/');await page.getByRole('button',{name:'Paste',exact:true}).click();await expect(page.locator('#toast')).toContainText('keyboard');await expect(page.locator('#ca')).toBeFocused();
 await page.locator('#ca').fill('invalid');await page.locator('#ca').press('Enter');await expect(page.locator('#ca')).toHaveAttribute('aria-invalid','true');
 expect(g.api).toEqual([]);expect(g.errors).toEqual([]);expect(g.external).toEqual([]);
});
test('Radar caps primary candidates at five and never labels them verified second waves',async({page},info)=>{
 const g=await guard(page),s=demoScan(),r=s.matches[0];s.matches=[WOFL,DIDI,M,P,...['2','3','4','5'].map(x=>'1'.repeat(31)+x)].map((mint,i)=>({...r,mint,symbol:'LOCAL TEST '+i,observedAt:Date.now(),jupiterAt:Date.now()}));s.asOf=Date.now();s.passed=8;s.checked=8;
 await reads(page,async(route,{name})=>{if(name==='radar'){await route.fulfill({status:200,contentType:'application/json',body:JSON.stringify(s)});return true;}return false;});
 await page.goto('/scout-mobile-c3/');await page.getByRole('tab',{name:'RADAR',exact:true}).click();await page.getByRole('button',{name:'Second Wave',exact:true}).click();await page.getByRole('button',{name:'Scan',exact:true}).click();await expect(page.locator('#radar-results .quick-result')).toHaveCount(5);await expect(page.locator('#scan')).toBeEnabled();expect(g.api.length).toBe(11);await expect(page.locator('#radar-status')).toContainText('5 candidates');await expect(page.locator('#radar-results')).toContainText('INSUFFICIENT DATA');
 await page.evaluate(()=>{const b=document.querySelector('#demo-banner');b.hidden=false;b.textContent='LOCAL SYNTHETIC WIRE · No live acceptance';});await page.screenshot({path:info.outputPath('V5-LOCAL-WIRE-radar.png'),fullPage:true});await noOverflow(page);await axe(page);expect(g.external).toEqual([]);expect(g.errors).toEqual([]);
});
test('B public outcomes stay separate, with honest samples and unconfirmed collector',async({page},info)=>{
 const g=await guard(page);await example(page,'Synthetic tracking outcomes');
 await expect(page.locator('#tracking-content')).toContainText('Background collection unconfirmed');await expect(page.locator('.horizons')).toContainText('+50%');await expect(page.locator('.horizons')).toContainText('Missed');
 await page.getByRole('button',{name:'MY CHECKS',exact:true}).click();await expect(page.locator('#tracking-content')).toContainText('No checks to show');
 await page.getByRole('button',{name:'PERFORMANCE',exact:true}).click();await page.getByText('Original quick/1 signal / control results',{exact:true}).click();await expect(page.locator('#tracking-content')).toContainText('1/1 observed');await expect(page.locator('#tracking-content')).toContainText('+50%');
 await axe(page);await noOverflow(page);await page.screenshot({path:info.outputPath('V5-SYNTHETIC-public-tracking.png'),fullPage:true});
 expect(g.api).toEqual([]);expect(g.errors).toEqual([]);expect(g.external).toEqual([]);
});
test('malformed imports are rejected without replacing existing public data',async({page})=>{
 const g=await guard(page);await example(page,'Synthetic tracking outcomes');await page.getByText('Load a collector report',{exact:true}).click();
 const report={...demoReport(),synthetic:true};report.quick[0].checks[1].pct=999;
 await page.locator('#public-report').setInputFiles({name:'SYNTHETIC-malformed.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(report))});await expect(page.locator('#report-error')).toContainText('conflicting outcome');await expect(page.locator('.horizons')).toContainText('+50%');
 expect(g.api).toEqual([]);expect(g.external).toEqual([]);expect(g.errors).toEqual([]);
});
test('unavailable and stale lookups keep facts unknown, do not record misleading outcomes or retry automatically',async({page})=>{
 const g=await guard(page);await reads(page,async(r,{mint,name})=>{if(name==='market'){await r.fulfill({status:200,contentType:'application/json',body:JSON.stringify({...market(mint),fetched:Date.now()-180001})});return true;}await r.fulfill({status:503,contentType:'application/json',body:'{}'});return true;});
 await page.goto('/scout-mobile-c3/');await paste(page,WOFL);await expect(page.locator('#check-result .verdict h3')).toHaveText('INSUFFICIENT DATA');await expect(page.locator('#check-panel')).toHaveAttribute('aria-busy','false');if(await page.locator('[data-key=check-details]').getAttribute('open')===null)await page.locator('[data-key=check-details]>summary').click();await page.getByText('Supply & developer inventory',{exact:true}).click();await expect(page.locator('#check-result .supply-strip')).toContainText('Unknown');
 await page.getByRole('tab',{name:'TRACKING',exact:true}).click();await expect(page.locator('#tracking-content')).toContainText('Tracking unavailable');await expect.poll(()=>g.api.length).toBe(8);expect(g.external).toEqual([]);expect(g.errors).toEqual([]);
});
test('offline automatic lookup refuses source calls, both exact manual test inputs stay unknown',async({page},info)=>{
 const g=await guard(page);await page.goto('/review.html');
 for(const mint of [WOFL,DIDI]){await paste(page,mint);await expect(page.locator('#check-error')).toContainText('no source request was made');await expect(page.locator('.quick-result')).toHaveAttribute('data-mint',mint);await expect(page.locator('#check-result .verdict h3')).toHaveText('INSUFFICIENT DATA');await expect(page.locator('#demo-banner')).not.toBeVisible();}
 await page.screenshot({path:info.outputPath('V5-DIDI-OFFLINE-UNKNOWN.png'),fullPage:true});await noOverflow(page);expect(g.api).toEqual([]);expect(g.errors).toEqual([]);expect(g.external).toEqual([]);
});

test('synthetic checks never leak into real Radar after a manual lookup or failed scan',async({page})=>{
 const g=await guard(page);await example(page);
 await paste(page,WOFL);await expect(page.locator('#check-error')).toContainText('no source request was made');
 await expect(page.locator('#demo-banner')).not.toBeVisible();await page.getByRole('tab',{name:'RADAR',exact:true}).click();await expect(page.locator('#radar-results')).not.toContainText('DEMO FOX');
 await expect(page.locator('#radar-results .quick-result')).toHaveCount(0);
 await page.getByRole('button',{name:'Scan',exact:true}).click();await expect(page.locator('#radar-results')).toContainText('Discovery unavailable');await expect(page.locator('#demo-banner')).not.toBeVisible();expect(g.api).toEqual([]);expect(g.errors).toEqual([]);
});

test('same-CA cooldown is actionable and freshness repaint preserves receipt keyboard focus',async({page})=>{
 const g=await guard(page);await page.clock.install();await reads(page);await page.goto('/scout-mobile-c3/');await paste(page,WOFL);
 await expect(page.locator('#check-result .token h2')).toHaveText('WOFL TEST');await expect(page.locator('#check-panel')).toHaveAttribute('aria-busy','false');
 await page.locator('#ca').fill('invalid');await paste(page,WOFL);await expect(page.locator('#check-error')).toContainText('Checked recently');
 expect(g.api.length).toBe(6);await expect(page.locator('#refresh')).toBeVisible();
 await page.clock.fastForward(11000);await page.locator('#refresh').click();await expect(page.locator('#check-result .token h2')).toHaveText('WOFL TEST');await expect(page.locator('#check-panel')).toHaveAttribute('aria-busy','false');expect(g.api.length).toBe(12);
 if(await page.locator('[data-key=check-details]').getAttribute('open')===null)await page.locator('[data-key=check-details]>summary').click();await page.getByText('Exact CA & source receipts',{exact:true}).click();await page.getByRole('button',{name:'Copy CA',exact:true}).focus();
 await page.clock.fastForward(15001);await expect(page.getByRole('button',{name:'Copy CA',exact:true})).toBeFocused();
 expect(g.api.length).toBe(12);expect(g.external).toEqual([]);expect(g.errors).toEqual([]);
});

test('New Pairs is first-use default; remember only mode across reload',async({page})=>{
 const g=await guard(page);await page.goto('/scout-mobile-c3/');await page.getByRole('tab',{name:'RADAR',exact:true}).click();
 await expect(page.getByRole('button',{name:'Genesis',exact:true})).toHaveAttribute('aria-pressed','true');
 await page.getByRole('button',{name:'Second Wave',exact:true}).click();await page.reload();await page.getByRole('tab',{name:'RADAR',exact:true}).click();await expect(page.getByRole('button',{name:'Second Wave',exact:true})).toHaveAttribute('aria-pressed','true');
 expect(await page.evaluate(()=>Object.entries(localStorage))).toEqual([['scout.radar.mode.v1','second']]);expect(g.api).toEqual([]);expect(g.external).toEqual([]);
});
async function importNew(page,fresh=false){
 const db=fresh?newOpen(':memory:',{id:'browser-fixture',mode:'synthetic'}):newDemo();
 if(fresh)ingest(db,newScan(Array.from({length:8},(_,i)=>newRow(i+1))),NT);
 const r=newReport(db,fresh?NT:NT+86460001);db.close();
 await page.goto('/review.html');await page.getByRole('tab',{name:'TRACKING',exact:true}).click();await page.getByText('Load a collector report',{exact:true}).click();
 await page.locator('#public-report').setInputFiles({name:'SYNTHETIC-real-B-journal.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(r))});await expect(page.locator('#report-error')).toBeEmpty();return r;
}
test('real #328 journal report displays five new candidates and opens exact mint',async({page},info)=>{
 const g=await guard(page),r=await importNew(page,true);await info.attach('SYNTHETIC-new-pairs-fresh.json',{body:Buffer.from(JSON.stringify(r,null,2)),contentType:'application/json'});await page.getByRole('tab',{name:'RADAR',exact:true}).click();await page.getByRole('button',{name:'Genesis',exact:true}).click();
 await expect(page.locator('#radar-results .quick-result')).toHaveCount(5);await expect(page.locator('#demo-banner')).toBeVisible();await expect(page.locator('#radar-results')).toContainText('EARLY');
 await noOverflow(page);await axe(page);await page.screenshot({path:info.outputPath('V5-SYNTHETIC-New-Pairs.png'),fullPage:true});
 await page.locator('#radar-results [data-inspect]').first().click();await expect(page.locator('#ca')).toHaveValue(r.rows[0].mint);await expect(page.locator('#check-result .quick-result')).toHaveAttribute('data-mint',r.rows[0].mint);
 expect(g.api).toEqual([]);expect(g.external).toEqual([]);expect(g.errors).toEqual([]);
});
test('real #328 report retains outcomes, sampled drawdown, controls and missing denominators',async({page},info)=>{
 const g=await guard(page),r=await importNew(page);await info.attach('SYNTHETIC-new-pairs-outcomes.json',{body:Buffer.from(JSON.stringify(r,null,2)),contentType:'application/json'});
 await expect(page.locator('.track-card')).toHaveCount(8);await expect(page.locator('.track-card').first()).toContainText('-75%');await expect(page.locator('.track-card').first().locator('.horizons>div')).toHaveCount(6);
 await page.getByRole('button',{name:'PERFORMANCE',exact:true}).click();await page.getByText('Comparison groups & sample sizes',{exact:true}).click();
 await expect(page.locator('#tracking-content')).toContainText('Reported matched controls');await expect(page.locator('#tracking-content')).toContainText('missing');await axe(page);await noOverflow(page);
 await page.screenshot({path:info.outputPath('V5-SYNTHETIC-performance.png'),fullPage:true});
 await page.getByRole('button',{name:'RADAR PICKS',exact:true}).click();await page.getByText('Sort & filter',{exact:true}).click();await page.locator('[data-filter=family]').selectOption('second');await expect(page.locator('.track-card')).toHaveCount(0);await page.locator('[data-filter=family]').selectOption('new');await expect(page.locator('.track-card')).toHaveCount(8);
 expect(g.api).toEqual([]);expect(g.external).toEqual([]);expect(g.errors).toEqual([]);
});
async function privateWire(page){
 await page.route('**/scout-mobile-c3/genesis-port.mjs',r=>r.fulfill({contentType:'text/javascript',body:`export const newPairsPort=null;export const privatePort={uiVersion:'scout-private-ui/1',contractVersion:'SYNTHETIC-TEST/1',save:async({signal,...request})=>{const r=await fetch('/api/__synthetic_private',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(request),signal});if(!r.ok)throw Error('Test save refused');return r.json();}};`}));
}
test('saving waits for durable ack, failure retries same identity, no market success required',async({page},info)=>{
 const g=await guard(page);await privateWire(page);let pending,body,attempt=0;const release=new Promise(r=>pending=r),ids=[];
 await page.route('**/api/**',async r=>{if(!r.request().url().includes('__synthetic_private'))return r.fulfill({status:503,contentType:'application/json',body:'{}'});
  body=r.request().postDataJSON();ids.push(body.checkId);attempt++;if(attempt===1){await release;return r.fulfill({status:503,contentType:'application/json',body:'{}'});}
  await r.fulfill({contentType:'application/json',body:JSON.stringify({...body,contractVersion:'SYNTHETIC-TEST/1',receiptId:'SYNTHETIC-receipt',durable:true,savedAt:Date.now()})});
 });
 await page.goto('/scout-mobile-c3/');await paste(page,WOFL);await expect(page.locator('#save-status')).toContainText('Saving…');await expect(page.locator('#save-status')).not.toContainText('Tracking automatically');pending();
 await expect(page.locator('#save-status')).toContainText('Tracking unavailable');await page.locator('#save-status button').click();await expect(page.locator('#save-status')).toContainText('Saved ✓ · collection unconfirmed');await expect(page.locator('#save-status')).not.toContainText('Tracking automatically');
 expect(ids).toHaveLength(2);expect(ids[0]).toBe(ids[1]);await page.getByRole('tab',{name:'TRACKING',exact:true}).click();await expect(page.locator('.track-card')).toHaveCount(1);await expect(page.locator('#tracking-content')).toContainText('Background collection unconfirmed');
 await page.evaluate(()=>{const b=document.querySelector('#demo-banner');b.hidden=false;b.textContent='SYNTHETIC ADAPTER ACK · Not B or hosted acceptance';});
 await page.screenshot({path:info.outputPath('V5-SYNTHETIC-ack-state.png'),fullPage:true});await axe(page);expect(g.external).toEqual([]);expect(g.errors).toEqual([]);
});
test('market paints before slow wallet evidence; background/resume never triggers new reads or promotes stale data',async({page})=>{
 const g=await guard(page);let release;const gate=new Promise(r=>release=r);await page.clock.install();
 await reads(page,async(r,{name})=>{if(name==='intel'){await gate;await r.fulfill({status:503,contentType:'application/json',body:'{}'}).catch(()=>{});return true;}return false;});
 await page.goto('/scout-mobile-c3/');await paste(page,WOFL);await expect(page.locator('#check-result .token h2')).toHaveText('WOFL TEST');await expect(page.locator('.check-metrics')).toContainText('2h');await expect(page.locator('#check-panel')).toHaveAttribute('aria-busy','true');
 await page.evaluate(()=>{Object.defineProperty(document,'hidden',{value:true,configurable:true});document.dispatchEvent(new Event('visibilitychange'));});release();const n=g.api.length;
 await page.clock.fastForward(190000);await page.evaluate(()=>{Object.defineProperty(document,'hidden',{value:false,configurable:true});document.dispatchEvent(new Event('visibilitychange'));});
 await expect(page.locator('#check-result .verdict h3')).toHaveText('INSUFFICIENT DATA');expect(g.api.length).toBe(n);await expect(page.locator('#ca')).toHaveValue(WOFL);expect(g.external).toEqual([]);
});
test('offline notification and named regression cases never invent retrieved history',async({page},info)=>{
 const g=await guard(page);await page.goto('/review.html');
 for(const name of ['Afterglow','GI','FIREWORK','zCATS','WOFL']){
  await page.locator('#review-tools>summary').click();await page.getByText('Named regression fixtures',{exact:true}).click();await page.getByRole('button',{name:'Synthetic '+name,exact:true}).click();
  await expect(page.locator('#demo-banner')).toBeVisible();await expect(page.locator('#check-result .token')).toContainText(name+' · FIXTURE');await expect(page.locator('#save-status')).toContainText('not saved');
  await noOverflow(page);await axe(page);await page.screenshot({path:info.outputPath('SYNTHETIC-'+name+'.png'),fullPage:false});
  await page.evaluate(()=>document.querySelector('#review-tools details').open=false);
 }
 await page.evaluate(()=>window.dispatchEvent(new Event('offline')));await expect(page.locator('#check-error')).toContainText('offline');expect(g.api).toEqual([]);expect(g.external).toEqual([]);expect(g.errors).toEqual([]);
});
