
import {test,expect} from '../../../consumer-mvp/web/node_modules/@playwright/test/index.mjs';
import AxeBuilder from '../../../consumer-mvp/web/node_modules/@axe-core/playwright/dist/index.mjs';
import {demoScan,demoIntel,demoFees,DEMO_TIME} from '../../private-preview/public/scout-v3/fixtures.mjs';
async function guard(page){
 const external=[],errors=[];
 page.on('request',r=>{if(/^https?:/.test(r.url())&&!r.url().startsWith('http://127.0.0.1:4177/'))external.push(r.url());});
 page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:4177/')?r.continue():r.abort());
 return {external,errors};
}
const overflow=async page=>expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
test('offline first-use, three destinations, detail, watch, back position, copy and reflow',async({page},info)=>{
 const {external,errors}=await guard(page);await page.goto('/review.html');
 await expect(page.getByRole('heading',{name:'Radar',exact:true})).toBeVisible();
 await expect(page.locator('#cards')).toContainText('No wallet needed');
 await page.getByRole('button',{name:'Scan now',exact:true}).click();
 await expect(page.getByRole('alert')).toContainText('Offline review');
 await page.getByText('Review examples · offline only',{exact:true}).click();
 await page.getByRole('button',{name:'Open synthetic examples',exact:true}).click();
 await expect(page.locator('#demo-banner')).toBeVisible();
 await expect(page.locator('.candidate')).toHaveCount(2);
 await expect(page.locator('.candidate').first()).toContainText('3.2× rolling');
 await expect(page.locator('.candidate').first()).toContainText('Thin reported liquidity');
 await overflow(page);
 await page.screenshot({path:info.outputPath('SYNTHETIC-radar.png'),fullPage:true});
 if(info.project.name==='390-short'){
  await page.evaluate(()=>scrollTo(0,0));
  const first=page.locator('.candidate').first();
  expect(await first.locator('.warning').evaluate(e=>e.getBoundingClientRect().bottom)).toBeLessThanOrEqual(584);
  const shot=await page.screenshot({path:info.outputPath('SYNTHETIC-radar-viewport.png')});
  console.log('SCOUT_SYNTHETIC_390_SCREENSHOT='+shot.toString('base64'));
 }
 expect((await new AxeBuilder({page}).analyze()).violations).toEqual([]);
 await page.getByRole('button',{name:'Watch DEMO FOX',exact:true}).click();
 await expect(page.getByRole('button',{name:'Unwatch DEMO FOX',exact:true})).toHaveAttribute('aria-pressed','true');
 const inspect=page.getByRole('button',{name:'Inspect',exact:true}).first();
 await inspect.scrollIntoViewIfNeeded();const y=await page.evaluate(()=>scrollY);await inspect.click();
 for(const title of ['Why is this moving?','Who is buying?','Who is benefiting?','What could go wrong?'])await expect(page.getByRole('heading',{name:title,exact:true})).toBeVisible();
 await expect(page.locator('#screen')).toContainText('Creator administration remains editable');
 await page.getByText('Wallet findings & missing proof',{exact:true}).focus();await page.keyboard.press('Enter');
 await expect(page.locator('#screen')).toContainText('Confirmed creator sales: UNKNOWN');
 await page.evaluate(()=>Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async()=>{throw Error('Denied for test');}}}));
 await page.getByRole('button',{name:'Copy CA',exact:true}).click();
 await expect(page.locator('#toast')).toContainText('Copy unavailable');
 await page.screenshot({path:info.outputPath('SYNTHETIC-token-detail.png'),fullPage:true});
 expect((await new AxeBuilder({page}).analyze()).violations).toEqual([]);
 await page.getByRole('button',{name:'← Back',exact:true}).click();
 await expect.poll(async()=>Math.abs(await page.evaluate(()=>scrollY)-y)).toBeLessThan(3);
 await page.getByRole('button',{name:'PERFORMANCE',exact:true}).click();
 await expect(page.locator('#screen')).toContainText('DEMO / SYNTHETIC');
 // Fixture has two jointly observed pairs; exact denominator must stay two.
 await expect(page.locator('#screen')).toContainText('2 jointly observed pairs');
 await page.screenshot({path:info.outputPath('SYNTHETIC-performance.png'),fullPage:true});
 await page.getByRole('button',{name:'LOOKUP',exact:true}).click();
 const input=page.getByLabel('Solana token contract address');
 await input.fill('bad');await page.getByRole('button',{name:'Check token',exact:true}).click();
 await expect(input).toBeFocused();await expect(input).toHaveAttribute('aria-invalid','true');
 await input.fill(demoScan().matches[0].mint);
 await input.blur();await expect(page.locator('.bottom-nav')).toBeVisible();
 await page.getByRole('button',{name:'RADAR',exact:true}).click();
 await page.getByText('Refine shortlist',{exact:true}).click();
 await page.getByLabel('Max token age · hours').fill('1');
 await page.getByRole('button',{name:'Apply filters',exact:true}).click();
 await expect(page.locator('.candidate')).toHaveCount(1);
 await page.addStyleTag({content:':root{font-size:32px!important}'});
 await overflow(page);
 expect(external).toEqual([]);expect(errors).toEqual([]);
 expect(await page.evaluate(()=>localStorage.getItem('unfarmd.scout.v3.preferences.1'))).toBeNull();
});
test('quiet state, stale evidence, touch targets and exact mint disclosure',async({page},info)=>{
 const {external,errors}=await guard(page);await page.goto('/review.html');
 await page.getByText('Review examples · offline only',{exact:true}).click();
 await page.getByRole('button',{name:'Open synthetic examples',exact:true}).click();
 const button=page.getByRole('button',{name:'Inspect',exact:true}).first();
 if(info.project.use.hasTouch)await button.tap();else await button.click();
 await page.getByText('Exact CA',{exact:true}).click();
 await expect(page.locator('#screen')).toContainText(demoScan().matches[0].mint);
 for(const selector of ['[data-back]','[data-copy]','[data-refresh-detail]']){
  expect((await page.locator(selector).first().boundingBox()).height).toBeGreaterThanOrEqual(44);
 }
 await page.getByRole('button',{name:'RADAR',exact:true}).click();
 await page.getByRole('button',{name:'Quiet synthetic scan',exact:true}).click();
 await expect(page.locator('#cards')).toContainText('Nothing qualified');
 await page.screenshot({path:info.outputPath('SYNTHETIC-quiet.png'),fullPage:true});
 await page.getByRole('button',{name:'Exit examples',exact:true}).click();
 await expect(page.locator('#demo-banner')).toBeHidden();
 await expect(page.locator('#cards')).toContainText('No wallet needed');
 expect(external).toEqual([]);expect(errors).toEqual([]);
});
test('same-origin contract wiring, partial failures, no polling and inert deep links — SYNTHETIC transport',async({page},info)=>{
 const {external,errors}=await guard(page),mint=demoScan().matches[0].mint;
 await page.addInitScript(()=>{
  window.addEventListener('DOMContentLoaded',()=>{const p=document.createElement('p');p.textContent='SYNTHETIC TRANSPORT TEST — not live acceptance';p.className='demo-banner';document.body.prepend(p);});
 });
 await page.clock.install({time:new Date()});
 const calls=[];let intelFail=false;
 await page.route('http://127.0.0.1:4177/api/**',async r=>{
  const u=new URL(r.request().url()),kind=u.pathname.split('/').at(-1);calls.push(kind);
  expect(r.request().headers()['x-scout']).toBe('inspect');expect(r.request().method()).toBe('GET');
  const scan=demoScan();scan.asOf=Date.now();for(const x of scan.matches){x.observedAt=scan.asOf;x.jupiterAt=scan.asOf-400000;}
  const data=kind==='discover'?scan:kind==='market'?{...scan.matches[0],fetched:scan.asOf}:kind==='intel'?{...demoIntel(mint),fetched:scan.asOf,updatedAt:new Date(scan.asOf-400000).toISOString(),stale:true}:kind==='lookup'?{...demoFees(mint),fetched:new Date(scan.asOf).toISOString()}:{mint,fetched:scan.asOf,createdAt:null};
  await r.fulfill({status:kind==='intel'&&intelFail?503:200,contentType:'application/json',body:JSON.stringify(data)});
 });
 await page.goto('/scout-v3/#lookup='+mint);
 await expect(page.getByLabel('Solana token contract address')).toHaveValue(mint);
 expect(calls).toEqual([]);
 await page.getByRole('button',{name:'Check token',exact:true}).click();
 await expect(page.getByRole('button',{name:'Refresh evidence',exact:true})).toBeEnabled();
 expect(calls.sort()).toEqual(['intel','lookup','market','profile']);
 await expect(page.locator('#screen')).toContainText('wallet snapshot is stale');
 await page.screenshot({path:info.outputPath('SYNTHETIC-contract-stale.png'),fullPage:true});
 const before=calls.length;await page.getByRole('button',{name:'Refresh evidence',exact:true}).click();
 await expect(page.locator('#screen')).toContainText('Wait ten seconds');expect(calls.length).toBe(before);
 await page.clock.fastForward(11000);intelFail=true;
 await page.getByRole('button',{name:'Refresh evidence',exact:true}).click();
 await expect(page.getByRole('button',{name:'Refresh evidence',exact:true})).toBeEnabled();
 await expect(page.locator('#screen')).toContainText('intel: Evidence unavailable (503)');
 await expect(page.locator('#screen')).not.toContainText('wallet snapshot is stale');
 const afterFailure=calls.length;await page.clock.fastForward(60000);expect(calls.length).toBe(afterFailure);
 await page.getByRole('button',{name:'RADAR',exact:true}).click();
 await page.getByLabel('Discovery source').selectOption('radar-discovery-2');
 await page.getByRole('button',{name:'Scan now',exact:true}).click();
 await expect(page.locator('.candidate')).toHaveCount(2);
 await expect(page.locator('.candidate').first()).toContainText('Stale or undated');
 await overflow(page);
 expect(external).toEqual([]);expect(errors).toEqual([]);
});

