import test from 'node:test';
import {readFileSync} from 'node:fs';
import * as contract from '../contract.mjs';
import * as fixtures from '../fixtures.mjs';
import * as adapters from '../adapters.mjs';
import * as view from '../view.mjs';
import {checks} from './checks.mjs';
const layouts=JSON.parse(readFileSync(new URL('../protocol-layouts.json',import.meta.url),'utf8'));
test('offline evidence, accounting, adversarial and raw decoder checks',()=> {
 const results=checks({...contract,...fixtures,...adapters,...view,layouts});
 console.log(results.length+' pure checks passed');
});
