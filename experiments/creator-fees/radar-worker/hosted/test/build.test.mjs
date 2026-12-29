import {test} from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import {pathToFileURL} from 'node:url';import {build} from '../build.mjs';
test('actual standalone Vercel Node package imports source-OFF without DB, provider, env pull or repository dependencies',async()=>{
 const temp=fs.mkdtempSync(path.join(os.tmpdir(),'radar-build-')),output=path.join(temp,'output');const old=process.env.VERCEL_URL;delete process.env.VERCEL_URL;
 try{const inventory=build(output);assert.match(inventory.inventorySha256,/^[a-f0-9]{64}$/);assert(inventory.files.length>30);assert(!inventory.files.some(x=>/test|\.env|schema\.sql/.test(x.path)));assert.throws(()=>build(output));
  const {default:handler}=await import(pathToFileURL(path.join(output,'functions/radar.func/index.mjs')));let code,body;await handler({headers:{host:'unknown'},url:'/api/radar-v2/report',method:'GET'},{writeHead(n){code=n},end(s){body=s}});assert.equal(code,503);assert.equal(JSON.parse(body).state,'inactive');
 }finally{if(old===undefined)delete process.env.VERCEL_URL;else process.env.VERCEL_URL=old;fs.rmSync(temp,{recursive:true,force:true})}
});
