import {test,expect} from '../../../consumer-mvp/web/node_modules/@playwright/test/index.mjs';
import AxeBuilder from '../../../consumer-mvp/web/node_modules/@axe-core/playwright/dist/index.mjs';
import {demoScan,demoIntel,demoFees,DEMO_TIME} from '../../private-preview/public/scout-v4/fixtures.mjs';
import {demoWave} from '../../private-preview/public/scout-v4/wave-fixtures.mjs';
const mint=demoScan().matches[0].mint,other=demoScan().matches[1].mint;
async function guard(page){
 const external=[],errors=[],api=[];
 page.on('request',r=>{if(/^https?:/.test(r.url())&&!r.url().startsWith('http://127.0.0.1:4178/'))external.push(r.url());if(r.url().includes('/api/'))api.push(r.url());});
 page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:4178/')?r.continue():r.abort());
 return {external,errors,api};
}
const noOverflow=async page=>expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
async function examples(page){
 await page.goto('/review.html');await page.getByText('Review examples · offline only',{exact:true}).click();
 await page.getByRole('button',{name:'Open synthetic examples',exact:true}).click();
}
test('SYNTHETIC first-use, compact evidence, keyboard, touch and 200% reflow',async({page},info)=>{
 const g=await guard(page);await page.goto('/review.html');expect(g.api).toEqual([]);
 await expect(page.getByRole('heading',{name:'Radar',exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Scan now',exact:true}).click();
 await expect(page.getByRole('alert')).toContainText('Offline review');
 await examples(page);await expect(page.locator('#demo-banner')).toBeVisible();
 const first=page.locator('.candidate').first();await expect(first).toContainText('REAWAKENING');
 for(const text of ['Observed drawdown','Repeat buyers','Sell volume Δ','Thin liquidity','Creator sales'])await expect(first).toContainText(text);
 await noOverflow(page);
 if(info.project.name==='390-short'){
  expect(await first.locator('.unknown').first().evaluate(e=>e.getBoundingClientRect().bottom)).toBeLessThanOrEqual(584);
  expect(await first.getByRole('button',{name:'Investigate',exact:true}).evaluate(e=>e.getBoundingClientRect().bottom)).toBeLessThanOrEqual(600);
 }
 await page.screenshot({path:info.outputPath('SYNTHETIC-radar-full.png'),fullPage:true});
 if(info.project.name==='390-short'){const shot=await page.screenshot({path:info.outputPath('SYNTHETIC-radar-390x664.png')});console.log('SCOUT_V4_SCREENSHOT='+shot.toString('base64'));}
 expect((await new AxeBuilder({page}).analyze()).violations).toEqual([]);
 await first.getByText('Wave evidence & transaction receipts',{exact:true}).focus();await page.keyboard.press('Enter');
 await expect(first).toContainText('SYNTHETIC reference');
 const dimensions=await page.locator('.bottom-nav button').evaluateAll(nodes=>nodes.map(n=>n.getBoundingClientRect().height));expect(dimensions.every(h=>h>=44)).toBe(true);
 await page.evaluate(()=>document.documentElement.style.fontSize='32px');await noOverflow(page);
 await page.screenshot({path:info.outputPath('SYNTHETIC-reflow-200.png'),fullPage:true});
 expect(g.api).toEqual([]);expect(g.external).toEqual([]);expect(g.errors).toEqual([]);
});
test('SYNTHETIC investigation retains fee evidence, provenance, copy fallback and Radar position',async({page},info)=>{
 const g=await guard(page);await examples(page);
 const button=page.getByRole('button',{name:'Investigate',exact:true}).last();await button.scrollIntoViewIfNeeded();const y=await page.evaluate(()=>scrollY);await button.click();
 await expect(page.locator('.wave-brief')).toContainText('DISTRIBUTING');
 for(const h of ['Why is this moving?','Who is buying?','Who is benefiting?','What could go wrong?'])await expect(page.getByRole('heading',{name:h,exact:true})).toBeVisible();
 await page.getByText('Creator, whale & wallet findings',{exact:true}).click();await expect(page.locator('.wave-brief')).toContainText('Creator sales');
 await page.evaluate(()=>Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async()=>{throw Error('Denied for test');}}}));
 await page.getByRole('button',{name:'Copy CA',exact:true}).click();await expect(page.locator('#toast')).toContainText('Copy unavailable');
 await page.screenshot({path:info.outputPath('SYNTHETIC-investigate.png'),fullPage:true});
 await page.getByRole('button',{name:'Back',exact:false}).click();await expect.poll(async()=>Math.abs(await page.evaluate(()=>scrollY)-y)).toBeLessThan(3);
 expect(g.errors).toEqual([]);expect(g.external).toEqual([]);expect(g.api).toEqual([]);
});
test('SYNTHETIC watchlist keeps absent candidates, stays separate from genuine storage, Performance secondary',async({page},info)=>{
 const g=await guard(page);await examples(page);
 await page.getByRole('button',{name:'Watch DEMO FOX',exact:true}).click();
 await page.getByRole('button',{name:'WATCHLIST',exact:true}).click();
 await expect(page.locator('#screen')).toContainText('DEMO / SYNTHETIC · memory only');
 await expect(page.locator('.watch-entry')).toContainText('One observation only');
 await page.getByRole('button',{name:'Quiet synthetic scan',exact:true}).click();
 await page.getByRole('button',{name:'WATCHLIST',exact:true}).click();
 await expect(page.locator('.watch-entry')).toContainText('Not in the loaded Radar view');
 await page.screenshot({path:info.outputPath('SYNTHETIC-watchlist.png'),fullPage:true});
 await page.getByRole('button',{name:'Performance',exact:true}).click();
 await expect(page.getByRole('heading',{name:'Performance',exact:true})).toBeVisible();await expect(page.locator('#screen')).toContainText('DEMO / SYNTHETIC');
 await page.getByRole('button',{name:'Exit examples',exact:true}).click();await page.getByRole('button',{name:'WATCHLIST',exact:true}).click();
 await expect(page.locator('.watch-entry')).toHaveCount(0);
 expect(await page.evaluate(()=>localStorage.getItem('unfarmd.scout.v4.watch.1'))).toBeNull();
 expect(g.api).toEqual([]);expect(g.errors).toEqual([]);
});
test('SYNTHETIC wire: arbitrary low-cap mint, manual persistent checkpoints and stale state',async({page},info)=>{
 const g=await guard(page);await page.clock.install({time:DEMO_TIME});
 let phase=0;
 await page.route('**/api/*',async route=>{
  const u=new URL(route.request().url()),m=u.searchParams.get('mint'),name=u.pathname.split('/').at(-1),at=DEMO_TIME+phase*60000;
  let data;
  if(name==='wave'){data=demoWave(m,phase?'ACCUMULATING':'RESET',at);data.mode='public';delete data.snapshot.evidence[0].sourceType;data.snapshot.evidence[0].source='SYNTHETIC TEST WIRE';data.snapshot.evidence[0].sha256='a'.repeat(64);}
  else if(name==='market')data={mint:m,pair:other,marketCap:phase?2400:2000,liquidity:1200,fetched:at,name:'SYNTHETIC LOW CAP',symbol:'TEST',logo:'https://example.invalid/untrusted-pixel',volume5m:35,change5m:null};
  else if(name==='intel')data={...demoIntel(m),fetched:at,updatedAt:new Date(at).toISOString()};
  else if(name==='lookup')data={...demoFees(m),fetched:new Date(at).toISOString()};
  else data={mint:m,createdAt:at-86400000};
  await route.fulfill({status:200,contentType:'application/json',body:JSON.stringify(data)});
 });
 await page.goto('/scout-v4/#lookup='+mint);expect(g.api).toEqual([]);
 await page.addStyleTag({content:'#demo-banner{display:block!important}'});
 await expect(page.locator('#mint-input')).toHaveValue(mint);await page.getByRole('button',{name:'Check token',exact:true}).click();
 await expect(page.getByRole('button',{name:'Refresh evidence',exact:true})).toBeEnabled();expect(g.api).toHaveLength(5);
 await expect(page.locator('.wave-brief')).toContainText('RESET');await expect(page.locator('#screen')).toContainText('$2K');
 await page.getByRole('button',{name:'Watch',exact:true}).click();
 phase=1;await page.clock.fastForward(60001);await page.getByRole('button',{name:'Refresh evidence',exact:true}).click();
 await expect(page.getByRole('button',{name:'Refresh evidence',exact:true})).toBeEnabled();expect(g.api).toHaveLength(10);
 await page.getByRole('button',{name:'WATCHLIST',exact:true}).click();
 await expect(page.locator('.watch-entry')).toContainText('+20%');await expect(page.locator('.watch-entry')).toContainText('RESET → ACCUMULATING');
 await page.screenshot({path:info.outputPath('SYNTHETIC-watch-transition.png'),fullPage:true});
 await page.reload();await expect(page.locator('.watch-entry')).toContainText('SYNTHETIC LOW CAP');expect(g.api).toHaveLength(10);
 await page.clock.fastForward(240001);await expect(page.locator('.watch-entry')).toContainText('CURRENT STATE UNKNOWN');
 await expect(page.locator('.watch-entry')).toContainText('stale or missing');
 await page.getByText('Device privacy & clear list',{exact:true}).click();await page.getByRole('button',{name:'Clear V4 watchlist',exact:true}).click();
 await expect(page.locator('.watch-entry')).toHaveCount(0);expect(g.external).toEqual([]);expect(g.errors).toEqual([]);
});
test('named live-case inputs stay manual; unavailable evidence never becomes a synthetic result',async({page})=>{
 const g=await guard(page);
 await page.route('**/api/*',route=>route.fulfill({status:503,contentType:'application/json',body:'{"error":"No actual wave input available"}'}));
 const cases=[['ST','D69K7CpWYCd3WxPsygBPBP9HoNdssAiEb2SRTWARfpcV'],['CIV','C1VDzq69QYzNvzbDipsA4ofCeFbenXarbnT6thgW7siP'],['Nemotron','Dq6yzGfuSub6K3adMhRB375AzFgyRZo31U95b3uiPtJ3'],['Freenet','4fLuSiBTiMsJRmYqnY5sGuVsaDR7UwRt3cZTur4npump']];
 await page.goto('/scout-v4/#lookup');
 let requests=0;
 for(const [name,ca]of cases){
  await page.getByText('Named live-test inputs · not results',{exact:true}).click();
  await page.getByRole('button',{name,exact:true}).click();await expect(page.locator('#mint-input')).toHaveValue(ca);expect(g.api).toHaveLength(requests);
  await page.getByRole('button',{name:'Check token',exact:true}).click();await expect(page.getByRole('button',{name:'Refresh evidence',exact:true})).toBeEnabled();
  requests+=5;expect(g.api).toHaveLength(requests);await expect(page.locator('.wave-brief')).toContainText('INSUFFICIENT EVIDENCE');await expect(page.locator('#screen')).not.toContainText('DEMO FOX');
  await page.getByRole('button',{name:'INVESTIGATE',exact:true}).click();
 }
 expect(g.external).toEqual([]);expect(g.errors).toEqual([]);
});

