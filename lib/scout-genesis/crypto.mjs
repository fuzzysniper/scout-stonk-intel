import {createCipheriv,createDecipheriv,createHmac,randomBytes} from 'node:crypto';
export const need=(ok,why='genesis_invalid')=>{if(!ok)throw Error(why);};
export function genesisCodec(key){
 need(Buffer.isBuffer(key)&&key.length===32,'genesis_key_required');
 const master=Buffer.from(key),derive=label=>createHmac('sha256',master).update('scout-genesis-private/1/'+label).digest();
 const encryption=derive('encryption'),index=derive('private-index');
 const aad=(owner,id,kind)=>{need(/^[a-f0-9]{64}$/.test(owner)&&/^[a-f0-9-]{36}$/.test(id)&&/^(input|e[01]\/(initial|event|15s|30s|60s|3m|5m|15m|1h|6h|24h))$/.test(kind));return Buffer.from(JSON.stringify(['scout-genesis-private/1',owner,id,kind]));};
 return Object.freeze({tag:(...parts)=>createHmac('sha256',index).update(JSON.stringify(parts)).digest('hex'),
  seal(owner,id,kind,value){const raw=Buffer.from(JSON.stringify(value));need(raw.length<=48000,'genesis_payload_bound');const iv=randomBytes(12),c=createCipheriv('aes-256-gcm',encryption,iv);c.setAAD(aad(owner,id,kind));return Buffer.concat([iv,c.update(raw),c.final(),c.getAuthTag()]).toString('base64url');},
  open(owner,id,kind,value){try{need(typeof value==='string'&&/^[A-Za-z0-9_-]{38,65000}$/.test(value));const b=Buffer.from(value,'base64url');need(b.toString('base64url')===value&&b.length>=28);const c=createDecipheriv('aes-256-gcm',encryption,b.subarray(0,12));c.setAAD(aad(owner,id,kind));c.setAuthTag(b.subarray(-16));return JSON.parse(Buffer.concat([c.update(b.subarray(12,-16)),c.final()]).toString('utf8'));}catch{throw Error('genesis_ciphertext_unavailable');}}
 });
}
