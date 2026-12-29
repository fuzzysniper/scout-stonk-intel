
import test from 'node:test';
import assert from 'node:assert/strict';
import * as model from '../../private-preview/public/scout-v3/model.mjs';
import * as wallet from '../../private-preview/public/scout-v3/wallet.mjs';
import * as fees from '../../private-preview/public/scout-v3/fees.mjs';
import * as performance from '../../private-preview/public/scout-v3/performance.mjs';
import * as fixtures from '../../private-preview/public/scout-v3/fixtures.mjs';
import * as view from '../../private-preview/public/scout-v3/view.mjs';
import * as client from '../../private-preview/public/scout-v3/client.mjs';
import * as local from '../../private-preview/public/scout-v3/local.mjs';
import {checks} from './checks.mjs';
test('SCOUT V3 contracts, provenance, filters, local privacy and presentation',async()=>{
 const names=await checks({...model,...wallet,...fees,...performance,...fixtures,...view,...client,...local});
 assert.equal(names.length,50);console.log(names.join('\n'));
});
