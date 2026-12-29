import {test,expect} from '../../../experiments/consumer-mvp/web/node_modules/@playwright/test/index.mjs';
import AxeBuilder from '../../../experiments/consumer-mvp/web/node_modules/@axe-core/playwright/dist/index.mjs';
import {FREENET} from '../contract.mjs';
const url=new URL('../standalone.html',import.meta.url).href;
test('offline first use, benchmark, all adverse scenarios, keyboard, touch, reflow and evidence',async({page},testInfo)=>{
 const requests=[];page.on('request',r=>{if(/^https?:/i.test(r.url()))requests.push(r.url());});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(url);
 await expect(page.locator('#mode')).toHaveText('OFFLINE EXPERIMENT · NO LIVE VERIFICATION');
 await expect(page.locator('#content')).not.toContainText('397.637');
 await page.getByLabel('Token contract address').fill(FREENET);
 await page.getByRole('button',{name:'Inspect address',exact:true}).click();
 await expect(page.locator('#content')).toContainText('No fee evidence loaded.');
 await expect(page.locator('#content')).not.toContainText('397.637');
 await expect(page.locator('#result-title')).toBeFocused();
 await page.locator('#examples summary').click();
 await page.getByRole('button',{name:'Load FREENET historical reference'}).click();
 await expect(page.locator('#mode')).toContainText('SUPPLIED HISTORICAL REFERENCE');
 await expect(page.locator('#content')).toContainText('100% allocated to Freenet Project Inc.');
 await expect(page.locator('#content')).toContainText('397.63725744');
 await expect(page.locator('#content')).toContainText('bank receipt is unknown');
 await expect(page.locator('#content .badge.verified')).toHaveCount(0);
 await noOverflow(page);
 const result=await new AxeBuilder({page}).analyze();expect(result.violations).toEqual([]);
 await page.screenshot({path:testInfo.outputPath('FREENET-SUPPLIED-HISTORICAL.png'),fullPage:true});
 // This geometric assertion is deliberately unclaimed until Chromium executes.
 if(testInfo.project.name.startsWith('390')){
  const y=await page.locator('.catch').evaluate(e=>e.getBoundingClientRect().bottom);
  expect(y).toBeLessThanOrEqual(testInfo.project.use.viewport.height);
 }
 await page.locator('#identity summary').focus();await page.keyboard.press('Enter');
 await expect(page.locator('#exact-mint')).toHaveValue(FREENET);
 await page.locator('#claims summary').click();
 await page.getByRole('button',{name:'Evidence for allocation',exact:true}).click();
 await expect(page.locator('#receipts')).toHaveAttribute('open','');
 await expect(page.locator('#receipt-routing')).toBeFocused();
 await expect(page.locator('#receipt-routing')).toContainText('date precision');
 for(const id of ['A','B','C','D','E','F','G','H','I','J']){
  await page.locator('#examples summary').click();
  await page.getByLabel('DEMO / SYNTHETIC scenarios').selectOption(id);
  await expect(page.locator('#mode')).toContainText('DEMO / SYNTHETIC');
  await expect(page.locator('#content')).toContainText('DEMO '+id);
  await noOverflow(page);
  expect((await new AxeBuilder({page}).analyze()).violations).toEqual([]);
  await page.screenshot({path:testInfo.outputPath('DEMO-'+id+'-SYNTHETIC.png'),fullPage:true});
 }
 await page.addStyleTag({content:':root{font-size:32px!important}'});
 await noOverflow(page);
 await page.locator('#address-entry summary').click();
 await page.getByRole('button',{name:'Clear',exact:true}).click();
 await expect(page.getByLabel('Token contract address')).toBeFocused();
 await expect(page.locator('#content')).not.toContainText('Paper Grove');
 await page.getByLabel('Token contract address').fill('invalid');
 await page.keyboard.press('Enter');
 await expect(page.getByLabel('Token contract address')).toHaveAttribute('aria-invalid','true');
 await expect(page.locator('#feedback')).toContainText('Nothing was queried');
 expect(requests).toEqual([]);expect(errors).toEqual([]);
 expect(await page.evaluate(()=>({local:localStorage.length,session:sessionStorage.length}))).toEqual({local:0,session:0});
});
test('mobile touch actions',async({page},testInfo)=>{
 test.skip(!testInfo.project.use.hasTouch,'Touch project only');
 await page.goto(url);
 await page.locator('#examples summary').tap();
 await page.getByRole('button',{name:'Load FREENET historical reference'}).tap();
 await page.locator('#identity summary').tap();
 await expect(page.locator('#exact-mint')).toHaveValue(FREENET);
 for(const selector of ['#identity summary','#address-entry summary','#examples summary']){
  const box=await page.locator(selector).boundingBox();expect(box.height).toBeGreaterThanOrEqual(44);
 }
});
async function noOverflow(page){
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
}

test('manual entries never inherit the last example and only exact matches offer a snapshot',async({page})=>{
 await page.goto(url);
 const submit=async mint=>{
  await page.locator('#mint').fill(mint);
  await page.getByRole('button',{name:'Inspect address'}).click();
  await expect(page.locator('#mode')).toContainText('MANUAL INPUT');
  await expect(page.locator('#content')).not.toContainText('2026-12-28T');
  await expect(page.locator('#content .metric')).toHaveCount(0);
  await noOverflow(page);
 };
 await submit(FREENET);
 const snapshot=page.getByRole('button',{name:/View Freenet snapshot/});
 await expect(page.locator('#content')).not.toContainText('397.637');
 await snapshot.click();
 await expect(page.locator('.eyebrow')).toContainText('2026-12-28');
 await expect(page.locator('#mint')).toHaveValue('');
 await page.locator('#examples summary').click();
 await page.locator('#scenarios').selectOption('A');
 await page.locator('#address-entry summary').click();
 await submit('So11111111111111111111111111111111111111112');
 await expect(snapshot).toHaveCount(0);
 await expect(page.locator('#scenarios')).toHaveValue('');
 await expect(page.locator('#content')).not.toContainText('Paper Grove');
 await expect(page.locator('#content')).not.toContainText('FREENET');
});
