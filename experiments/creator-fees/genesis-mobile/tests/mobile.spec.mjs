import {bridgeFixture} from './bridge-fixtures.mjs';
import {test,expect} from '../../../consumer-mvp/web/node_modules/@playwright/test/index.mjs';
import AxeBuilder from '../../../consumer-mvp/web/node_modules/@axe-core/playwright/dist/index.mjs';
import {fixture,ack,M,ID,ID2} from './fixtures.mjs';
const M2='11111111111111111111111111111113',base='http://127.0.0.1:4181';
async function audit(page){const external=[],errors=[],calls=[];page.on('request',r=>{if(r.url().includes('/api/'))calls.push(r);if(!r.url().startsWith(base+'/'))external.push(r.url());});page.on('pageerror',e=>errors.push(e.message));await page.route('**/*',r=>r.request().url().startsWith(base+'/')?r.continue():r.abort());return {external,errors,calls};}
async function wire(page,{graduated=false,stale=false,missing=false,delay=null,bridge=false}={}){
 const records=new Map();let saves=0;
 await page.route('**/api/scout-genesis**',async route=>{
 const req=route.request(),path=new URL(req.url()).pathname;
 if(req.method()==='POST'){saves++;const x=req.postDataJSON();if(delay)await delay(x);const id=x.mint===M?ID:ID2;records.set(id,bridge?await bridgeFixture({post:graduated}):fixture({mint:x.mint,id,graduated,stale,missing}));return route.fulfill({status:202,contentType:'application/json',body:JSON.stringify({...ack(x.mint,x.requestId),observationId:id,acceptedAt:records.get(id).report.rows[0].acceptedAt})}).catch(()=>{});}
 const values=[...records.values()];let data;
 if(path.endsWith('/index'))data={version:'genesis-index/1',asOf:Date.now(),sourceGo:false,total:values.length,truncated:false,rows:values.flatMap(v=>v.index.rows)};
 else if(path.endsWith('/health'))data=values[0]?.health||{version:'genesis-health/1',asOf:Date.now(),sourceGo:false,status:'inactive'};
 else if(path.includes('/check/'))data=records.get(path.split('/').at(-1))?.report;
 else if(path.endsWith('/performance'))data=values[0]?.performance;
 if(!data)return route.fulfill({status:503,contentType:'application/json',body:'{"status":"unavailable"}'});
 return route.fulfill({contentType:'application/json',body:JSON.stringify(data)});
 });
 return {records,get saves(){return saves;}};
}
async function paste(page,mint){await page.locator('#ca').fill(mint);await page.locator('#ca').press('Enter');}
async function checks(page,g){expect(g.external).toEqual([]);expect(g.errors).toEqual([]);expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);expect((await new AxeBuilder({page}).analyze()).violations).toEqual([]);}
test('one paste, one result, one reason, accepted receipt; nine checkpoints on tap',async({page},info)=>{
 const g=await audit(page),w=await wire(page);await page.goto('/scout-mobile-c3/');await paste(page,M);
 await expect(page.locator('#save-status')).toContainText('server accepted tracking');await expect(page.locator('.genesis-result')).toHaveCount(1);await expect(page.locator('.main-reason')).toHaveCount(1);await expect(page.locator('.bond-stage')).toContainText('Pre-bond');await expect(page.locator('.bond-stage')).toContainText('Data age');await expect(page.locator('#demo-banner')).toBeVisible();await expect(page.locator('#ca')).toBeFocused();expect(w.saves).toBe(1);
 await page.screenshot({path:info.outputPath('GENESIS-SYNTHETIC-result.png'),fullPage:true});
 if(info.project.name==='390'){const image=await page.screenshot({fullPage:false});console.log('GENESIS_MOBILE_IMAGE='+image.toString('base64'));}
 const details=page.getByText('Details & nine checkpoints',{exact:true});if(info.project.use.hasTouch)await details.tap();else await details.click();
 await expect(page.locator('#check-result [data-checkpoints="0"]>div')).toHaveCount(9);await expect(page.locator('#check-result')).toContainText('Last observed');await expect(page.locator('#check-result')).toContainText('Next due');await expect(page.locator('#check-result')).toContainText('Missed checks');
 await checks(page,g);await page.addStyleTag({content:':root{font-size:32px}'});expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});
