import {test,expect} from '../../../consumer-mvp/web/node_modules/@playwright/test/index.mjs';
import AxeBuilder from '../../../consumer-mvp/web/node_modules/@axe-core/playwright/dist/index.mjs';
const base='http://127.0.0.1:4184',headers={'x-local-synthetic':'1'};
test('actual B330 HTTP and PG/TLS: close browser before capture, reopen nine checkpoints, then verified graduation episode',async({browser},info)=>{
 const mint='1'.repeat(31)+String(['375','390','430','webkit-375','webkit-390','webkit-430','desktop'].indexOf(info.project.name)+2);
 const options={baseURL:base,viewport:info.project.use.viewport,isMobile:!!info.project.use.isMobile,hasTouch:!!info.project.use.hasTouch};
 let context=await browser.newContext(options);await context.addCookies([{name:'scout_synthetic_owner',value:'local-only',url:base,httpOnly:true,sameSite:'Strict'}]);
 let page=await context.newPage();await page.goto('/scout-mobile-c3/');await page.locator('#ca').fill(mint);await page.locator('#ca').press('Enter');await expect(page.locator('#save-status')).toContainText('server accepted tracking');
 const index=await context.request.get('/api/scout-genesis/index',{headers:{'sec-fetch-site':'same-origin'}});expect(index.status()).toBe(200);const row=(await index.json()).rows.find(r=>r.mint===mint);expect(row).toBeTruthy();
 await context.close(); // owner cookie recreated by the local test issuer; no browser state is restored.
 context=await browser.newContext(options);await context.addCookies([{name:'scout_synthetic_owner',value:'local-only',url:base,httpOnly:true,sameSite:'Strict'}]);
 await expect.poll(async()=>{await context.request.post('/__synthetic_worker',{headers});const r=await context.request.get('/api/scout-genesis/check/'+row.id,{headers:{'sec-fetch-site':'same-origin'}});return Boolean((await r.json()).rows[0].initial);},{intervals:[500],timeout:13000}).toBe(true);
 page=await context.newPage();const calls=[],external=[],errors=[];page.on('request',r=>{if(r.url().includes('/api/'))calls.push(r);if(!r.url().startsWith(base))external.push(r.url());});page.on('pageerror',e=>errors.push(e.message));
 await page.goto('/scout-mobile-c3/');expect(await page.evaluate(()=>localStorage.length)).toBe(0);await page.getByRole('tab',{name:'TRACKING',exact:true}).click();const card=page.locator('[data-record="'+row.id+'"]');await expect(card).toBeVisible();await expect(card.locator('.horizons>div')).toHaveCount(9);await expect(card).toContainText('Last observed');
 await card.getByRole('button',{name:'Details',exact:true}).click();await expect(page.locator('.genesis-result')).toHaveAttribute('data-mint',mint);await expect(page.locator('.bond-stage')).toContainText('Pre-bond');
 await context.request.post('/__synthetic_graduation/'+row.id,{headers});
 await expect.poll(async()=>{await context.request.post('/__synthetic_worker',{headers});const r=await context.request.get('/api/scout-genesis/check/'+row.id,{headers:{'sec-fetch-site':'same-origin'}});return (await r.json()).rows[0].episodes.length;},{intervals:[500],timeout:12000}).toBe(2);
 await page.locator('#refresh').click();await expect(page.locator('.bond-stage')).toContainText('Post-bond');await page.getByText('Details & nine checkpoints',{exact:true}).click();await expect(page.locator('[data-checkpoints="1"]>div')).toHaveCount(9);await expect(page.locator('.graduation')).toContainText('Original entry stays unchanged');
 expect(calls.filter(r=>r.method()==='POST')).toHaveLength(0);expect(external).toEqual([]);expect(errors).toEqual([]);expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);expect((await new AxeBuilder({page}).analyze()).violations).toEqual([]);
 const image=await page.screenshot({path:info.outputPath('GENESIS-LOCAL-PG-reopen-graduation-'+info.project.name+'.png'),fullPage:true});if(info.project.name==='390')console.log('GENESIS_PG_IMAGE='+image.toString('base64'));
 await context.close();
});
test('actual owner denial never accepts tracking or falls back to provider lookup',async({page})=>{
 const hits=[];page.on('request',r=>{if(r.url().includes('/api/'))hits.push(r.url());});await page.goto('/scout-mobile-c3/');await page.locator('#ca').fill('11111111111111111111111111111112');await page.locator('#ca').press('Enter');await expect(page.locator('#save-status')).toContainText('unavailable');await expect(page.locator('#check-panel')).toHaveAttribute('aria-busy','false');expect(hits.every(x=>new URL(x).pathname.startsWith('/api/scout-genesis'))).toBe(true);await expect(page.locator('#check-result')).toContainText('INSUFFICIENT DATA');
});
