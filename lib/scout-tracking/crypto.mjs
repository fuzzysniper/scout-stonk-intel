import {createCipheriv,createDecipheriv,createHmac,randomBytes} from 'node:crypto';
export const need=(ok,why='tracking_invalid')=>{if(!ok)throw Error(why);};
export function privateCodec(key){
 need(Buffer.isBuffer(key)&&key.length===32,'tracking_key_required');
 const master=Buffer.from(key),derive=label=>createHmac('sha256',master).update('scout-private-tracking/1/'+label).digest();
 const encryption=derive('encryption'),index=derive('private-index');
 const aad=(owner,id,kind)=>{need(/^[a-f0-9]{64}$/.test(owner)&&/^[a-f0-9-]{36}$/.test(id)&&/^(input|decision|baseline|1m|5m|15m|1h|6h|24h)$/.test(kind));return Buffer.from(JSON.stringify(['scout-private-tracking/1',owner,id,kind]));};
 return Object.freeze({tag:(...parts)=>createHmac('sha256',index).update(JSON.stringify(parts)).digest('hex'),
  seal(owner,id,kind,value){const raw=Buffer.from(JSON.stringify(value));need(raw.length<=48000,'tracking_payload_bound');const iv=randomBytes(12),c=createCipheriv('aes-256-gcm',encryption,iv);c.setAAD(aad(owner,id,kind));return Buffer.concat([iv,c.update(raw),c.final(),c.getAuthTag()]).toString('base64url');},
  open(owner,id,kind,value){try{need(typeof value==='string'&&/^[A-Za-z0-9_-]{38,65000}$/.test(value));const b=Buffer.from(value,'base64url');need(b.toString('base64url')===value&&b.length>=28);const c=createDecipheriv('aes-256-gcm',encryption,b.subarray(0,12));c.setAAD(aad(owner,id,kind));c.setAuthTag(b.subarray(-16));return JSON.parse(Buffer.concat([c.update(b.subarray(12,-16)),c.final()]).toString('utf8'));}catch{throw Error('tracking_ciphertext_unavailable');}}
 });
}
