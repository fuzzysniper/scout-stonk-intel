import {existsSync,renameSync} from 'node:fs';
import {open} from '../pilot/experiments/creator-fees/radar-worker/journal.mjs';
// Each checkpoint retains the trailing week, including every outstanding 48h window.
if(existsSync('state/radar.sqlite')){
 const db=open('state/resumed.sqlite'),cutoff=Date.now()-7*86400000;
 db.exec("ATTACH 'state/radar.sqlite' AS old");
 if(db.prepare('PRAGMA old.quick_check').get().quick_check!=='ok') throw Error('Invalid snapshot');
 db.exec('BEGIN');
 for(const [table,col] of [['scans','at'],['entries','scan'],['audits','at']]){
  db.prepare('INSERT INTO main.'+table+' SELECT * FROM old.'+table+' WHERE '+col+' >= ? ORDER BY rowid').run(cutoff);
 }
 db.exec('INSERT INTO main.outcomes SELECT * FROM old.outcomes WHERE id IN (SELECT id FROM main.entries);COMMIT');
 db.close();renameSync('state/resumed.sqlite','state/radar.sqlite');
}
