import {test,expect} from '../../../../experiments/consumer-mvp/web/node_modules/@playwright/test/index.mjs';
import AxeBuilder from '../../../../experiments/consumer-mvp/web/node_modules/@axe-core/playwright/dist/index.mjs';
const file=new URL('../index.html',import.meta.url).href;
test('morning scenarios retain risks, unknowns, disappearance, provenance and genuine separation',async({page},info)=>{
 const external=[],errors=[];page.on('request',r=>{if(/^https?:/.test(r.url()))external.push(r.url());});page.on('pageerror',e=>errors.push(e.message));
 await page.route('https://**',r=>r.abort());await page.route('http://**',r=>r.abort());
 await page.goto(file);await page.getByRole('button',{name:'Explore demo',exact:true}).click();
 await page.getByText('Demo states',{exact:true}).click();
 for(const [name,identity]of [['A · Holders up, cap down','DEMO MOTH'],['B · Activity, thinner liquidity','DEMO FINCH'],['C · Watched, now missing','DEMO EMBER'],['D · Wake-up, exit unknown','DEMO ROOK']]){
  await page.getByRole('button',{name,exact:true}).click();await page.evaluate(()=>scrollTo(0,0));
  await expect(page.locator('[data-answer="identity"]')).toContainText(identity);
  await expect(page.locator('#banner')).toBeVisible();await expect(page.locator('.risk')).toBeVisible();await expect(page.locator('.unknown')).toBeVisible();
  if(name.startsWith('C')){await expect(page.locator('.cap')).toContainText('Last observed $23,000');await expect(page.getByText('CURRENT CLAIM WITHHELD',{exact:true})).toBeVisible();}
  if(info.project.name.startsWith('390')){
   const blocks=await page.locator('[data-answer]').evaluateAll(nodes=>nodes.map(n=>{const r=n.getBoundingClientRect();return {top:r.top,bottom:r.bottom};}));
   const navTop=await page.locator('nav').evaluate(n=>n.getBoundingClientRect().top);
   for(const b of blocks){expect(b.top).toBeGreaterThanOrEqual(0);expect(b.bottom).toBeLessThanOrEqual(navTop);}
  }
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  expect((await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze()).violations).toEqual([]);
  await page.screenshot({path:info.outputPath('SYNTHETIC-'+name[0]+'-'+info.project.name+'.png')});
 }
 await page.getByRole('button',{name:'No candidates',exact:true}).click();
 await expect(page.getByText('No qualifying research events.',{exact:true})).toBeVisible();
 await page.locator('nav').getByRole('button',{name:'Results',exact:true}).click();
 await expect(page.getByRole('heading',{name:'INSUFFICIENT EVIDENCE',exact:true})).toBeVisible();
 await expect(page.getByText('Genuine samples: 0',{exact:true})).toBeVisible();
 await expect(page.locator('#content')).not.toContainText('0.333333');
 await page.getByRole('button',{name:'Clear session',exact:true}).click();
 await page.locator('nav').getByRole('button',{name:'Results',exact:true}).click();
 await expect(page.getByText('Research is not established.',{exact:true})).toBeVisible();
 await page.locator('nav').getByRole('button',{name:'Discover',exact:true}).click();
 await page.getByRole('button',{name:'Explore demo',exact:true}).click();
 await page.evaluate(()=>document.documentElement.style.fontSize='32px');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await page.locator('summary').filter({hasText:'Evidence & original times'}).focus();await page.keyboard.press('Enter');
 await expect(page.getByText(/Original provider bytes/)).toBeVisible();
 expect(external).toEqual([]);expect(errors).toEqual([]);
});
