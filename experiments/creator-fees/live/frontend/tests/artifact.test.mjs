import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=n=>readFileSync(new URL('../'+n,import.meta.url),'utf8');
test('service and downloadable artifacts have explicit distinct modes',()=>{
 assert.match(read('../index.html'),/const PAGE_MODE="service"/);
 assert.match(read('preview.html'),/const PAGE_MODE="preview"/);
 assert.match(read('preview.html'),/connect-src 'none'/);
 assert.match(read('service-test.html'),/const PAGE_MODE="synthetic-service-test"/);
 for(const file of ['preview.html','service-test.html','../index.html']){
  assert.doesNotMatch(read(file),/<script[^>]*src=|<link[^>]*href=/i);
 }
});
test('frontend cannot directly acquire provider data or persist',()=>{
 const controller=read('controller.mjs');
 assert.equal((controller.match(/\bfetch\(/g)||[]).length,1);
 assert.match(controller,/fetch\('\/lookup\/'/);
 for(const file of ['controller.mjs','model.mjs','receipt.mjs','view.mjs']){
  assert.doesNotMatch(read(file),/localStorage|sessionStorage|indexedDB|sendBeacon|XMLHttpRequest|WebSocket|EventSource/);
 }
 assert.doesNotMatch(controller,/api\.donate|mainnet-beta|navigator\.share/);
});
