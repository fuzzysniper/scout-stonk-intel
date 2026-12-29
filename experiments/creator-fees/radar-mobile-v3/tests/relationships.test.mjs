
import test from 'node:test';
import assert from 'node:assert/strict';
import {nativeRelationships,decode58} from '../../private-preview/public/scout-v3/relationships.mjs';
import {demoScan} from '../../private-preview/public/scout-v3/fixtures.mjs';
import {relationshipChecks} from './relationship-checks.mjs';
test('SOL relationship evidence remains distinct from sales and identity',()=>{
 const rows=demoScan().matches;
 assert.equal(relationshipChecks({nativeRelationships,decode58,mint:rows[0].mint,other:rows[1].mint}).length,8);
});
