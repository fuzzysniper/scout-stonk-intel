import assert from 'node:assert/strict';
import {mkdtempSync,readFileSync,chmodSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
import {createServer} from 'node:net';
import {checkServerIdentity} from 'node:tls';
import {setDefaultResultOrder} from 'node:dns';
import {localPostgres} from '../onchain-api/postgres-harness.mjs';
import {StrictTrackingClient} from '../../lib/scout-tracking/native.mjs';
import {schema,attest,postgresStore} from '../../lib/scout-genesis/store.mjs';
export const PASS='SYNTHETIC_GENESIS_ONLY';
export async function fixture(){
 process.env.NODE_ENV='test';setDefaultResultOrder('ipv4first');
 const dir=mkdtempSync(join(tmpdir(),'tracking-only-')),cert=join(dir,'test.crt'),key=join(dir,'test.key');
 execFileSync('openssl',['req','-x509','-newkey','rsa:2048','-nodes','-days','1','-subj','/CN=localhost','-addext','subjectAltName=DNS:localhost','-keyout',key,'-out',cert],{stdio:'ignore',timeout:15000});chmodSync(key,0o600);
 const probe=createServer();await new Promise(r=>probe.listen(0,'127.0.0.1',r));const port=probe.address().port;await new Promise(r=>probe.close(r));
 const db=await localPostgres({tls:{port,cert,key}}),ca=readFileSync(cert,'utf8');
 const config=role=>({host:'localhost',port,database:'postgres',trackingDatabase:'postgres',user:'scout_genesis_'+role+'_login',password:PASS,ssl:{ca,servername:'localhost',rejectUnauthorized:true,minVersion:'TLSv1.2',checkServerIdentity},enableChannelBinding:true,connectionTimeoutMillis:1000,query_timeout:3000,statement_timeout:2000});
 const open=async(role,change={})=>{const c=new StrictTrackingClient({...config(role),...change});c.on('error',()=>{});await c.connect();return c;};
 try{
  assert.match((await db.owner.query('SHOW server_version')).rows[0].server_version,/^18\./);
  await db.owner.query(`CREATE ROLE genesis_installer LOGIN CREATEROLE PASSWORD '${PASS}';GRANT CREATE ON DATABASE postgres TO genesis_installer;REVOKE TEMP ON DATABASE postgres FROM PUBLIC`);
  const installer=db.pool('genesis_installer',PASS);assert.equal((await installer.query('SELECT rolsuper FROM pg_roles WHERE rolname=current_user')).rows[0].rolsuper,false);
  await installer.query(schema);
  for(const role of ['ingest','worker','reader','stopper'])await db.owner.query(`CREATE ROLE scout_genesis_${role}_login LOGIN PASSWORD '${PASS}';GRANT scout_genesis_${role} TO scout_genesis_${role}_login`);

  const stores=Object.fromEntries(['ingest','worker','reader','stopper'].map(role=>[role,postgresStore({role,open:()=>open(role),verify:c=>attest(c,role,'postgres')})]));
  return {db,stores,open,config,ca,port,close:async()=>{await db.close();rmSync(dir,{recursive:true,force:true});}};
 }catch(e){await db.close();rmSync(dir,{recursive:true,force:true});throw e;}
}
