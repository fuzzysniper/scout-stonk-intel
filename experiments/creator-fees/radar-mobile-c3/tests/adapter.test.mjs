
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {fixture,NOW,key,rebalance} from './vendor/experiments/creator-fees/second-wave-v2/fixtures.mjs';
import {evaluateMarketLayers} from './vendor/experiments/creator-fees/wallet-intelligence-b2/market-layers.mjs';
import {evaluateWaveWallets} from './vendor/experiments/creator-fees/wallet-intelligence-b2/context.mjs';
import {evaluateIntelligence} from './vendor/experiments/creator-fees/private-preview/lib/wave-intelligence.mjs';
import {adaptConsumer,pressure,marketRow,shortlist} from '../../private-preview/public/scout-mobile-c3/adapter.mjs';
import {resultCard} from '../../private-preview/public/scout-mobile-c3/components.mjs';
import {layerExample,example} from '../../private-preview/public/scout-mobile-c3/demo.mjs';
const output=()=>evaluateMarketLayers(fixture());
const view=x=>adaptConsumer(x,x.mint??x.layers?.mint,NOW,{synthetic:true});
test('actual #320 engine -> exact standalone fixture -> consumer, without mutation',()=>{
 const x=output(),before=JSON.stringify(x);assert.deepEqual(x,layerExample);
 const v=view(x);assert.equal(v.status,'SYNTHETIC');assert.match(v.inventory,/97900/);assert.match(v.change,/Buyers stayed/);assert.match(v.buying,/4 repeat/);assert.equal(JSON.stringify(x),before);assert.equal(v.sample,0);
});
test('original #319 remains supported without guessing general selling',()=>{
 const s=fixture(),x=evaluateIntelligence(s),v=adaptConsumer(x,s.mint,NOW,{synthetic:true});
 assert.equal(v.status,'SYNTHETIC');assert.match(v.inventory,/97900/);assert.equal(v.market,'Unknown');
});
test('actual B context with unavailable wallet histories preserves unknown performance',()=>{
 const s=fixture(),x=evaluateWaveWallets(s,[]),v=view(x);assert.equal(v.status,'SYNTHETIC');assert.equal(v.sample,0);assert.ok(x.unavailableWallets>0);
 x.observedAt++;assert.equal(view(x).status,'UNKNOWN');
});
test('genuine B output retains source authentication HOLD and synthetic cannot cross',()=>{
 const s=fixture({synthetic:false}),x=evaluateMarketLayers(s),v=adaptConsumer(x,s.mint,NOW);
 assert.equal(v.status,'UNVERIFIED');for(const k of ['inventory','selling','buying','slowing','market'])assert.equal(v[k],'Unknown');
 assert.equal(adaptConsumer(output(),s.mint,NOW).status,'UNKNOWN');assert.equal(adaptConsumer(x,s.mint,NOW,{synthetic:true}).status,'UNKNOWN');
});
test('stale and future reports never keep a current conclusion',()=>{
 const x=output(),v=adaptConsumer(x,x.mint,NOW+180001,{synthetic:true});assert.equal(v.status,'STALE');assert.equal(v.inventory,'Unknown');assert.equal(v.selling,'Unknown');
 x.observedAt=NOW+16000;assert.equal(view(x).status,'UNKNOWN');
});
test('negative controls fail closed for forged safety, identities, clocks, references and coverage',()=>{
 const mutations=[x=>x.parent.baseDecimals=undefined,x=>x.parent.baseDecimals=-1,x=>x.activate=true,x=>x.genuineValidatedCases=1,x=>x.mint=key(77),x=>x.pool=key(77),x=>x.sourceConfidence='verified',x=>x.observedAt--,x=>x.launchLinkedDistribution.exhaustionProven=true,x=>x.launchLinkedDistribution.state='INACTIVE_IN_COVERED_WINDOW',x=>x.overallMarketSellers.windows[0].end--,x=>x.overallMarketSellers.windows[0].soldRaw=null,x=>x.overallMarketSellers.windows[0].complete=false,x=>x.independentAccumulation={...x.independentAccumulation,supported:false},x=>x.parent.evidence.push({...x.parent.evidence[0]}),x=>x.parent.evidence[0].sourceAt=NOW+1,x=>x.parent.distributionVelocity['15m'].evidenceIds=['absent']];
 for(const mutate of mutations){const x=output();mutate(x);assert.equal(view(x).status,'UNKNOWN',mutate.toString());}
});
test('unknown and explicit zero remain distinct',()=>{
 const s=fixture();s.trades=[];rebalance(s);const zero=evaluateMarketLayers(s);assert.match(view(zero).selling,/No launch-linked sales/);
 s.coverage.find(c=>c.channel==='trades').complete=false;assert.equal(view(evaluateMarketLayers(s)).selling,'Unknown');
});
test('five-minute pressure is explicit same-pair counts, never a ratio inferred from volume or B 15m',()=>{
 const e=example();e.market.buys=18;e.market.sells=7;const p=pressure(e.market,e.mint,NOW);assert.match(p.text,/18 buys · 7 sells/);assert.match(p.scope,/not volume/);
 for(const mutate of [x=>x.buys=null,x=>x.sells=-1,x=>x.fetched=NOW-180001,x=>x.pair='bad',x=>x.mint=key(44)]){const x={...e.market};mutate(x);assert.match(pressure(x,e.mint,NOW).text,/unknown/);}
 assert.match(pressure({...e.market,buys:0,sells:0},e.mint,NOW).text,/0 buys · 0 sells/);
 assert.match(pressure(layerExample,e.mint,NOW).text,/unknown/);
});
test('at most five unique exact-mint candidates, source order retained',()=>{
 const rows=Array.from({length:10},(_,i)=>({mint:key(i+20)}));assert.deepEqual(shortlist([...rows,rows[0]]),rows.slice(0,5));
});
test('HTML escaping, unknown logo, malformed market and long names',()=>{
 const e=example();e.row.symbol='<script>';e.row.name='"<img onerror=alert(1)>';const html=resultCard(e,{now:NOW,synthetic:true});assert.ok(!html.includes('<script>'));assert.match(html,/&lt;script&gt;/);assert.match(html,/DEMO \/ SYNTHETIC/);assert.match(html,/Evidence &amp; exact CA/);
 assert.throws(()=>marketRow({...e.market,mint:'bad'},e.mint));assert.equal(marketRow({...e.market,logo:'javascript:bad'},e.mint).logo,null);
});
test('null, arrays, unversioned or oversized packets cannot establish claims',()=>{
 for(const x of [null,[],{}, {version:'wave-layers-b/2'}, {blob:'x'.repeat(1000001)}])assert.equal(adaptConsumer(x,key(99),NOW).status,'UNKNOWN');
});
test('immutable B modules and expected fixture provenance match exact published blobs',()=>{
 const pins=JSON.parse(readFileSync(new URL('vendor-pins.json',import.meta.url),'utf8'));
 assert.equal(pins.head,'3e84e9dcf859fec39d146a328c5df4501ec8f8cb');
 for(const [path,sha] of Object.entries(pins.blobs)){const b=readFileSync(new URL('vendor/'+path,import.meta.url));assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),sha,path);}
});

test('available provider price change can describe movement without authenticating supply intelligence',()=>{
 const e=example();delete e.packet;e.market.change5m=-2.4;
 let html=resultCard(e,{now:NOW});assert.match(html,/Reported price fell 2.4% over 5m/);assert.match(html,/Who controls the supply is not verified/);
 e.market.fetched=NOW-180001;html=resultCard(e,{now:NOW});assert.ok(!html.includes('Reported price fell'));
});

test('card market illustration is coherent with the independent B input fixture, including quiet last 5m',()=>{
 const s=fixture(),e=example(),last=s.market.at(-1);
 assert.equal(e.market.liquidity,last.liquidityUsd);
 assert.equal(e.market.marketCap,3075000);
 assert.equal(last.priceUsd*Number(s.supplyRaw)/10**s.baseDecimals,e.market.marketCap);
 assert.equal(s.trades.filter(x=>x.ts>=NOW-300000).length,e.market.buys+e.market.sells);
 assert.equal(e.market.volume5m,0);
});
