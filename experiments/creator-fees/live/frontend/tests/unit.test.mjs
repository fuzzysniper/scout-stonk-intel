import test from 'node:test';
import * as model from '../model.mjs';
import * as fixtures from '../fixtures.mjs';
import * as receipt from '../receipt.mjs';
import * as view from '../view.mjs';
import {runChecks} from './checks.mjs';
test('flagship frontend evidence, adapter, export and request isolation',()=>{
 const results=runChecks({...model,...fixtures,...receipt,...view});
 console.log(results.length+' pure checks passed');
});
