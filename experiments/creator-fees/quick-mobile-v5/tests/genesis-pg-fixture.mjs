// Test-only reuse of B's exact reviewed disposable PG18/TLS fixture. Never an installed backend.
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {join} from 'node:path';
import assert from 'node:assert/strict';
export async function bootFixture(){
 const root=process.env.SCOUT_B_CONTRACT;assert(root&&process.env.NODE_ENV==='test','isolated B checkout required');
 const path=join(root,'tests/scout-tracking/postgres.test.mjs'),bytes=readFileSync(path);
 assert.equal(createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex'),'f00b96201b67775ac1f29d184a95f6f1ce11c19f');
 const source=bytes.toString(),boundary=source.indexOf("test('real PG18 non-superuser");
 assert(boundary>0);const helper=join(root,'tests/scout-tracking/c-genesis-fixture.mjs');
 writeFileSync(helper,source.slice(0,boundary)+'\nexport {fixture};\n');
 return (await import(pathToFileURL(helper))).fixture();
}
