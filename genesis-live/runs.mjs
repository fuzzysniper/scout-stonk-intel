import {getRun,start} from 'workflow/api';
import {createHash} from 'node:crypto';
import {track} from './workflows/track.js';

export const validId=id=>/^wrun_[A-Za-z0-9]{26}$/.test(id);
export async function inspect(id){
  const run=getRun(id);
  const status=await run.status;
  const stream=run.getReadable();
  const last=await stream.getTailIndex();
  if(last<0)return null;
  const reader=stream.getReader();
  const points=new Map();
  let acceptedAt;
  let handle;
  const timeout=new Promise((_,reject)=>{handle=setTimeout(()=>reject(Error('read_timeout')),3000);});
  try{
    for(let i=0;i<=Math.min(last,30);i++){
      const {done,value}=await Promise.race([reader.read(),timeout]);
      if(done)break;
      acceptedAt??=value.acceptedAt;
      if(acceptedAt!==value.acceptedAt)throw Error('invalid_run');
      if(!points.has(value.point.horizon))points.set(value.point.horizon,value.point);
    }
  } finally {
    clearTimeout(handle);
    reader.cancel().catch(()=>{});
  }
  if(!points.has('initial'))return null;
  return {id,status,acceptedAt,points:[...points.values()]};
}
export async function submit(acceptedAt,initial){
  const digest=createHash('sha256').update(JSON.stringify([initial.mint,initial.stage,initial.pool])).digest('hex');
  const hook={token:'genesis-v1-'+digest};
  try{
    const run=await start(track,[acceptedAt,initial],{hook});
    return {id:run.runId,acceptedAt,initial};
  }catch(err){
    if(!validId(err?.conflictingRunId))throw err;
    const prior=await inspect(err.conflictingRunId);
    if(!prior||prior.points[0]?.mint!==initial.mint)throw Error('retry');
    return {id:prior.id,acceptedAt:prior.acceptedAt,initial:prior.points[0]};
  }
}
