
import test from 'node:test';
import assert from 'node:assert/strict';
import * as model from '../../private-preview/public/scout-v4/model.mjs';
import * as wallet from '../../private-preview/public/scout-v4/wallet.mjs';
import * as fees from '../../private-preview/public/scout-v4/fees.mjs';
import * as performance from '../../private-preview/public/scout-v4/performance.mjs';
import * as fixtures from '../../private-preview/public/scout-v4/fixtures.mjs';
import * as view from '../../private-preview/public/scout-v4/view.mjs';
import * as client from '../../private-preview/public/scout-v4/client.mjs';
import * as local from '../../private-preview/public/scout-v4/local.mjs';
import {checks} from '../../radar-mobile-v3/tests/checks.mjs';
test('SCOUT V4 preserves V3 contracts, provenance, filters, local privacy and presentation',async()=>{
 const names=await checks({...model,...wallet,...fees,...performance,...fixtures,...view,...client,...local});
 assert.equal(names.length,50);console.log(names.join('\n'));
});
