import {test,expect} from '../../../consumer-mvp/web/node_modules/@playwright/test/index.mjs';
import AxeBuilder from '../../../consumer-mvp/web/node_modules/@axe-core/playwright/dist/index.mjs';
import {demoScan,demoIntel,demoFees,DEMO_TIME} from '../../private-preview/public/scout-forensics/fixtures.mjs';
import {demoWave} from '../../private-preview/public/scout-forensics/wave-fixtures.mjs';
import {WOFL_MINT} from '../../private-preview/public/scout-forensics/supply.mjs';
const mint=demoScan().matches[0].mint,other=demoScan().matches[1].mint;
async function guard(page){
 const external=[],errors=[],api=[];
 page.on('request',r=>{if(/^https?:/.test(r.url())&&!r.url().startsWith('http://127.0.0.1:4179/'))external.push(r.url());if(r.url().includes('/api/'))api.push(r.url());});
 page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:4179/')?r.continue():r.abort());
 return {external,errors,api};
}
const noOverflow=async page=>expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
async function tools(page){const d=page.locator('.offline-tools details');if(!await d.evaluate(e=>e.open))await d.locator('summary').click();}
async function examples(page){
 await page.goto('/review.html');await tools(page);await page.getByRole('button',{name:'Open synthetic examples',exact:true}).click();
}
test('SYNTHETIC compact Radar, filters, keyboard/touch, axe and 200% reflow',async({page},info)=>{
 const g=await guard(page);await examples(page);
 const first=page.locator('.compact-card').first();await expect(first).toContainText('REAWAKENING');
 await expect(first).toContainText('Thin liquidity');await expect(first).toContainText('Sell volume');
 await noOverflow(page);
 if(info.project.name==='390-short'){
  expect(await first.locator('.warning').evaluate(e=>e.getBoundingClientRect().bottom)).toBeLessThan(580);
  expect(await first.getByRole('button',{name:'Inspect',exact:true}).evaluate(e=>e.getBoundingClientRect().bottom)).toBeLessThan(600);
 }
 await page.screenshot({path:info.outputPath('SYNTHETIC-radar.png'),fullPage:true});
 if(info.project.name==='390-short'){const shot=await page.screenshot({path:info.outputPath('SYNTHETIC-radar-390x664.png')});console.log('SCOUT_RADAR_IMAGE='+shot.toString('base64'));}
 expect((await new AxeBuilder({page}).analyze()).violations).toEqual([]);
 await page.getByRole('button',{name:'Distribution',exact:true}).click();await expect(page.locator('.compact-card')).toHaveCount(1);await expect(page.locator('.compact-card')).toContainText('DISTRIBUTING');
 await page.getByRole('button',{name:'Accumulating',exact:true}).click();await expect(page.locator('#screen')).toContainText('No supported matches');
 await page.getByRole('button',{name:'All',exact:true}).click();await expect(page.locator('.compact-card')).toHaveCount(2);
 await first.getByText('Evidence & exact CA',{exact:true}).focus();await page.keyboard.press('Enter');await expect(first.locator('code')).toContainText(mint);
 const sizes=await page.locator('button:visible,summary:visible').evaluateAll(nodes=>nodes.map(n=>n.getBoundingClientRect().height));expect(sizes.every(h=>h>=44)).toBe(true);
 if(info.project.use.hasTouch)await page.getByRole('button',{name:'INSPECT',exact:true}).tap();else await page.getByRole('button',{name:'INSPECT',exact:true}).click();
 await page.getByLabel('Solana token contract address').focus();await expect(page.locator('body')).toHaveClass(/typing/);await page.keyboard.type('not a mint');await expect(page.locator('#mint-input')).toHaveValue('not a mint');await page.keyboard.press('Enter');await expect(page.locator('#lookup-error')).toContainText('complete Solana');
 await page.keyboard.press('Tab');await page.keyboard.press('Tab');await page.evaluate(()=>document.documentElement.style.fontSize='32px');await noOverflow(page);
 await page.screenshot({path:info.outputPath('SYNTHETIC-reflow-200.png'),fullPage:true});
 expect(g.api).toEqual([]);expect(g.external).toEqual([]);expect(g.errors).toEqual([]);
});
test('WOFL supplied historical illustration stays outside discovery and genuine tracking',async({page},info)=>{
 const g=await guard(page);await page.goto('/review.html');await tools(page);await page.getByRole('button',{name:'WOFL historical illustration',exact:true}).click();
 await expect(page.locator('#demo-banner')).toHaveText('HISTORICAL ILLUSTRATION · NOT LIVE / NOT VERIFIED');
 await expect(page.getByRole('heading',{name:'WOFL',exact:true})).toBeVisible();
 await expect(page.locator('.supply')).toContainText('ACTIVE DISTRIBUTION');await expect(page.locator('.supply')).toContainText('Source time and transaction receipts were not supplied');
 await expect(page.locator('.inventory-legend dd')).toHaveText(['Unknown','Unknown','Unknown','Unknown']);
 await noOverflow(page);
 if(info.project.name==='390-short')expect(await page.locator('.take').evaluate(e=>e.getBoundingClientRect().bottom)).toBeLessThan(450);
 await page.screenshot({path:info.outputPath('HISTORICAL-WOFL.png'),fullPage:true});
 if(info.project.name==='390-short'){const shot=await page.screenshot({path:info.outputPath('HISTORICAL-WOFL-390x664.png')});console.log('SCOUT_WOFL_IMAGE='+shot.toString('base64'));}
 expect((await new AxeBuilder({page}).analyze()).violations).toEqual([]);
 await page.getByText('Who controls the supply?',{exact:true}).focus();await page.keyboard.press('Enter');
 for(const v of ['79.31%','20.78%','4.54%'])await expect(page.locator('.supply')).toContainText(v);
 await expect(page.locator('.supply')).toContainText('Categories may overlap');
 await page.getByText('Exact CA',{exact:true}).click();await expect(page.locator('code')).toContainText(WOFL_MINT);
 await page.evaluate(()=>Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async()=>{throw Error('Denied in test');}}}));
 await page.getByRole('button',{name:'Copy CA',exact:true}).click();await expect(page.locator('#toast')).toContainText('Copy unavailable');
 await page.evaluate(()=>document.documentElement.style.fontSize='32px');await noOverflow(page);
 await page.getByRole('button',{name:'TRACKING',exact:true}).click();await expect(page.locator('#screen')).toContainText('Your next look starts here');await expect(page.locator('#screen')).not.toContainText('WOFL');
 expect(g.api).toEqual([]);expect(g.external).toEqual([]);expect(g.errors).toEqual([]);
});
test('SYNTHETIC Inspect retains original fee, market and wallet details and returns to Radar position',async({page},info)=>{
 const g=await guard(page);await examples(page);
 const last=page.getByRole('button',{name:'Inspect',exact:true}).last();await last.scrollIntoViewIfNeeded();await page.evaluate(()=>document.addEventListener('click',()=>{window.departureScrollY=scrollY;},{capture:true,once:true}));await last.click();const y=await page.evaluate(()=>window.departureScrollY);
 await expect(page.locator('.supply')).toContainText('SUPPLY UNKNOWN');
 for(const label of ['Market & detection','Wallet participation','Creator fees & beneficiaries','Other risks & missing proof']){
  await page.getByText(label,{exact:true}).click();
 }
 await expect(page.locator('#screen')).toContainText('90% allocated');await expect(page.locator('#screen')).toContainText('Accrued fees are not verified distributions');
 await page.getByText('Second-wave observations',{exact:true}).click();await expect(page.locator('.wave-brief')).toContainText('DISTRIBUTING');
 await noOverflow(page);await page.screenshot({path:info.outputPath('SYNTHETIC-inspect-expanded.png'),fullPage:true});
 await page.getByRole('button',{name:'Back',exact:false}).click();await expect.poll(async()=>Math.abs(await page.evaluate(()=>scrollY)-y)).toBeLessThan(3);
 expect(g.api).toEqual([]);expect(g.external).toEqual([]);expect(g.errors).toEqual([]);
});
test('SYNTHETIC Tracking retains disappeared candidates; Performance remains secondary',async({page},info)=>{
 const g=await guard(page);await examples(page);
 await page.getByRole('button',{name:'Track DEMO FOX',exact:true}).click();await page.getByRole('button',{name:'TRACKING',exact:true}).click();
 await expect(page.locator('#screen')).toContainText('Manual only · no background collection');await expect(page.locator('#screen')).toContainText('Not scheduled');await expect(page.locator('#screen')).toContainText('Unknown · no schedule');
 await tools(page);await page.getByRole('button',{name:'Quiet synthetic scan',exact:true}).click();await page.getByRole('button',{name:'TRACKING',exact:true}).click();
 await page.locator('.tracked-entry>summary').click();await expect(page.locator('.tracked-entry')).toContainText('disappearance is not a sale or failure');
 await page.screenshot({path:info.outputPath('SYNTHETIC-tracking.png'),fullPage:true});await noOverflow(page);
 expect((await new AxeBuilder({page}).analyze()).violations).toEqual([]);
 await page.getByRole('button',{name:'Performance',exact:true}).click();await expect(page.getByRole('heading',{name:'Performance',exact:true})).toBeVisible();
 await tools(page);await page.getByRole('button',{name:'Exit examples',exact:true}).click();await page.getByRole('button',{name:'TRACKING',exact:true}).click();await expect(page.locator('.tracked-entry')).toHaveCount(0);
 expect(await page.evaluate(()=>localStorage.getItem('unfarmd.scout.v4.watch.1'))).toBeNull();expect(g.api).toEqual([]);expect(g.errors).toEqual([]);
});
test('SYNTHETIC wire: arbitrary CA, partial evidence, manual persistence and stale state',async({page})=>{
 const g=await guard(page);await page.clock.install({time:DEMO_TIME});let phase=0;
 await page.route('**/api/*',async route=>{
  const u=new URL(route.request().url()),m=u.searchParams.get('mint'),name=u.pathname.split('/').at(-1),at=DEMO_TIME+phase*60000;
  if(name==='profile')return route.fulfill({status:503,contentType:'application/json',body:'{"error":"SYNTHETIC unavailable provider"}'});
  let data;
  if(name==='wave'){data=demoWave(m,phase?'ACCUMULATING':'RESET',at);data.mode='public';delete data.snapshot.evidence[0].sourceType;data.snapshot.evidence[0].source='SYNTHETIC TEST WIRE';data.snapshot.evidence[0].sha256='a'.repeat(64);}
  else if(name==='market')data={mint:m,pair:other,marketCap:phase?2400:2000,liquidity:1200,fetched:at,name:'SYNTHETIC LOW CAP',symbol:'TEST',logo:'https://example.invalid/pixel',volume5m:35,change5m:null};
  else if(name==='intel')data={...demoIntel(m),fetched:at,updatedAt:new Date(at).toISOString()};
  else data={...demoFees(m),fetched:new Date(at).toISOString()};
  await route.fulfill({status:200,contentType:'application/json',body:JSON.stringify(data)});
 });
 await page.goto('/scout-forensics/#lookup='+mint);expect(g.api).toEqual([]);await page.getByRole('button',{name:'Check token',exact:true}).click();
 await expect(page.getByRole('button',{name:'Refresh evidence',exact:true})).toBeEnabled();expect(g.api).toHaveLength(5);
 await expect(page.locator('.supply')).toContainText('SUPPLY UNKNOWN');await expect(page.locator('#screen')).toContainText('$2K');
 await page.getByRole('button',{name:'Track',exact:true}).click();
 phase=1;await page.clock.fastForward(60001);await page.getByRole('button',{name:'Refresh evidence',exact:true}).click();await expect(page.getByRole('button',{name:'Refresh evidence',exact:true})).toBeEnabled();
 await page.clock.fastForward(180001);await expect(page.locator('.market-clock')).toContainText('Stale · last market observation');
 await page.getByRole('button',{name:'TRACKING',exact:true}).click();await expect(page.locator('.tracked-entry')).toContainText('+20%');await expect(page.locator('#screen')).toContainText('2 in this tab');
 await page.locator('.tracked-entry>summary').click();await expect(page.locator('.tracked-entry')).toContainText('RESET → ACCUMULATING');
 await page.reload();expect(g.api).toHaveLength(10);await expect(page.locator('.tracked-entry')).toContainText('TEST');await expect(page.locator('#screen')).toContainText('0 in this tab');
 await page.clock.fastForward(240001);await expect(page.locator('.tracked-entry')).toContainText('Stale / missing observation');
 await page.getByText('Device privacy & clear list',{exact:true}).click();await page.getByRole('button',{name:'Clear V4 watchlist',exact:true}).click();await expect(page.locator('.tracked-entry')).toHaveCount(0);
 expect(g.external).toEqual([]);expect(g.errors).toEqual([]);
});
test('SYNTHETIC delayed old lookup cannot replace newer lookup; named WOFL lookup never loads fixture',async({page})=>{
 const g=await guard(page);await page.clock.install({time:DEMO_TIME});
 await page.route('**/api/*',async route=>{
  const u=new URL(route.request().url()),m=u.searchParams.get('mint'),name=u.pathname.split('/').at(-1);
  if(m===mint)await new Promise(resolve=>setTimeout(resolve,500));
  let data=name==='market'?{mint:m,pair:other,marketCap:2000,liquidity:1200,fetched:DEMO_TIME,name:m===mint?'SYNTHETIC OLD':'SYNTHETIC NEW',symbol:m===mint?'OLD':'NEW'}:{error:'SYNTHETIC unavailable'};
  await route.fulfill({status:name==='market'?200:503,contentType:'application/json',body:JSON.stringify(data)}).catch(()=>{});
 });
 await page.goto('/scout-forensics/#lookup='+mint);await page.getByRole('button',{name:'Check token',exact:true}).click();await expect.poll(()=>g.api.length).toBe(2);
 await page.getByRole('button',{name:'INSPECT',exact:true}).click();await page.locator('#mint-input').fill(WOFL_MINT);await page.getByRole('button',{name:'Check token',exact:true}).click();
 await expect(page.getByRole('button',{name:'Refresh evidence',exact:true})).toBeEnabled();await expect(page.getByRole('heading',{name:'NEW',exact:true})).toBeVisible();
 await expect(page.locator('.supply')).toContainText('SUPPLY UNKNOWN');await expect(page.locator('#screen')).not.toContainText('79.31%');await expect(page.locator('#screen')).not.toContainText('SYNTHETIC OLD');
 await page.waitForTimeout(600);await expect(page.getByRole('heading',{name:'NEW',exact:true})).toBeVisible();expect(g.api).toHaveLength(7);
 expect(g.external).toEqual([]);expect(g.errors).toEqual([]);
});
test('Offline standalone denies source requests, preserves empty/error and exact-mint input',async({page},info)=>{
 const g=await guard(page);await page.goto('/review.html');await page.getByRole('button',{name:'Scan now',exact:true}).click();await expect(page.getByRole('alert')).toContainText('Offline review');
 await page.getByRole('button',{name:'INSPECT',exact:true}).click();await page.locator('#mint-input').fill(WOFL_MINT);await page.getByRole('button',{name:'Check token',exact:true}).click();
 await expect(page.getByRole('button',{name:'Refresh evidence',exact:true})).toBeEnabled();await expect(page.locator('.supply')).toContainText('SUPPLY UNKNOWN');await expect(page.locator('#screen')).not.toContainText('79.31%');
 await noOverflow(page);await page.screenshot({path:info.outputPath('OFFLINE-unavailable.png'),fullPage:true});
 expect(g.api).toEqual([]);expect(g.external).toEqual([]);expect(g.errors).toEqual([]);
});

