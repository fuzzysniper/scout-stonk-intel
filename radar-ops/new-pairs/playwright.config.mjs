import {defineConfig} from '@playwright/test';
export default defineConfig({testDir:'tests',testMatch:'screen.spec.mjs',retries:0,workers:1,
  use:{baseURL:'http://127.0.0.1:4189',headless:true,trace:'retain-on-failure',screenshot:'only-on-failure',
    launchOptions:process.env.NEW_PAIRS_CHROMIUM?{executablePath:process.env.NEW_PAIRS_CHROMIUM}:{}},
  webServer:{command:'node cli.mjs demo node_modules/demo.json && node server.mjs node_modules/demo.json 4189',url:'http://127.0.0.1:4189/new-pairs',reuseExistingServer:false},
  projects:[320,390,1280].map(width=>({name:String(width),use:{viewport:{width,height:844}}}))});
