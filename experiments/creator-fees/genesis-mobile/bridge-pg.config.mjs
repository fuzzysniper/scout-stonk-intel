
import {defineConfig} from '../../consumer-mvp/web/node_modules/@playwright/test/index.mjs';
import {fileURLToPath} from 'node:url';
export default defineConfig({
 testDir:'./tests',testMatch:'bridge-pg.spec.mjs',outputDir:'./bridge-pg-results',workers:1,timeout:60000,reporter:'list',
 use:{baseURL:'http://127.0.0.1:4184',browserName:'chromium',headless:true},
 projects:[
 {name:'375',use:{viewport:{width:375,height:664},isMobile:true,hasTouch:true}},
 {name:'390',use:{viewport:{width:390,height:664},isMobile:true,hasTouch:true}},
 {name:'430',use:{viewport:{width:430,height:932},isMobile:true,hasTouch:true}},
 {name:'webkit-375',use:{browserName:'webkit',viewport:{width:375,height:664},isMobile:true,hasTouch:true}},
 {name:'webkit-390',use:{browserName:'webkit',viewport:{width:390,height:664},isMobile:true,hasTouch:true}},
 {name:'webkit-430',use:{browserName:'webkit',viewport:{width:430,height:932},isMobile:true,hasTouch:true}},
 {name:'desktop',use:{viewport:{width:1280,height:900}}}
 ],
 webServer:{command:'node experiments/creator-fees/genesis-mobile/tests/pg-serve.mjs',cwd:fileURLToPath(new URL('../../../',import.meta.url)),url:'http://127.0.0.1:4184/scout-mobile-c3/',reuseExistingServer:false,timeout:60000}
});