test('freshness advances with focused controls and no automatic source reads — SYNTHETIC transport',async({page})=>{
 const {external,errors}=await guard(page);let calls=0;
 await page.clock.install({time:new Date(DEMO_TIME)});
 await page.route('http://127.0.0.1:4177/api/discover',async r=>{calls++;await r.fulfill({contentType:'application/json',body:JSON.stringify(demoScan())});});
 await page.goto('/scout-v3/');
 await page.getByLabel('Discovery source').selectOption('radar-discovery-2');
 const scan=page.getByRole('button',{name:'Scan now',exact:true});
 await scan.click();await expect(page.locator('.candidate')).toHaveCount(2);
 await scan.focus();await page.clock.fastForward(240000);
 await expect(page.locator('.candidate').first()).toContainText('Stale or undated');
 await expect(scan).toBeFocused();expect(calls).toBe(1);
 expect(external).toEqual([]);expect(errors).toEqual([]);
});

test('SYNTHETIC actual B V2 report import, family isolation, grace and clear without network',async({page})=>{
 const {syntheticReport}=await import('./b314-fixture.mjs');
 const {external,errors}=await guard(page);const requests=[];page.on('request',r=>{if(r.url().includes('/api/'))requests.push(r.url());});
 await page.goto('/review.html#performance');
 await page.getByText('Load a local report',{exact:true}).click();
 await page.locator('#report-file').setInputFiles({name:'SYNTHETIC-B314.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(syntheticReport()))});
 await expect(page.locator('#screen')).toContainText('IMPORTED V2 REPORT · NOT LIVE');
 await page.locator('#performance-family').selectOption('radar-pilot-1');
 await expect(page.locator('#screen')).toContainText('1 awaiting within grace');
 await page.getByText('Signal family & monitoring health',{exact:true}).click();
 await expect(page.locator('#screen')).toContainText('Reported worker state: inactive');
 await expect(page.locator('#screen')).not.toContainText('Last scan: unknown');
 await page.locator('#performance-family').selectOption('radar-discovery-2');
 await expect(page.locator('#screen')).toContainText('1 pending');
 await overflow(page);expect((await new AxeBuilder({page}).analyze()).violations).toEqual([]);
 if(!await page.getByRole('button',{name:'Clear report',exact:true}).isVisible())await page.getByText('Load a local report',{exact:true}).click();
 await page.getByRole('button',{name:'Clear report',exact:true}).click();
 await expect(page.locator('#screen')).toContainText('No performance report loaded');
 expect(requests).toEqual([]);expect(external).toEqual([]);expect(errors).toEqual([]);
});
