
import {test,expect} from '../../../consumer-mvp/web/node_modules/@playwright/test/index.mjs';
import AxeBuilder from '../../../consumer-mvp/web/node_modules/@axe-core/playwright/dist/index.mjs';
const url=new URL('../preview.html',import.meta.url).href;
test('distribution view: honest defaults, synthetic scope, keyboard, provenance and reflow',async({page},info)=>{
 const requests=[],errors=[];
 page.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url());});
 page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',route=>{if(/^https?:/.test(route.request().url()))return route.abort();return route.continue();});
 await page.goto(url);
 await expect(page.getByRole('heading',{name:'Distribution history unavailable'})).toBeVisible();
 await expect(page.locator('#distribution')).not.toContainText('0 SOL');
 await page.screenshot({path:info.outputPath('unavailable.png'),fullPage:true});
 const controls=page.locator('.preview-controls>summary');
 await controls.focus();await page.keyboard.press('Enter');
 await expect(page.locator('.preview-controls')).toHaveAttribute('open','');
 await page.getByLabel('Evidence state').selectOption('synthetic');
 await expect(page.locator('.synthetic')).toContainText('DEMO / SYNTHETIC');
 await expect(page.locator('#distribution')).toContainText('0.0000001 SOL');
 await expect(page.locator('.unknown')).toContainText('Beneficiary receipt: UNKNOWN');
 if(info.project.use.viewport.width===390)expect(await page.locator('.unknown').evaluate(e=>e.getBoundingClientRect().bottom)).toBeLessThanOrEqual(info.project.use.viewport.height);
 await page.evaluate(()=>window.scrollTo(0,0));
 await page.screenshot({path:info.outputPath('SYNTHETIC-distribution.png'),fullPage:true});
 expect((await new AxeBuilder({page}).analyze()).violations).toEqual([]);
 await page.getByText('Exact mint & observation',{exact:true}).focus();await page.keyboard.press('Enter');
 await expect(page.locator('[data-copy-mint]')).toBeVisible();
 await page.context().addInitScript(()=>{Object.defineProperty(navigator,'clipboard',{value:{writeText:async()=>{throw Error('denied');}}});});
 // Exercise clipboard denial without permission prompts.
 await page.evaluate(()=>{Object.defineProperty(navigator,'clipboard',{value:{writeText:async()=>{throw Error('denied');}},configurable:true});});
 await page.locator('[data-copy-mint]').click();
 await expect(page.locator('[data-copy-status]')).toContainText('Copy unavailable');
 await page.getByText(/Recent distributions ·/).click();
 await expect(page.locator('#distribution a[href*="solscan"]')).toHaveCount(0);
 await page.getByText('Verification receipt',{exact:true}).first().click();
 await expect(page.locator('pre').first()).toContainText('SYNTHETIC');
 await page.getByLabel('Evidence state').selectOption('stale');
 await expect(page.locator('.warning')).toContainText('STALE');
 await page.screenshot({path:info.outputPath('SYNTHETIC-stale.png'),fullPage:true});
 await page.getByLabel('Evidence state').selectOption('empty');
 await expect(page.locator('.hero')).toContainText('No verified payouts in this subset');
 await page.getByLabel('Evidence state').selectOption('loading');
 await expect(page.getByRole('heading',{name:'Reading finalized history…'})).toBeVisible();
 await page.getByLabel('Evidence state').selectOption('synthetic');
 await page.addStyleTag({content:':root{font-size:32px!important}'});
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 expect(requests).toEqual([]);expect(errors).toEqual([]);
 expect(await page.evaluate(()=>({local:localStorage.length,session:sessionStorage.length}))).toEqual({local:0,session:0});
});
test('touch targets and exact mint remain usable',async({page},info)=>{
 test.skip(!info.project.use.hasTouch,'Desktop keyboard project');
 await page.goto(url);await page.locator('.preview-controls>summary').tap();
 await page.getByLabel('Evidence state').selectOption('synthetic');
 await page.getByText('Exact mint & observation',{exact:true}).tap();
 for(const locator of [page.locator('[data-copy-mint]'),page.locator('.preview-controls>summary')]){
  expect((await locator.boundingBox()).height).toBeGreaterThanOrEqual(44);
 }
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});