test('reopen restores server index/detail; opening a saved record never POSTs again',async({page},info)=>{
 const g=await audit(page),w=await wire(page);await page.goto('/scout-mobile-c3/');await paste(page,M);await expect(page.locator('.genesis-result')).toBeVisible();
 await page.reload();expect(await page.evaluate(()=>Object.keys(localStorage))).toEqual([]);await page.getByRole('tab',{name:'TRACKING',exact:true}).click();await expect(page.locator('[data-record="'+ID+'"]')).toBeVisible();await expect(page.locator('#tracking-content .horizons>div')).toHaveCount(9);
 await page.getByRole('button',{name:'Details',exact:true}).click();await expect(page.locator('.genesis-result')).toHaveAttribute('data-mint',M);await page.locator('#refresh').click();await expect(page.locator('#save-status')).toContainText('restored from private history');expect(w.saves).toBe(1);await checks(page,g);await page.screenshot({path:info.outputPath('GENESIS-SYNTHETIC-reopened.png'),fullPage:true});
});
test('duplicate paste and Enter submit one UUID; failed acceptance remains retryable same ID',async({page})=>{
 const g=await audit(page);let release,ids=[];const gate=new Promise(r=>release=r);let first=true;
 await page.route('**/api/scout-genesis**',async r=>{if(r.request().method()==='POST'){const x=r.request().postDataJSON();ids.push(x.requestId);if(first){first=false;await gate;return r.fulfill({status:503,contentType:'application/json',body:'{}'});}return r.fulfill({status:202,contentType:'application/json',body:JSON.stringify(ack(x.mint,x.requestId))});}return r.fulfill({status:503,contentType:'application/json',body:'{}'});});
 await page.goto('/scout-mobile-c3/');await paste(page,M);await expect(page.locator('#save-status')).toContainText('Saving');await paste(page,M);expect(ids.length).toBe(1);release();await expect(page.locator('#save-status')).toContainText('unavailable');await page.locator('#save-status button').click();await expect(page.locator('#save-status')).toContainText('server accepted');expect(ids.length).toBe(2);expect(ids[0]).toBe(ids[1]);await checks(page,g);
});
test('slow earlier acceptance and detail cannot overwrite newer CA',async({page})=>{
 const g=await audit(page);let release,seen=false;const gate=new Promise(r=>release=r);await wire(page,{delay:async x=>{if(x.mint===M){seen=true;await gate;}}});
 await page.goto('/scout-mobile-c3/');await paste(page,M);await expect.poll(()=>seen).toBe(true);await paste(page,M2);await expect(page.locator('.genesis-result')).toHaveAttribute('data-mint',M2);release();await expect(page.locator('#ca')).toHaveValue(M2);await page.waitForTimeout(300);await expect(page.locator('.genesis-result')).toHaveAttribute('data-mint',M2);await checks(page,g);
});
test('offline, expired evidence and missed windows never become a live result',async({page},info)=>{
 const g=await audit(page);await wire(page,{stale:true,missing:true});await page.goto('/scout-mobile-c3/');await paste(page,M);await expect(page.locator('.verdict h3')).toHaveText('STALE EVIDENCE');
 await page.getByText('Details & nine checkpoints',{exact:true}).click();await expect(page.locator('#check-result [data-checkpoints="0"]')).toContainText('Missed');
 const before=g.calls.length;await page.context().setOffline(true);await page.locator('#refresh').click();await expect(page.locator('.verdict h3')).toHaveText('STALE EVIDENCE');await expect(page.locator('#check-result')).not.toContainText('live result');await expect(page.locator('#save-status')).toContainText('server accepted');
 await page.screenshot({path:info.outputPath('GENESIS-SYNTHETIC-stale-missed-offline.png'),fullPage:true});await page.context().setOffline(false);await page.waitForTimeout(200);expect(g.calls.length).toBe(before);await checks(page,g);
});
test('graduation preserves original and separate nine-horizon episode, sources one tap away',async({page},info)=>{
 const g=await audit(page),w=await wire(page,{graduated:true});await page.goto('/scout-mobile-c3/');await paste(page,M);await expect(page.locator('.bond-stage')).toContainText('Post-bond');
 await page.getByText('Details & nine checkpoints',{exact:true}).click();await expect(page.locator('.graduation')).toContainText('separate episode');await expect(page.locator('#check-result [data-checkpoints="0"]>div')).toHaveCount(9);await expect(page.locator('#check-result [data-checkpoints="1"]>div')).toHaveCount(9);
 await page.getByText('Exact CA & evidence',{exact:true}).click();await expect(page.locator('#check-result')).toContainText('a'.repeat(64));await page.getByRole('button',{name:'Copy CA',exact:true}).focus();await page.waitForTimeout(1100);await expect(page.getByRole('button',{name:'Copy CA',exact:true})).toBeFocused();expect(w.saves).toBe(1);await checks(page,g);await page.screenshot({path:info.outputPath('GENESIS-SYNTHETIC-graduation.png'),fullPage:true});
});
test('malformed detail fails closed, no fake substitute or extra provider calls',async({page})=>{
 const g=await audit(page),w=await wire(page);await page.route('**/api/scout-genesis/check/*',r=>r.fulfill({contentType:'application/json',body:JSON.stringify({version:'scout-private-tracking/1',rows:[]})}));
 await page.goto('/scout-mobile-c3/');await paste(page,M);await expect(page.locator('#save-status')).toContainText('server accepted');await page.getByRole('tab',{name:'TRACKING',exact:true}).click();await expect(page.locator('#tracking-content')).toContainText('Some evidence could not be refreshed');await expect(page.locator('.genesis-result')).toHaveCount(0);expect(w.saves).toBe(1);expect(g.calls.every(r=>new URL(r.url()).pathname.startsWith('/api/scout-genesis'))).toBe(true);await checks(page,g);
});

