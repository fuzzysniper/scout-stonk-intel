import {test} from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const base='d1f7d22338c238ed0dfd43c88aef1ceb2e3435c0',branch='service/genesis-private-bridge-v1';
const original=p=>execFileSync('git',['show',base+':'+p]);
test('finite backend-only delta; parent tests, SQL, UI, pilot, gates, protocol thresholds and history preserved',()=>{
 const paths=execFileSync('git',['diff','--name-only',base],{encoding:'utf8'}).trim().split('\n').filter(Boolean);
 const allowed=['vercel.json','.github/workflows/genesis-bridge-offline.yml','lib/scout-genesis/protocol.mjs','lib/scout-genesis/migration-pins.json','lib/scout-genesis/report.mjs','lib/scout-genesis/worker.mjs'];
 for(const p of paths)assert(allowed.includes(p)||p.startsWith('lib/scout-genesis/bridge/')||p.startsWith('tests/scout-genesis-bridge/'),p);
 const old=JSON.parse(original('vercel.json')),now=JSON.parse(readFileSync('vercel.json'));
 assert.equal(now.git.deploymentEnabled[branch],false);delete now.git.deploymentEnabled[branch];assert.equal(now.ignoreCommand,`[ "$VERCEL_GIT_COMMIT_REF" = '${branch}' ] || `+old.ignoreCommand);now.ignoreCommand=old.ignoreCommand;assert.deepEqual(now,old);
 for(const p of ['lib/scout-genesis/schema.sql','lib/scout-genesis/protocol.sha256','lib/scout-genesis/runtime.mjs','lib/scout-genesis/http.mjs','.github/workflows/genesis-offline.yml'])assert.deepEqual(readFileSync(p),original(p),p);
 const tests=execFileSync('git',['ls-tree','-r','--name-only',base,'tests/scout-genesis'],{encoding:'utf8'}).trim().split('\n');for(const p of tests)assert.deepEqual(readFileSync(p),original(p),p);
 const workflow=readFileSync('.github/workflows/genesis-bridge-offline.yml','utf8');for(const no of ['schedule:','secrets.','upload-artifact','workflow_dispatch','continue-on-error'])assert(!workflow.includes(no));
 for(const [file,hash]of Object.entries(JSON.parse(readFileSync('lib/scout-genesis/migration-pins.json'))))assert.equal(createHash('sha256').update(readFileSync('lib/scout-genesis/'+file)).digest('hex'),hash);
});
