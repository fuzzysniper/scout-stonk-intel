import {getWritable,sleep} from 'workflow';
import {checkpoints} from '../schedule.mjs';
import {checkpoint} from '../adapter.mjs';

async function record(acceptedAt,initial,spec){
  'use step';
  const [horizon,seconds,grace]=spec;
  const due=acceptedAt+1000*seconds;
  const point=horizon==='initial'?initial:await checkpoint(initial,horizon,due,due+1000*grace);
  const writer=getWritable().getWriter();
  try { await writer.write({acceptedAt,point}); }
  finally { writer.releaseLock(); }
}
async function finish(){
  'use step';
  await getWritable().close();
}
export async function track(acceptedAt,initial){
  'use workflow';
  await record(acceptedAt,initial,['initial',0,0]);
  for(const spec of checkpoints){
    const due=acceptedAt+1000*spec[1];
    if(Date.now()<due) await sleep(new Date(due));
    await record(acceptedAt,initial,spec);
  }
  await finish();
}
