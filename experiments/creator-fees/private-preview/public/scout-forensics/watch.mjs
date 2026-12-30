import {isMint,clean,count,finite} from './model.mjs';
import {WAVE_STATES} from './wave.mjs';
export const WATCH_KEY='unfarmd.scout.v4.watch.1';
const positive=x=>finite(x)&&x>=0;
function observation(x){
 if(!x||!count(x.at)||x.at<=0)return null;
 return {at:x.at,pool:isMint(x.pool)?x.pool:null,marketCap:positive(x.marketCap)?x.marketCap:null,liquidity:positive(x.liquidity)?x.liquidity:null,
 waveAt:count(x.waveAt)&&x.waveAt>0?x.waveAt:null,state:WAVE_STATES.includes(x.state)?x.state:'INSUFFICIENT EVIDENCE'};
}
export function createWatch(storage=null){
 let rows=[],error='',persistent=!!storage;
 const valid=x=>x&&isMint(x.mint)&&typeof x.name==='string'&&typeof x.symbol==='string'&&count(x.addedAt)&&
 (x.first===null||!!observation(x.first))&&(x.last===null||!!observation(x.last))&&Array.isArray(x.transitions)&&x.transitions.length<=8;
 try{
  const raw=storage?.getItem(WATCH_KEY);
  if(raw){if(raw.length>100000)throw Error();const parsed=JSON.parse(raw);if(parsed.version!==1||!Array.isArray(parsed.rows)||parsed.rows.length>40||!parsed.rows.every(valid)||new Set(parsed.rows.map(x=>x.mint)).size!==parsed.rows.length)throw Error();
   rows=parsed.rows.map(x=>({mint:x.mint,name:clean(x.name),symbol:clean(x.symbol,32),addedAt:x.addedAt,first:observation(x.first),last:observation(x.last),
    transitions:x.transitions.filter(t=>count(t.at)&&WAVE_STATES.includes(t.from)&&WAVE_STATES.includes(t.to)).map(t=>({at:t.at,from:t.from,to:t.to}))}));
   if(rows.some(x=>x.first&&x.last&&x.last.at<x.first.at))throw Error();
  }
 }catch{rows=[];persistent=false;error='Saved data could not be read. This list stays in memory.';}
 function save(){if(!persistent)return;try{storage.setItem(WATCH_KEY,JSON.stringify({version:1,rows}));}catch{persistent=false;error='Device saving failed. This list stays in memory.';}}
 function observe(mint,snapshot){
  const r=rows.find(x=>x.mint===mint),o=observation(snapshot);if(!r||!o||r.last&&o.at<=r.last.at)return false;
  const before=r.last;
  if(before&&before.state!==o.state&&before.waveAt&&o.waveAt&&o.waveAt>before.waveAt&&before.pool===o.pool){
   r.transitions=[{at:o.waveAt,from:before.state,to:o.state},...r.transitions].slice(0,8);
  }
  r.first??=o;r.last=o;save();return true;
 }
 return {state:()=>({rows:structuredClone(rows),persistent,error}),
  add(x,snapshot=null){if(!isMint(x.mint))throw Error('Invalid watch mint');if(rows.some(r=>r.mint===x.mint))return;if(rows.length>=40)throw Error('Watchlist full at 40. Remove one first.');
   rows.unshift({mint:x.mint,name:clean(x.name)||'Manual token',symbol:clean(x.symbol,32)||'TOKEN',addedAt:count(x.addedAt)?x.addedAt:Date.now(),first:null,last:null,transitions:[]});observe(x.mint,snapshot);save();},
  updateIdentity(x){const r=rows.find(r=>r.mint===x.mint);if(r){r.name=clean(x.name)||r.name;r.symbol=clean(x.symbol,32)||r.symbol;save();}},
  remove(mint){rows=rows.filter(x=>x.mint!==mint);save();},observe,
  clear(){rows=[];try{storage?.removeItem(WATCH_KEY);}catch{error='Device deletion failed. Browser storage may still contain saved data.';} }
 };
}
export function watchChange(r){
 const a=r.first,b=r.last;if(!a||!b||b.at<=a.at)return {cap:null,liquidity:null,reason:'One observation only; changes unknown.'};
 if(!a.pool||a.pool!==b.pool)return {cap:null,liquidity:null,reason:'Pool changed or is unknown; values are not comparable.'};
 const delta=k=>a[k]>0&&finite(b[k])?(b[k]/a[k]-1)*100:null;
 return {cap:delta('marketCap'),liquidity:delta('liquidity'),reason:'Since your first saved observation; gaps between manual checks are unknown.'};
}
