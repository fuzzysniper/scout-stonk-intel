
import {defineConfig} from '../../consumer-mvp/web/node_modules/@playwright/test/index.mjs';
export default defineConfig({
 testDir:'./tests',testMatch:'browser.spec.mjs',outputDir:'./test-results',reporter:'list',
 projects:[
  {name:'320',use:{viewport:{width:320,height:740},hasTouch:true}},
  {name:'390-short',use:{viewport:{width:390,height:664},hasTouch:true}},
  {name:'390-tall',use:{viewport:{width:390,height:844},hasTouch:true}},
  {name:'1280',use:{viewport:{width:1280,height:900}}}
 ],use:{browserName:'chromium',headless:true}
});
