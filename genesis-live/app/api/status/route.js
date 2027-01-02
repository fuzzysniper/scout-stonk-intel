import {inspect,validId} from '../../../runs.mjs';
import {json,field} from '../../../gate.mjs';

export const runtime='nodejs';
export async function POST(req){
  let id;
  try{id=await field(req,'id');}catch{return json({error:'Access denied'},403);}
  if(!validId(id))return json({error:'Invalid receipt'},400);
  try{
    const result=await inspect(id);
    return result?json(result):json({error:'Pending first sample'},503);
  }catch{return json({error:'Status unavailable'},503);}
}
