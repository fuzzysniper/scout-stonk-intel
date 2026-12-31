import {writeFileSync} from 'node:fs';
import {open,stop} from './journal.mjs';
import {report} from './report.mjs';
import {demo,T} from './fixtures.mjs';
import {collectOnce} from './collector.mjs';
const [command,path,...args]=process.argv.slice(2);
if(!['demo','init','report','once','stop'].includes(command)||!path)throw Error('Use demo OUT.json | init DB ID | report DB OUT.json | once DB --public-research-once RUN-ID | stop DB');
if(command==='demo'){
  const db=demo();writeFileSync(path,JSON.stringify(report(db,T+86460001),null,2));db.close();
}else{
  const db=open(path,command==='init'?{id:args[0],mode:'public-research'}:{});
  try{
    if(command==='report')writeFileSync(args[0],JSON.stringify(report(db),null,2));
    if(command==='stop')stop(db,Date.now(),'explicit operator STOP');
    if(command==='once'){
      if(args[0]!=='--public-research-once')throw Error('default OFF; explicit finite public research flag required');
      console.log(JSON.stringify(await collectOnce(db,{enabled:true,runId:args[1]})));
    }
  }finally{db.close();}
}
