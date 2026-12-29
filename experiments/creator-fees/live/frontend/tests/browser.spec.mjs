import {test,expect} from '../../../../consumer-mvp/web/node_modules/@playwright/test/index.mjs';
import AxeBuilder from '../../../../consumer-mvp/web/node_modules/@axe-core/playwright/dist/index.mjs';
import {readFileSync} from 'node:fs';
import {SYNTHETIC_RESPONSE,DEMO_MINT,DEMO_CLOCK} from '../fixtures.mjs';
const read=n=>readFileSync(new URL('../'+n,import.meta.url),'utf8');
const origin='http://127.0.0.1:8787';
async function boot(page,{preview=false,responder=null}={}){
 const calls=[],external=[],errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 // Every HTTP request is intercepted. No server, RPC or provider is contacted.
 await page.route('**/*',async route=>{
  const url=route.request().url();
  if(url===origin+'/')return route.fulfill({contentType:'text/html',body:read(preview?'preview.html':'service-test.html')});
  if(url.startsWith(origin+'/lookup/')){
   calls.push(route.request());
   if(responder)return responder(route);
   return route.fulfill({json:SYNTHETIC_RESPONSE});
  }
  external.push(url);return route.abort();
 });
 await page.clock.install({time:new Date(DEMO_CLOCK)});
 await page.goto(origin+'/');
 return {calls,external,errors};
}
async function check(page){
 await page.getByLabel('TOKEN CONTRACT ADDRESS').fill(DEMO_MINT);
 await page.getByRole('button',{name:'Check',exact:true}).click();
 await expect(page.locator('#result')).toBeVisible();
}
async function fits(page){
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
}
async function accessible(page){expect((await new AxeBuilder({page}).analyze()).violations).toEqual([]);}
test('home, matching service contract, receipts and local screenshot export',async({page},info)=>{
 const guard=await boot(page);
 await accessible(page);await fits(page);
 await page.screenshot({path:info.outputPath('HOME-DESIGN-SYNTHETIC-HARNESS.png'),fullPage:true});
 await check(page);
 await expect(page.locator('.answer-number')).toHaveText('100%');
 await expect(page.locator('#preview-banner')).toContainText('DEMO / SYNTHETIC');
 await expect(page.locator('.answer h2')).toHaveText('DEMO Harbor Fund');
 await expect(page.locator('#result-title')).toBeFocused();
 expect(guard.calls).toHaveLength(1);expect(guard.calls[0].headers()['x-scout']).toBe('inspect');
 await accessible(page);await fits(page);
 await page.screenshot({path:info.outputPath('RESULT-DEMO-SYNTHETIC.png'),fullPage:true});
 if(info.project.name==='390-short'){
  const box=await page.locator('.finding').boundingBox();expect(box.y+box.height).toBeLessThanOrEqual(664);
 }
 await page.locator('#verification summary').focus();await page.keyboard.press('Enter');
 await expect(page.locator('#verification')).toHaveAttribute('open','');
 await expect(page.locator('#verification')).toContainText(DEMO_MINT);
 await accessible(page);
 await page.getByRole('button',{name:'Evidence receipt',exact:true}).click();
 await expect(page.getByRole('dialog')).toBeVisible();
 await expect(page.locator('#receipt-text')).toContainText(DEMO_MINT);
 await accessible(page);
 const svgEvent=page.waitForEvent('download');
 await page.getByRole('button',{name:'Save SVG',exact:true}).click();
 const svg=await svgEvent;const svgPath=info.outputPath('RECEIPT-DEMO-SYNTHETIC.svg');await svg.saveAs(svgPath);
 const source=readFileSync(svgPath,'utf8');expect(source).toContain(DEMO_MINT);expect(source).toContain('DEMO / SYNTHETIC');expect(source).toContain('bank receipt unknown');
 const pngEvent=page.waitForEvent('download');
 await page.getByRole('button',{name:'Save image',exact:true}).click();
 const png=await pngEvent;expect(png.suggestedFilename()).toBe('UNFARMD-evidence.png');
 const pngPath=info.outputPath('RECEIPT-DEMO-SYNTHETIC.png');await png.saveAs(pngPath);
 expect([...readFileSync(pngPath).subarray(0,8)]).toEqual([137,80,78,71,13,10,26,10]);
 await page.keyboard.press('Escape');
 await expect(page.getByRole('button',{name:'Evidence receipt',exact:true})).toBeFocused();
 expect(guard.external).toEqual([]);expect(guard.errors).toEqual([]);
});
test('offline reference and adverse states remain separated, reflow and touch',async({page},info)=>{
 const guard=await boot(page,{preview:true});
 await page.getByRole('button',{name:'Try Freenet',exact:false}).click();
 await page.clock.runFor(600);
 await expect(page.locator('.source-label')).toContainText('SUPPLIED HISTORICAL');
 await expect(page.locator('#result')).toContainText('397.6372');
 await accessible(page);await fits(page);
 await page.screenshot({path:info.outputPath('REFERENCE-FREENET-NOT-LIVE.png'),fullPage:true});
 await page.locator('#review-tools summary').click();
 for(const id of ['mixed','editable','contradicted','unknown','zero','stale','no-sharing','long']){
  await page.getByLabel('DEMO / SYNTHETIC · fictional examples').selectOption(id);
  await expect(page.locator('.source-label')).toContainText('DEMO / SYNTHETIC');
  await accessible(page);await fits(page);
  await page.screenshot({path:info.outputPath('DEMO-'+id+'.png'),fullPage:true});
 }
 await page.addStyleTag({content:':root{font-size:32px!important}'});
 await fits(page);await accessible(page);
 if(info.project.use.hasTouch){
  await page.getByRole('button',{name:'New search',exact:false}).tap();
  await expect(page.getByLabel('TOKEN CONTRACT ADDRESS')).toBeFocused();
  for(const selector of ['#check','#paste','#try-example']){
   const box=await page.locator(selector).boundingBox();expect(box.height).toBeGreaterThanOrEqual(44);
  }
 }else await page.getByRole('button',{name:'New search',exact:false}).click();
 expect(guard.calls).toEqual([]);expect(guard.external).toEqual([]);expect(guard.errors).toEqual([]);
});
test('loading cancellation rejects a late response; retry makes one explicit call',async({page})=>{
 let finish,first=true;
 const guard=await boot(page,{responder:async route=>{
  if(first){first=false;await new Promise(resolve=>{finish=resolve;});}
  try{await route.fulfill({json:SYNTHETIC_RESPONSE});}catch{/* canceled browser request */}
 }});
 await page.getByLabel('TOKEN CONTRACT ADDRESS').fill(DEMO_MINT);
 await page.getByRole('button',{name:'Check',exact:true}).click();
 await expect(page.locator('.loading')).toBeVisible();
 await accessible(page);
 await expect.poll(()=>typeof finish).toBe('function');
 await page.getByRole('button',{name:'Cancel & new search'}).click();
 finish();await page.clock.runFor(50);
 await expect(page.locator('#home')).toBeVisible();await expect(page.locator('#result')).toBeHidden();
 await check(page);expect(guard.calls).toHaveLength(2);
 expect(guard.external).toEqual([]);expect(guard.errors).toEqual([]);
});
test('rate limit, unsupported and mismatched responses are recoverable, no automatic retries',async({page})=>{
 let n=0;
 const guard=await boot(page,{responder:route=>{
  n++;return n===1?route.fulfill({status:429,json:{error:'not displayed verbatim'}}):
    n===2?route.fulfill({status:422,json:{error:'not displayed verbatim'}}):
    n===3?route.fulfill({json:{...SYNTHETIC_RESPONSE,mint:'11111111111111111111111111111113'}}):
    route.fulfill({json:SYNTHETIC_RESPONSE});
 }});
 await page.getByLabel('TOKEN CONTRACT ADDRESS').fill(DEMO_MINT);
 await page.getByRole('button',{name:'Check',exact:true}).click();
 await expect(page.locator('#error-title')).toHaveText('Give it a moment.');
 await page.clock.runFor(10000);expect(guard.calls).toHaveLength(1);
 await page.getByRole('button',{name:'Retry check'}).click();
 await expect(page.locator('#activity')).toContainText('cannot distinguish');
 await page.getByRole('button',{name:'Retry check'}).click();
 await expect(page.locator('#error-title')).toHaveText('The check didn’t finish.');
 await page.getByRole('button',{name:'Retry check'}).click();
 await expect(page.locator('.answer-number')).toHaveText('100%');
 expect(guard.calls).toHaveLength(4);expect(guard.external).toEqual([]);
});
test('expiry updates the current conclusion and export without stealing focus',async({page})=>{
 const guard=await boot(page);await check(page);
 await page.getByRole('button',{name:'Evidence receipt',exact:true}).click();
 const focused=page.getByRole('button',{name:'Save SVG',exact:true});await focused.focus();
 await page.clock.runFor(61000);
 await expect(page.locator('.snapshot')).toContainText('STALE');
 await expect(page.locator('.answer-label')).toContainText('Last observed');
 await expect(page.locator('#receipt-text')).toContainText('STALE');
 await expect(focused).toBeFocused();expect(guard.calls).toHaveLength(1);
 await page.keyboard.press('Escape');await page.getByRole('button',{name:'New search',exact:false}).click();
 await expect(page.locator('#result')).toBeEmpty();
});
test('clipboard denial and PNG fallback remain usable without hidden network',async({page},info)=>{
 await page.addInitScript(()=>{
  Object.defineProperty(navigator,'clipboard',{configurable:true,value:{readText:()=>Promise.reject(Error('denied')),writeText:()=>Promise.reject(Error('denied'))}});
  HTMLCanvasElement.prototype.toBlob=function(cb){cb(null);};
 });
 const guard=await boot(page);
 await page.getByRole('button',{name:'Paste',exact:true}).click();
 await expect(page.locator('#notice')).toContainText('Touch and hold');
 await page.getByLabel('TOKEN CONTRACT ADDRESS').fill('x'.repeat(80));
 await page.getByRole('button',{name:'Check',exact:true}).click();
 await expect(page.getByLabel('TOKEN CONTRACT ADDRESS')).toHaveAttribute('aria-invalid','true');
 expect(guard.calls).toHaveLength(0);
 await check(page);
 await page.getByRole('button',{name:'Copy exact contract address'}).click();
 await expect(page.locator('#copy-fallback')).toHaveValue(DEMO_MINT);
 await page.getByRole('button',{name:'Evidence receipt',exact:true}).click();
 const event=page.waitForEvent('download');await page.getByRole('button',{name:'Save image',exact:true}).click();
 expect((await event).suggestedFilename()).toBe('UNFARMD-evidence.svg');
 await expect(page.locator('#export-notice')).toContainText('PNG unavailable');
 await page.getByRole('button',{name:'Copy text',exact:true}).click();
 await expect(page.locator('#copy-fallback')).toHaveValue(/DEMO \/ SYNTHETIC/);
 await fits(page);expect(guard.external).toEqual([]);
});
