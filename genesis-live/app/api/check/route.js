import {submit} from '../../../runs.mjs';
import {json,field} from '../../../gate.mjs';
import {observe,point,validMint} from '../../../adapter.mjs';

export const runtime='nodejs';
export const maxDuration=25;
export async function POST(req){
  let mint;
  try {mint=await field(req,'mint');}catch{return json({error:'Access denied'},403);}
  if(!validMint(mint))return json({error:'Invalid mint'},400);
  try{
    const acceptedAt=Date.now();
    const initial=point(await observe(mint),'initial');
    return json(await submit(acceptedAt,initial));
  }catch{return json({error:'Tracking admission unavailable'},503);}
}
