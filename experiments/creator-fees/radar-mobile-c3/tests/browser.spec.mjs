
import {test,expect} from '../../../consumer-mvp/web/node_modules/@playwright/test/index.mjs';
import AxeBuilder from '../../../consumer-mvp/web/node_modules/@axe-core/playwright/dist/index.mjs';
import {demoScan} from '../../private-preview/public/scout-forensics/fixtures.mjs';
import {layerExample} from '../../private-preview/public/scout-mobile-c3/demo.mjs';
const WOFL='EhxwYnkgFB5aJcU7xeR9toJk9tk8PGKSSzpA96UgiFhX',DIDI='9GC5eq7DFZsTaxni3443UTrNUdnH5X9VuudZwaFrpump';
const origin='http://127.0.0.1:4180';
async function guard(page){
 const api=[],external=[],errors=[];
 page.on('request',r=>{if(r.url().includes('/api/'))api.push(r.url());if(/^https?:/.test(r.url())&&!r.url().startsWith(origin+'/'))external.push(r.url());});
 page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
 return {api,external,errors};
}
const noOverflow=async page=>expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
async function tools(page){await page.locator('#tools>summary').click();}
async function demo(page){await page.goto('/review.html');await tools(page);await page.getByText('Offline examples',{exact:true}).click();await page.getByRole('button',{name:'Show synthetic example',exact:true}).click();}
const axe=async page=>expect((await new AxeBuilder({page}).analyze()).violations).toEqual([]);
test('before/after empty screen; one scan, one CA; no automatic API or external requests',async({page},info)=>{
 const g=await guard(page);await page.goto('/before.html');await page.screenshot({path:info.outputPath('BEFORE-C2-empty.png'),fullPage:true});await page.locator('.offline-tools details>summary').click();await page.getByRole('button',{name:'Open synthetic examples',exact:true}).click();const before=await page.screenshot({path:info.outputPath('BEFORE-C2-SYNTHETIC-radar.png'),fullPage:true});if(info.project.name==='390-short')console.log('C3_BEFORE_IMAGE='+before.toString('base64'));
 await page.goto('/review.html');await expect(page.getByRole('button',{name:'Scan',exact:true})).toHaveCount(1);await expect(page.getByRole('textbox')).toHaveCount(1);await expect(page.locator('#results')).toContainText('See what changed');
 await page.screenshot({path:info.outputPath('AFTER-C3-empty.png'),fullPage:true});await noOverflow(page);await axe(page);expect(g.api).toEqual([]);expect(g.external).toEqual([]);expect(g.errors).toEqual([]);
});
test('synthetic compact answer fits short iPhone; Track, Details, keyboard, touch and reflow',async({page},info)=>{
 const g=await guard(page);await demo(page);
 const card=page.locator('.result').first();await expect(card).toContainText('Buyers stayed as 15m selling eased');await expect(card).toContainText('0 buys · 0 sells / 5m');await expect(card).toContainText('A tracked wallet sold in this 15m window');
 if([375,390,430].includes(info.project.use.viewport.width)){expect(await card.locator('.caution').evaluate(e=>e.getBoundingClientRect().bottom)).toBeLessThan(664);expect(await card.locator('.detail>summary').evaluate(e=>e.getBoundingClientRect().bottom)).toBeLessThan(664);}
 await noOverflow(page);await axe(page);
 const screenshot=await page.screenshot({path:info.outputPath('AFTER-C3-SYNTHETIC-radar.png'),fullPage:true});
 if(info.project.name==='390-short')console.log('C3_IMAGE='+screenshot.toString('base64'));
 const track=card.getByRole('button',{name:'Track',exact:true});expect(await track.evaluate(e=>e.getBoundingClientRect().height)).toBeGreaterThanOrEqual(44);
 await track.focus();if(info.project.use.hasTouch)await track.tap();else await track.click();await expect(card.getByRole('button',{name:'Tracked',exact:true})).toBeFocused();
 await card.locator('.detail>summary').focus();await page.keyboard.press('Enter');await expect(card.getByRole('heading',{name:'The supply picture'})).toBeVisible();await expect(card).toContainText('97900 tokens');
 await page.keyboard.press('Enter');await expect(card.getByRole('heading',{name:'The supply picture'})).not.toBeVisible();
 await page.addStyleTag({content:':root{font-size:32px}'});await noOverflow(page);await page.screenshot({path:info.outputPath('SYNTHETIC-200-percent-reflow.png'),fullPage:true});
 expect(g.api).toEqual([]);expect(g.external).toEqual([]);expect(g.errors).toEqual([]);
});
test('one-tap details retains original provenance and separates pools, allocations and missing evidence',async({page},info)=>{
 const g=await guard(page);await demo(page);await page.locator('.detail>summary').click();
 await expect(page.locator('.expanded')).toContainText('Who is selling?');await expect(page.locator('.expanded')).toContainText('Who is buying?');await expect(page.locator('.expanded')).toContainText('Is selling slowing?');await expect(page.locator('.expanded')).toContainText('How much remains?');
 await page.getByText('Evidence & exact CA',{exact:true}).click();await expect(page.locator('[data-sub=evidence]')).toContainText(layerExample.mint);await expect(page.locator('[data-sub=evidence]')).toContainText('SYNTHETIC ONLY');
 await expect(page.locator('[data-sub=evidence]')).toContainText('Original transaction locators are not supplied');await noOverflow(page);await axe(page);
 await page.screenshot({path:info.outputPath('SYNTHETIC-evidence.png'),fullPage:true});expect(g.api).toEqual([]);expect(g.external).toEqual([]);expect(g.errors).toEqual([]);
});
test('WOFL and DIDI exact manual offline inputs never substitute historical examples',async({page},info)=>{
 const g=await guard(page);await page.goto('/review.html');
 for(const mint of [WOFL,DIDI]){
  await page.locator('#ca').fill(mint);await page.getByRole('button',{name:'Scan',exact:true}).click();
  await expect(page.locator('#alert')).toContainText('no source request was made');await expect(page.locator('.result')).toHaveCount(1);await expect(page.locator('.result')).toContainText('What changed is not established');
  await expect(page.locator('.result')).not.toContainText('79.31');await expect(page.locator('#demo-banner')).not.toBeVisible();
  await page.locator('.detail>summary').click();await page.getByText('Evidence & exact CA',{exact:true}).click();await expect(page.locator('[data-sub=evidence]')).toContainText(mint);
  await page.screenshot({path:info.outputPath((mint===WOFL?'WOFL':'DIDI')+'-OFFLINE-UNKNOWN.png'),fullPage:true});await noOverflow(page);
  await page.locator('.detail>summary').click();
 }
 expect(g.api).toEqual([]);expect(g.external).toEqual([]);expect(g.errors).toEqual([]);
});
test('rapid manual switching cancels stale responses and preserves CA focus; LOCAL SYNTHETIC wire only',async({page},info)=>{
 const g=await guard(page);let release;const gate=new Promise(resolve=>release=resolve);let oldSeen=false;
 await page.route('**/api/**',async route=>{
  const u=new URL(route.request().url()),mint=u.searchParams.get('mint'),name=u.pathname.split('/').pop();
  if(name==='market'&&mint===WOFL){oldSeen=true;await gate;}
  const body=name==='market'?{mint,pair:layerExample.pool,name:mint===WOFL?'LOCAL TEST OLD':'LOCAL TEST NEW',symbol:mint===WOFL?'OLD':'NEW',marketCap:175000,liquidity:28000,buys:12,sells:20,fetched:Date.now()}:{mint};
  await route.fulfill({status:200,contentType:'application/json',body:JSON.stringify(body)}).catch(()=>{});
 });
 await page.goto('/scout-mobile-c3/');await page.locator('#ca').fill(WOFL);await page.getByRole('button',{name:'Scan',exact:true}).click();await expect.poll(()=>oldSeen).toBe(true);
 await page.locator('#ca').fill(DIDI);await expect(page.locator('#ca')).toBeFocused();await page.locator('#ca').press('Enter');release();
 await expect(page.locator('.token h2')).toHaveText('NEW');await expect(page.locator('#search')).toHaveAttribute('aria-busy','false');await expect(page.locator('#ca')).toHaveValue(DIDI);await expect(page.locator('#ca')).toBeFocused();await expect(page.locator('#results')).not.toContainText('LOCAL TEST OLD');
 await expect(page.locator('.pressure')).toContainText('12 buys · 20 sells');
 await page.evaluate(()=>{const b=document.querySelector('#demo-banner');b.hidden=false;b.textContent='LOCAL SYNTHETIC WIRE · Not live acceptance';});
 await page.screenshot({path:info.outputPath('LOCAL-SYNTHETIC-switching.png'),fullPage:true});await noOverflow(page);expect(g.external).toEqual([]);expect(g.errors).toEqual([]);
});
test('source errors and partial rows stay honest; max five cards; no extra mints fetched',async({page})=>{
 const g=await guard(page);const scan=demoScan(),base=scan.matches[0];
 const mints=[WOFL,DIDI,...Array.from({length:6},(_,i)=>'1'.repeat(31)+'23456789'[i])];
 scan.matches=mints.map((mint,i)=>({...base,mint,name:'LOCAL SYNTHETIC '+i,symbol:'TEST '+i}));scan.passed=8;scan.checked=8;
 await page.route('**/api/**',r=>new URL(r.request().url()).pathname==='/api/radar'?r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(scan)}):r.fulfill({status:503,contentType:'application/json',body:'{}'}));
 await page.goto('/scout-mobile-c3/');await page.getByRole('button',{name:'Scan',exact:true}).click();await expect(page.locator('.result')).toHaveCount(5);await expect(page.locator('#search')).toHaveAttribute('aria-busy','false');
 expect(g.api.length).toBe(11);for(const url of g.api.filter(x=>!x.endsWith('/radar')))expect(mints.slice(0,5)).toContain(new URL(url).searchParams.get('mint'));
 await expect(page.locator('.result').first()).toContainText('5m buy / sell pressure unknown');expect(g.external).toEqual([]);expect(g.errors).toEqual([]);
});
test('expiry removes pressure and current conclusions; stale values explicitly last known',async({page})=>{
 const g=await guard(page);
 await page.route('**/api/**',route=>{const mint=new URL(route.request().url()).searchParams.get('mint');return route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({mint,pair:layerExample.pool,symbol:'LOCAL TEST STALE',marketCap:175000,liquidity:28000,buys:12,sells:20,fetched:Date.now()-180001})});});
 await page.goto('/scout-mobile-c3/');await page.locator('#ca').fill(WOFL);await page.getByRole('button',{name:'Scan',exact:true}).click();await expect(page.locator('#search')).toHaveAttribute('aria-busy','false');await expect(page.locator('.result')).toContainText('last known');await expect(page.locator('.pressure')).toContainText('unknown');await expect(page.locator('.caution')).toContainText('stale');await axe(page);expect(g.errors).toEqual([]);expect(g.external).toEqual([]);
});
test('malformed report, synthetic mode separation and quiet state',async({page})=>{
 const g=await guard(page);await demo(page);await tools(page);await page.getByText('Load B evidence · local JSON',{exact:true}).click();
 const invalid={...layerExample,activate:true};
 await page.locator('#report').setInputFiles({name:'LOCAL-SYNTHETIC-malformed.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(invalid))});await expect(page.locator('#alert')).toContainText('Unsupported or malformed');await expect(page.locator('#demo-banner')).toBeVisible();
 if(!await page.getByText('Offline examples',{exact:true}).evaluate(e=>e.parentElement.open))await page.getByText('Offline examples',{exact:true}).click();await page.getByRole('button',{name:'Return to real-data view',exact:true}).click();await expect(page.locator('#demo-banner')).not.toBeVisible();await expect(page.locator('.result')).toHaveCount(0);
 await page.getByRole('button',{name:'Show empty example',exact:true}).click();await expect(page.locator('#results')).toContainText('Nothing qualified');await expect(page.locator('#demo-banner')).toBeVisible();await noOverflow(page);
 expect(g.api).toEqual([]);expect(g.external).toEqual([]);expect(g.errors).toEqual([]);
});
test('keyboard validation, unavailable recovery and no automatic retry',async({page})=>{
 const g=await guard(page);let failed=true;await page.clock.install({time:new Date()});
 await page.route('**/api/**',r=>failed?r.fulfill({status:503,contentType:'application/json',body:'{}'}):r.fulfill({status:200,contentType:'application/json',body:JSON.stringify({...demoScan(true),asOf:Date.now()})}));
 await page.goto('/scout-mobile-c3/');await page.locator('#ca').fill('not-a-mint');await page.locator('#ca').press('Enter');await expect(page.locator('#ca')).toHaveAttribute('aria-invalid','true');expect(g.api).toEqual([]);
 await page.locator('#ca').fill('');await page.locator('#ca').press('Enter');await expect(page.locator('#results')).toContainText('Evidence unavailable');expect(g.api.length).toBe(1);
 await page.getByRole('button',{name:'Scan',exact:true}).click();await expect(page.locator('#alert')).toContainText('Wait ten seconds');expect(g.api.length).toBe(1);failed=false;await page.clock.fastForward(11000);await page.getByRole('button',{name:'Scan',exact:true}).click();await expect(page.locator('#results')).toContainText('Nothing qualified');expect(g.api.length).toBe(2);expect(g.external).toEqual([]);expect(g.errors).toEqual([]);
});
