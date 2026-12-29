import {parseArgs} from 'node:util';
import {existsSync,readFileSync} from 'node:fs';
import {open,ingest,observe,follow,report,importPilot} from './journal.mjs';
import {scan,quotes} from '../private-preview/api/radar.js';

const {values:o,positionals:args}=parseArgs({allowPositionals:true,options:{
 db:{type:'string'},file:{type:'string'},live:{type:'boolean'},detail:{type:'boolean'}
}});
const [cmd]=args;
if(args.length!==1||!['once','follow','ingest','import','report'].includes(cmd)||!o.db||
  ['once','follow'].includes(cmd)!==!!o.live||['ingest','import'].includes(cmd)!==!!o.file){
 throw Error('Use once|follow --live, ingest|import --file FILE, or report [--detail]. All require --db PATH.');
}
if(['report','follow'].includes(cmd)&&!existsSync(o.db))throw Error('Missing local database');
process.umask(0o077);
const db=open(o.db);
try{
 let result;
 if(cmd==='report')result=report(db,Date.now(),o.detail);
 if(cmd==='import')result=importPilot(db,JSON.parse(readFileSync(o.file,'utf8')));
 if(cmd==='ingest')result=ingest(db,JSON.parse(readFileSync(o.file,'utf8')));
 if(cmd==='once'||cmd==='follow'){
  result={follow:await follow(db,quotes)};
  if(cmd==='once'){
   try{result.scan=ingest(db,await scan({includeRows:true}))}
   catch(e){observe(db,[],Date.now(),{scanFailed:true});throw e}
  }
 }
 console.log(JSON.stringify(result,null,2));
}finally{db.close()}
