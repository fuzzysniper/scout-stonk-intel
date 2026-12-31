import {test,expect} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
test('six first decisions, truthful fixture label, keyboard evidence and no acquisition',async({page},info)=>{
  const foreign=[];page.on('request',r=>{if(!r.url().startsWith('http://127.0.0.1:4189/'))foreign.push(r.url());});
  await page.goto('/new-pairs');await expect(page.locator('#mode')).toContainText('Genuine sample N=0');
  await expect(page.locator('.token')).toHaveCount(8);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  const sixth=await page.locator('.token').nth(5).boundingBox();expect(sixth.y+sixth.height).toBeLessThanOrEqual(844);
  await page.screenshot({path:info.outputPath('first-six.png'),fullPage:true});
  const summary=page.locator('.token>summary').first();await summary.focus();await expect(summary).toBeFocused();await page.keyboard.press('Enter');
  await expect(page.locator('.token').first()).toHaveAttribute('open','');await expect(page.locator('.token').first()).toContainText('Response SHA-256');
  await page.keyboard.press('Enter');await expect(page.locator('.token').first()).not.toHaveAttribute('open','');await expect(summary).toBeFocused();
  await page.locator('#horizon').selectOption('24h');await page.locator('#state').selectOption('QUICK FLIP CANDIDATE');
  await expect(page.locator('#summary')).toContainText('Median -20%');await expect(page.locator('.token')).toHaveCount(1);
  await page.locator('#state').selectOption('CONVICTION CANDIDATE');await expect(page.locator('#rows')).toContainText('No observations');
  await page.locator('#state').selectOption('');
  expect((await new AxeBuilder({page}).analyze()).violations).toEqual([]);expect(foreign).toEqual([]);
});
test('unknown/missing never become zero, no report fallback, local server rejects writes',async({page,request})=>{
  expect((await request.post('/report.json')).status()).toBe(403);
  expect((await request.get('/api/collect')).status()).toBe(404);
  await page.goto('/new-pairs');await expect(page.locator('#mode')).toContainText('SYNTHETIC');
  await page.locator('#state').selectOption('INSUFFICIENT EVIDENCE');await page.locator('#horizon').selectOption('24h');
  await expect(page.locator('#summary')).toContainText('missing');
  await page.route('**/report.json',r=>r.fulfill({status:503,body:'unavailable'}));await page.reload();
  await expect(page.locator('#mode')).toContainText('No historical or synthetic fallback');await expect(page.locator('.token')).toHaveCount(0);
});
