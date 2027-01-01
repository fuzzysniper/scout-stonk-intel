import {test} from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const base='8ce52e546546092e8003485bfeb0afdb94489edb';
test('only isolated GENESIS additions and branch suppression; all prior research, SQL, source, auth, UI and workflows byte-identical',()=>{
 const paths=execFileSync('git',['diff','--name-only',base],{encoding:'utf8'}).trim().split('\n').filter(Boolean);
 for(const p of paths)assert(p.startsWith('lib/scout-genesis/')||p.startsWith('tests/scout-genesis/')||p.startsWith('app/api/scout-genesis/')||p==='.github/workflows/genesis-offline.yml'||p==='vercel.json',p);
 const old=JSON.parse(execFileSync('git',['show',base+':vercel.json'],{encoding:'utf8'})),now=JSON.parse(readFileSync('vercel.json'));
 assert.equal(now.git.deploymentEnabled['research/genesis-private-v1'],false);delete now.git.deploymentEnabled['research/genesis-private-v1'];assert.equal(now.ignoreCommand,`[ "$VERCEL_GIT_COMMIT_REF" = 'research/genesis-private-v1' ] || `+old.ignoreCommand);now.ignoreCommand=old.ignoreCommand;assert.deepEqual(now,old);
 const workflow=readFileSync('.github/workflows/genesis-offline.yml','utf8');for(const no of ['schedule:','secrets.','upload-artifact','workflow_dispatch'])assert(!workflow.includes(no));
 for(const [file,hash] of Object.entries(JSON.parse(readFileSync('lib/scout-genesis/migration-pins.json'))))assert.equal(createHash('sha256').update(readFileSync('lib/scout-genesis/'+file)).digest('hex'),hash);
});
