import {report} from '../../radar-ops/new-pairs/report.mjs';
import {collectOnce} from '../../radar-ops/new-pairs/collector.mjs';
import {need} from './crypto.mjs';
/** The existing public worker can call this; it cannot ingest private checks or use private stores. */
export async function publicRadarTick({journal,publish,runId,enabled=false,source,clock=Date.now,pause}){
 if(!enabled)return {status:'inactive'};
 const mode=journal.prepare('SELECT mode FROM config').get().mode;need(mode==='public-research','public_lane_only');
 const result=await collectOnce(journal,{enabled:true,runId,source,clock,pause});
 const snapshot=report(journal,clock());await publish(snapshot);return {status:result.state,sourceGo:false};
}