test('deferred navigation never steals an explicitly focused CA field',async({page})=>{
 const g=await guard(page);await page.goto('/review.html');
 await page.evaluate(()=>{window.pendingNavigation=[];window.originalRAF=window.requestAnimationFrame;window.requestAnimationFrame=cb=>{window.pendingNavigation.push(cb);return 1;};});
 await page.getByRole('button',{name:'INSPECT',exact:true}).click();await page.locator('#mint-input').focus();
 await page.evaluate(()=>{window.requestAnimationFrame=window.originalRAF;window.pendingNavigation.forEach(cb=>cb(performance.now()));});
 await expect(page.locator('#mint-input')).toBeFocused();await page.keyboard.type('invalid');await page.keyboard.press('Enter');await expect(page.locator('#lookup-error')).toContainText('complete Solana');
 expect(g.api).toEqual([]);expect(g.errors).toEqual([]);
});

test('actual B output mobile brief and DIDI missing historical evidence stay separated',async({page},info)=>{
 const g=await guard(page);await page.goto('/review.html');await tools(page);await page.getByRole('button',{name:'B engine synthetic example',exact:true}).click();
 await expect(page.locator('.b-intelligence')).toContainText('ABSORBING SUPPLY');await expect(page.locator('.b-intelligence')).toContainText('97900.000000 tokens');
 if(info.project.name==='390-short'){expect(await page.locator('.b-intelligence .tracking-health').evaluate(e=>e.getBoundingClientRect().bottom)).toBeLessThan(600);const shot=await page.screenshot({path:info.outputPath('SYNTHETIC-B319-390x664.png')});console.log('SCOUT_B319_IMAGE='+shot.toString('base64'));}
 await page.getByText('Wallet intelligence',{exact:true}).click();await expect(page.locator('.b-intelligence')).toContainText('Genuine prospective sample: 0');await noOverflow(page);
 expect((await new AxeBuilder({page}).analyze()).violations).toEqual([]);
 await page.screenshot({path:info.outputPath('SYNTHETIC-B319-wallets.png'),fullPage:true});
 await tools(page);await page.getByRole('button',{name:'DIDI historical case',exact:true}).click();await expect(page.locator('#demo-banner')).toContainText('HISTORICAL');await expect(page.locator('#screen')).toContainText('No exact mint');await expect(page.locator('#screen')).not.toContainText('97900');
 await page.screenshot({path:info.outputPath('HISTORICAL-DIDI-unavailable.png'),fullPage:true});expect(g.api).toEqual([]);expect(g.external).toEqual([]);expect(g.errors).toEqual([]);
});
