// Fresh synthetic PG18 cluster, inside an OS network namespace with only loopback.
import '../../../../../tests/native-postgres/namespace-only.mjs';
import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import {randomBytes} from 'node:crypto';import {execFileSync} from 'node:child_process';import net from 'node:net';import dns from 'node:dns';import {Client} from 'pg';
import {StrictRadarClient} from '../native-tls.mjs';
dns.setDefaultResultOrder('ipv4first');
export async function fixture(){
 if(process.env.NODE_ENV!=='test'||process.getuid()===0)throw Error('fresh_nonroot_test_only');
 const bin=process.env.SCOUT_TEST_PG_BIN,share=process.env.SCOUT_TEST_PG_SHARE;if(!path.isAbsolute(bin??'')||!path.isAbsolute(share??''))throw Error('pg18_paths_required');
 const tool=(name,args)=>execFileSync(path.join(bin,name),args,{encoding:'utf8',timeout:30000,env:{PATH:'/usr/bin:/bin',LANG:'C'},stdio:['ignore','pipe','pipe']});
 if(tool('postgres',['--version']).trim()!=='postgres (PostgreSQL) 18.6')throw Error('exact_pg18_required');
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'radar-pg18-')),data=path.join(dir,'data'),cert=path.join(dir,'cert'),key=path.join(dir,'key');fs.chmodSync(dir,0o700);
 execFileSync('openssl',['req','-x509','-newkey','rsa:2048','-nodes','-days','1','-subj','/CN=localhost','-addext','subjectAltName=DNS:localhost','-keyout',key,'-out',cert],{stdio:'ignore'});fs.chmodSync(key,0o600);
 const server=net.createServer();await new Promise(r=>server.listen(0,'127.0.0.1',r));const port=server.address().port;await new Promise(r=>server.close(r));
 const password=randomBytes(32).toString('hex'),ca=fs.readFileSync(cert,'utf8');let running=false;
 const config=user=>({host:'localhost',port,database:'scout_radar',user,password,connectionTimeoutMillis:1000,query_timeout:2500,statement_timeout:2000,ssl:{ca,servername:'localhost',rejectUnauthorized:true,minVersion:'TLSv1.2'},enableChannelBinding:true});
 const open=async(user='synthetic_super',database='scout_radar',strict=false)=>{const c=strict?new StrictRadarClient(config(user)):new Client({...config(user),host:dir,database,ssl:false});c.on('error',()=>{});await c.connect();const query=c.query.bind(c);c.query=async(...args)=>{try{return await query(...args)}catch(e){console.log(JSON.stringify({syntheticDatabaseError:true,code:/^[A-Z0-9]{5}$/.test(e.code??'')?e.code:'unknown',condition:/not assigned yet/.test(e.message)?'unassigned_record':/permission denied/.test(e.message)?'permission_denied':/syntax error/.test(e.message)?'syntax_error':/already installed/.test(e.message)?'reinstall_denied':'other',position:/^\d+$/.test(e.position??'')?e.position:null}));throw e}};return c};
 const start=()=>{tool('pg_ctl',['-D',data,'-l',path.join(dir,'server.log'),'-o',`-k ${dir} -h 127.0.0.1 -p ${port} -c shared_buffers=16MB -c max_connections=40 -c fsync=on -c synchronous_commit=on -c ssl=on -c ssl_cert_file=${cert} -c ssl_key_file=${key}`,'-w','start']);running=true};
 const stop=()=>{if(running){tool('pg_ctl',['-D',data,'-m','immediate','-w','stop']);running=false}};
 try{
  tool('initdb',['-D',data,'-L',share,'-U','synthetic_super','--auth=reject','--no-locale','-E','UTF8']);
  fs.writeFileSync(path.join(data,'pg_hba.conf'),'local all synthetic_super trust\nlocal all all scram-sha-256\nhostssl all all 127.0.0.1/32 scram-sha-256\nhost all all 0.0.0.0/0 reject\nhost all all ::/0 reject\n');start();
  const c=await open('synthetic_super','postgres');
  await c.query(`CREATE ROLE radar_installer LOGIN CREATEROLE NOSUPERUSER NOCREATEDB PASSWORD '${password}'`);await c.query('CREATE DATABASE scout_radar OWNER radar_installer');await c.end();
  const installer=await open('radar_installer');
  await installer.query(fs.readFileSync(new URL('../schema.sql',import.meta.url),'utf8'));await installer.end();
  const admin=await open();for(const role of ['writer','reader','stopper'])await admin.query(`CREATE ROLE scout_radar_${role}_login LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS PASSWORD '${password}';GRANT scout_radar_${role} TO scout_radar_${role}_login`);await admin.end();
  console.log(JSON.stringify({fixture:'synthetic fresh PG18.6',installer:'non-superuser CREATEROLE database owner',network:'loopback-only OS namespace',activate:false}));
  return {open,config,start,stop,async query(sql,args){const c=await open();try{return await c.query(sql,args)}finally{await c.end()}},close(){stop();fs.rmSync(dir,{recursive:true,force:true})}};
 }catch(e){stop();fs.rmSync(dir,{recursive:true,force:true});throw e}
}
