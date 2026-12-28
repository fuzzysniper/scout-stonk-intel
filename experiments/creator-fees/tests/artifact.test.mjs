import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=n=>readFileSync(new URL('../'+n,import.meta.url),'utf8');
test('artifact is offline, self-contained and default-empty',()=>{
 const html=read('standalone.html');
 assert.match(html,/connect-src 'none'/);assert.match(html,/form-action 'none'/);
 assert.doesNotMatch(html,/<script[^>]*src=|<link[^>]*href=/i);
 for(const name of ['app.mjs','contract.mjs','adapters.mjs','fixtures.mjs','view.mjs']){
  assert.doesNotMatch(read(name),/\b(fetch|XMLHttpRequest|WebSocket|EventSource|sendBeacon|localStorage|sessionStorage|indexedDB)\b/);
 }
 assert.match(html,/OFFLINE EXPERIMENT · NO LIVE VERIFICATION/);
 assert.doesNotMatch(read('app.mjs'),/show\(benchmark\);\s*$/);
});
