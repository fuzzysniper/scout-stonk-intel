import test from 'node:test';
import {checks} from './checks.mjs';
import * as codec from '../codec.mjs';
import * as fixture from './fixtures.mjs';
import {parseTransaction} from '../parser.mjs';
import {summarize} from '../summary.mjs';
import {parseLossless,ReadBudget} from '../budget.mjs';
test('historical fee attribution and adversarial regressions',()=>{
 const names=checks({...codec,...fixture,parseTransaction,summary:summarize,coverage:fixture.SYNTHETIC_COVERAGE,parseLossless,ReadBudget});
 console.log(names.length+' source checks passed');
});

import {acquisitionChecks} from './acquisition-checks.mjs';
import {acquireHistory} from '../acquire.mjs';
import {readProcessor} from '../processor.mjs';
test('bounded read orchestration with synthetic transport and real parser',async()=>{
 const names=await acquisitionChecks({acquireHistory,...fixture,readProcessor});console.log(names.length+' acquisition checks passed');
});

import {readFileSync} from 'node:fs';
import {viewChecks} from './view-checks.mjs';
import * as view from '../component.mjs';
test('distribution presentation and misleading states',()=>{
 const fixture=JSON.parse(readFileSync(new URL('synthetic-summary.json',import.meta.url),'utf8'));
 console.log(viewChecks({...view,fixture}).length+' view checks passed');
});
