// Current mobile -> genuine B333 HTTP/PG/TLS/worker -> actual A decoder, SYNTHETIC wire only.
import {test,expect} from '../../../consumer-mvp/web/node_modules/@playwright/test/index.mjs';
import AxeBuilder from '../../../consumer-mvp/web/node_modules/@axe-core/playwright/dist/index.mjs';
import {M} from './fixtures.mjs';
const base='http://127.0.0.1:4184',headers={'x-local-synthetic':'1'};
test('actual native bridge survives phone context closure and shows unpriced pre/post receipts',async({browser},info)=>{
 test.setTimeout(45000);
 const options={baseURL:base,viewport:info.project.use.viewport,isMobile:!!info.project.use.isMobile,hasTouch:!!info.project.use.hasTouch};
 async function open(){const c=await browser.newContext(options);await c.addCookies([{name:'scout_synthetic_owner',value:'local-only',url:base,httpOnly:true,sameSite:'Strict'}]);return c;}
 let context=await open(),page=await context.newPage();await page.goto('/scout-mobile-c3/');await page.locator('#ca').fill(M);await page.locator('#ca').press('Enter');await expect(page.locator('#save-status')).toContainText('server accepted tracking');
 const idx=await context.request.get('/api/scout-genesis/index',{headers:{'sec-fetch-site':'same-origin'}}),row=(await idx.json()).rows.sort((a,b)=>b.acceptedAt-a.acceptedAt)[0];await context.close();
 context=await open();
 const detail=async()=>{const r=await context.request.get('/api/scout-genesis/check/'+row.id,{headers:{'sec-fetch-site':'same-origin'}});expect(r.status()).toBe(200);return (await r.json()).rows[0];};
 await expect.poll(async()=>{await context.request.post('/__synthetic_worker',{headers});return Boolean((await detail()).initial);},{intervals:[200],timeout:11000}).toBe(true);
 page=await context.newPage();const external=[],posts=[];page.on('request',r=>{if(!r.url().startsWith(base))external.push(r.url());if(r.url().includes('/api/')&&r.method()==='POST')posts.push(r.url());});
 await page.goto('/scout-mobile-c3/');expect(await page.evaluate(()=>localStorage.length)).toBe(0);await page.getByRole('tab',{name:'TRACKING',exact:true}).click();await page.locator('[data-record="'+row.id+'"]').getByRole('button',{name:'Details',exact:true}).click();
 await expect(page.locator('.bond-stage')).toContainText('Pre-bond');await expect(page.locator('.bond-stage')).toContainText('Data age unknown');
 await expect.poll(async()=>{await context.request.post('/__synthetic_worker',{headers});return (await detail()).venueRecords?.groups.length;},{intervals:[200],timeout:Math.max(1000,row.acceptedAt+21000-Date.now())}).toBe(2);
 const before=await detail();expect(before.episodes).toHaveLength(1);expect(before.initial.stage).toBe('PRE_BOND');expect(before.venueRecords.groups.map(x=>x.stage)).toEqual(['PRE_BOND','POST_BOND']);expect(before.checkpoints.every(c=>c.economics.every(e=>e.netReturn===null))).toBe(true);
 await page.locator('#refresh').click();await expect(page.locator('.bond-stage')).toContainText('Post-bond');await expect(page.locator('.verdict h3')).toHaveText('INSUFFICIENT DATA');
 await page.getByText('Details & nine checkpoints',{exact:true}).click();await expect(page.locator('#check-result [data-checkpoints="0"]>div')).toHaveCount(9);await expect(page.locator('#check-result [data-checkpoints="1"]')).toHaveCount(0);
 await page.getByText('Phase observations & account evidence',{exact:true}).click();await expect(page.locator('#check-result')).toContainText('not a verified graduation time');
 expect(posts).toEqual([]);expect(external).toEqual([]);expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);expect((await new AxeBuilder({page}).analyze()).violations).toEqual([]);
 await page.screenshot({path:info.outputPath('GENESIS-NATIVE-LOCAL-PG-'+info.project.name+'.png'),fullPage:true});await context.close();
});
