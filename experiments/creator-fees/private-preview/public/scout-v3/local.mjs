
import {isMint,clean,count} from './model.mjs';
export const STORAGE_KEY='unfarmd.scout.v3.preferences.1';
export function createLocal(storage=null){
 let saved=false,watch=[],recent=[],error='';
 const valid=x=>x&&isMint(x.mint)&&typeof x.name==='string'&&typeof x.symbol==='string'&&count(x.at);
 try{const raw=storage?.getItem(STORAGE_KEY);if(raw){if(raw.length>25000)throw Error();const d=JSON.parse(raw);if(d.version!==1||!Array.isArray(d.watch)||d.watch.length>50||!Array.isArray(d.recent)||d.recent.length>20||![...d.watch,...d.recent].every(valid))throw Error();watch=d.watch;recent=d.recent;saved=true;}}
 catch{error='Device storage unavailable or invalid. This session stays in memory.';}
 const minimal=x=>({mint:x.mint,name:clean(x.name),symbol:clean(x.symbol,32),at:count(x.at)?x.at:Date.now()});
 const write=()=>{if(!saved)return;try{storage.setItem(STORAGE_KEY,JSON.stringify({version:1,watch,recent}));}catch{saved=false;error='Could not save on this device. Session only.';}};
 return {
  state:()=>({saved,watch:[...watch],recent:[...recent],error}),
  enable(value){saved=!!value;if(!saved){try{storage?.removeItem(STORAGE_KEY);}catch{error='Device data could not be removed; browser settings may be needed.';}}else if(!storage){saved=false;error='Device storage unavailable.';}write();},
  inspect(x){if(!isMint(x.mint))throw Error('Invalid recent mint');recent=[minimal(x),...recent.filter(r=>r.mint!==x.mint)].slice(0,20);write();},
  toggle(x){if(!isMint(x.mint))throw Error('Invalid watch mint');if(watch.some(r=>r.mint===x.mint))watch=watch.filter(r=>r.mint!==x.mint);else {if(watch.length>=50)throw Error('Watchlist full at 50. Remove one first.');watch=[minimal(x),...watch];}write();},
  clear(){watch=[];recent=[];try{storage?.removeItem(STORAGE_KEY);}catch{error='Local deletion failed.';}saved=false;}
 };
}
