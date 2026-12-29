// Offline Build Output v3 assembly. No Vercel CLI, env pull, upload or dependency install.
import fs from 'node:fs';import path from 'node:path';import {createRequire} from 'node:module';import {fileURLToPath} from 'node:url';import {createHash} from 'node:crypto';
const root=path.resolve(fileURLToPath(new URL('../../../../',import.meta.url))),here='experiments/creator-fees/radar-worker/hosted';
export function build(destination){
 if(fs.existsSync(destination))throw Error('refuse_existing_output');const dir=path.join(destination,'functions/radar.func');fs.mkdirSync(dir,{recursive:true});
 const copy=(src,target)=>{fs.mkdirSync(path.dirname(target),{recursive:true});fs.copyFileSync(src,target)};
 const files=['contract.mjs','http.mjs','node-handler.mjs','native-tls.mjs','postgres.mjs','worker.mjs','source.mjs','performance.mjs','function-pins.json'].map(f=>here+'/'+f);
 files.push('experiments/creator-fees/private-preview/api/radar.js','experiments/creator-fees/private-preview/api/market.js','experiments/creator-fees/private-preview/lib/radar-v2.mjs','experiments/creator-fees/private-preview/lib/contract.mjs','experiments/consumer-mvp/evidence/strict-json.ts','ops/v4-journal/sources.json');
 for(const f of files)copy(path.join(root,f),path.join(dir,f));
 const require=createRequire(path.join(root,'package.json')),copied=new Set();
 function dependency(name,from){if(copied.has(name))return;const req=createRequire(from);let packageDir=path.dirname(req.resolve(name));while(!fs.existsSync(path.join(packageDir,'package.json'))){const parent=path.dirname(packageDir);if(parent===packageDir)throw Error('package_boundary_missing');packageDir=parent}const json=path.join(packageDir,'package.json'),pkg=JSON.parse(fs.readFileSync(json)),out=path.join(dir,'node_modules',name);copied.add(name);fs.cpSync(path.dirname(json),out,{recursive:true,dereference:true,filter:p=>!/(?:\/test[^/]*(?:\/|$)|\/__tests__\/|\.test[.-]|\.spec\.|\/\.cache\/)/.test(p)});for(const n of Object.keys(pkg.dependencies??{}))dependency(n,json)}
 if(require('pg/package.json').version!=='8.23.1')throw Error('locked_driver_required');dependency('pg',path.join(root,'package.json'));
 fs.writeFileSync(path.join(dir,'package.json'),'{"private":true,"type":"module"}\n');
 fs.writeFileSync(path.join(dir,'index.mjs'),`export {default} from './${here}/node-handler.mjs';\n`);
 fs.writeFileSync(path.join(dir,'.vc-config.json'),JSON.stringify({runtime:'nodejs24.x',handler:'index.mjs',launcherType:'Nodejs',maxDuration:60}));
 fs.writeFileSync(path.join(destination,'config.json'),JSON.stringify({version:3,routes:[{src:'/api/radar-v2/(tick|report|stop)',dest:'/radar'}]}));
 const inventory=[];function walk(d){for(const name of fs.readdirSync(d).sort()){const f=path.join(d,name),s=fs.statSync(f);if(s.isDirectory())walk(f);else inventory.push({path:path.relative(destination,f),bytes:s.size,sha256:createHash('sha256').update(fs.readFileSync(f)).digest('hex')})}}walk(destination);
 return {schema:'scout-radar-build/1',activate:false,files:inventory,inventorySha256:createHash('sha256').update(JSON.stringify(inventory)).digest('hex'),packages:[...copied].sort(),limitations:'Genuine local package; not hosted deployment evidence; no scheduler/auth/owner integration installed'};
}
if(process.argv[1]===fileURLToPath(import.meta.url)){const output=process.argv[2];if(!output||!path.isAbsolute(output))throw Error('new_absolute_output_required');console.log(JSON.stringify(build(output),null,2))}
