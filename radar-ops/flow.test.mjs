import test from 'node:test';
import assert from 'node:assert/strict';
import {measure} from './flow.mjs';
const mint='A'.repeat(32),pair='B'.repeat(32),now=1700000000000;
const trade=(id,w,usd,ms=5000)=>({id,attributes:{tx_hash:id,tx_from_address:w.repeat(32),volume_in_usd:Math.abs(usd),kind:usd>0?'buy':'sell',to_token_address:usd>0?mint:pair,from_token_address:usd>0?pair:mint,block_timestamp:new Date(now-ms).toISOString()}});
const data=[trade('a','C',90),trade('b','C',-40),trade('c','D',-45),trade('d','E',4,300000),trade('e','F',1,301000)];
const calc=rows=>measure(rows,mint,pair,now);
test('remove whole net wallet including its sales',()=>{const x=calc(data);assert.deepEqual([x.net,x.without,x.count,x.buyers],[9,-41,3,2])});
test('partial, duplicate, stale, mixed and future data stay unknown',()=>{for(const rows of [[],data.slice(0,-1),[...data,data[0]],data.slice(3),[...data,trade('f','C',1,-1)],[...data,{id:'z',attributes:{...data[0].attributes,to_token_address:pair}}]])assert.throws(()=>calc(rows))});