test('native bridge: one unknown assessment, original receipts; Genesis default and Second Wave preserved',async({page},info)=>{
 const g=await audit(page);await wire(page,{bridge:true});await page.goto('/scout-mobile-c3/');
 await page.getByRole('tab',{name:'RADAR',exact:true}).click();await expect(page.getByRole('button',{name:'Genesis',exact:true})).toHaveAttribute('aria-pressed','true');await expect(page.getByRole('button',{name:'Second Wave',exact:true})).toBeVisible();
 await page.getByRole('tab',{name:'CHECK',exact:true}).click();await paste(page,M);
 await expect(page.locator('.genesis-result')).toBeVisible();await expect(page.locator('.main-reason')).toHaveCount(1);await expect(page.locator('.main-reason')).toContainText('pre-bond curve was verified');
 await expect(page.locator('.bond-stage')).toContainText('Data age unknown');await expect(page.locator('.genesis-facts')).toContainText('Buying / selling');await expect(page.locator('.genesis-facts')).toContainText('Unknown');await expect(page.locator('.token-age')).toContainText('Unknown');
 await expect(page.locator('#save-status')).toContainText('Actively tracking');await expect(page.locator('.genesis-result details[open]')).toHaveCount(0);
 const reason=await page.locator('.main-reason').boundingBox(),nav=await page.locator('.bottom-nav').boundingBox();expect(reason.y+reason.height).toBeLessThan(nav.y);
 await page.screenshot({path:info.outputPath('GENESIS-NATIVE-SYNTHETIC-essentials.png'),fullPage:true});
 if(info.project.name==='390')console.log('GENESIS_NATIVE_IMAGE='+(await page.screenshot()).toString('base64'));
 await page.getByText('Details & nine checkpoints',{exact:true}).click();await page.getByText('Phase observations & account evidence',{exact:true}).click();
 await expect(page.locator('#check-result')).toContainText('not a verified graduation time');await expect(page.locator('#check-result')).toContainText('slot 200');await checks(page,g);
});
test('native post-bond evidence does not create a priced graduation or hide missed checks',async({page},info)=>{
 const g=await audit(page);await wire(page,{bridge:true,graduated:true});await page.goto('/scout-mobile-c3/');await paste(page,M);
 await expect(page.locator('.bond-stage')).toContainText('Post-bond');await expect(page.locator('.verdict h3')).toHaveText('INSUFFICIENT DATA');
 await expect(page.locator('#save-status')).toContainText('missed');await page.getByText('Details & nine checkpoints',{exact:true}).click();
 await expect(page.locator('#check-result [data-checkpoints="0"]>div')).toHaveCount(9);await expect(page.locator('#check-result [data-checkpoints="1"]')).toHaveCount(0);
 await page.getByText('Phase observations & account evidence',{exact:true}).click();await expect(page.locator('#check-result')).toContainText('Pre-bond');await expect(page.locator('#check-result')).toContainText('Post-bond');
 await page.screenshot({path:info.outputPath('GENESIS-NATIVE-SYNTHETIC-phase-change.png'),fullPage:true});await checks(page,g);
});
test('a save alone stays unconfirmed; delayed, unavailable and stopped statuses never claim active',async({page})=>{
 const g=await audit(page);await wire(page);let status='inactive';
 await page.route('**/api/scout-genesis/health',r=>r.fulfill({contentType:'application/json',body:JSON.stringify({version:'genesis-health/1',asOf:Date.now(),sourceGo:false,status})}));
 await page.goto('/scout-mobile-c3/');await paste(page,M);await expect(page.locator('#save-status')).toContainText('tracking unconfirmed');
 for(const [next,label] of [['delayed','Delayed'],['stopped','collection stopped']]){status=next;await page.locator('#refresh').click();await expect(page.locator('#save-status')).toContainText(label);await expect(page.locator('#save-status')).not.toContainText('Actively tracking');}
 await page.context().setOffline(true);await expect(page.locator('#save-status')).toContainText('offline');await expect(page.locator('#save-status')).not.toContainText('Actively tracking');await page.context().setOffline(false);await checks(page,g);
});
