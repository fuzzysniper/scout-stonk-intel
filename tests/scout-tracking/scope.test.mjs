import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
const base='ba5032b9d107bd6a7881cd54e8c8e38673f98542';
test('protected parent, collector, research gates, UI and legacy code are byte-identical',()=>{
 const paths=execFileSync('git',['diff','--name-only',base],{encoding:'utf8'}).trim().split('\n').filter(Boolean);
 for(const p of paths)assert(p.startsWith('lib/scout-tracking/')||p.startsWith('tests/scout-tracking/')||p.startsWith('app/api/scout-tracking/')||p==='app/api/radar-new-pairs/route.js'||p==='vercel.json'||p==='.github/workflows/scout-tracking-offline.yml',p);
 const v=JSON.parse(readFileSync('vercel.json'));assert.equal(v.git.deploymentEnabled['service/new-pairs-private-tracking'],false);assert(v.ignoreCommand.includes('service/new-pairs-private-tracking'));
 const workflow=readFileSync('.github/workflows/scout-tracking-offline.yml','utf8');assert(!workflow.includes('schedule:'));assert(!workflow.includes('secrets.'));assert(!workflow.includes('upload-artifact'));
 for(const [path,hash] of Object.entries(JSON.parse(readFileSync('lib/scout-tracking/migration-pins.json'))))assert.equal(createHash('sha256').update(readFileSync('lib/scout-tracking/'+path)).digest('hex'),hash);
});
