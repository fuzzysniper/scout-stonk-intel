
import {defineConfig} from '../../consumer-mvp/web/node_modules/@playwright/test/index.mjs';
import {fileURLToPath} from 'node:url';
export default defineConfig({
 testDir:'./tests',testMatch:'browser.spec.mjs',outputDir:'./test-results',workers:1,reporter:'list',
 use:{baseURL:'http://127.0.0.1:4179',browserName:'chromium',headless:true},
 projects:[
  {name:'320',use:{viewport:{width:320,height:740},isMobile:true,hasTouch:true}},
  {name:'375',use:{viewport:{width:375,height:812},isMobile:true,hasTouch:true}},
  {name:'webkit-375',use:{browserName:'webkit',viewport:{width:375,height:812},isMobile:true,hasTouch:true}},
  {name:'webkit-430',use:{browserName:'webkit',viewport:{width:430,height:932},isMobile:true,hasTouch:true}},
  {name:'webkit-390',use:{browserName:'webkit',viewport:{width:390,height:844},isMobile:true,hasTouch:true}},
  {name:'390-short',use:{viewport:{width:390,height:664},isMobile:true,hasTouch:true}},
  {name:'390-tall',use:{viewport:{width:390,height:844},isMobile:true,hasTouch:true}},
  {name:'430',use:{viewport:{width:430,height:932},isMobile:true,hasTouch:true}},
  {name:'desktop',use:{viewport:{width:1280,height:900}}}
 ],
 webServer:{command:'node experiments/creator-fees/radar-forensics/tests/serve.mjs',cwd:fileURLToPath(new URL('../../../',import.meta.url)),url:'http://127.0.0.1:4179/scout-forensics/',reuseExistingServer:false,timeout:15000}
});