test('SYNTHETIC canceled scan -> Investigate waits for old reads without weakening cooldowns',async({page})=>{
 const g=await guard(page);await page.clock.install({time:DEMO_TIME});
 await page.route('**/api/*',async route=>{
  const u=new URL(route.request().url()),m=u.searchParams.get('mint'),name=u.pathname.split('/').at(-1);
  let data;
  if(name==='radar')data=demoScan();
  else if(name==='wave'){await new Promise(resolve=>setTimeout(resolve,1000));data=demoWave(m);data.mode='public';delete data.snapshot.evidence[0].sourceType;data.snapshot.evidence[0].sha256='b'.repeat(64);}
  else if(name==='market')data={mint:m,pair:other,marketCap:2000,liquidity:1200,fetched:DEMO_TIME,name:'SYNTHETIC MANUAL DETAIL',symbol:'DETAIL',volume5m:35,change5m:null};
  else if(name==='intel')data=demoIntel(m);else if(name==='lookup')data=demoFees(m);else data={mint:m};
  await route.fulfill({status:200,contentType:'application/json',body:JSON.stringify(data)}).catch(()=>{});
 });
 await page.goto('/scout-v4/');await page.getByRole('button',{name:'Scan now',exact:true}).click();
 await expect.poll(()=>g.api.length).toBe(3);
 await page.getByRole('button',{name:'Investigate',exact:true}).first().click();
 await expect(page.getByRole('button',{name:'Refresh evidence',exact:true})).toBeEnabled();
 await expect(page.getByRole('heading',{name:'DETAIL',exact:true})).toBeVisible();
 await expect(page.locator('.wave-brief')).toContainText('INSUFFICIENT EVIDENCE');
 await expect(page.locator('#screen')).not.toContainText('Read budget reached');
 // A canceled source attempt still consumes its cooldown. No immediate wave retry.
 expect(g.api.filter(url=>url.includes('/wave?'))).toHaveLength(2);
 expect(g.api).toHaveLength(7);expect(g.external).toEqual([]);expect(g.errors).toEqual([]);
});
