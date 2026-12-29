import {readFileSync} from 'node:fs';
import {checkServerIdentity} from 'node:tls';
import {StrictRadarClient,strictBindingEstablished} from './native-tls.mjs';
import {need,hash,manifest} from './contract.mjs';
const pins=JSON.parse(readFileSync(new URL('./function-pins.json',import.meta.url),'utf8'));
export function configuration(dsn,policy,ca,role){
 need(['writer','reader','stopper'].includes(role));const m=manifest(policy),u=new URL(dsn);
 need(['postgres:','postgresql:'].includes(u.protocol)&&u.hostname===m.host&&u.pathname==='/scout_radar'&&(!u.port||u.port==='5432')&&!u.hash);
 need(u.searchParams.get('sslmode')==='verify-full'&&u.searchParams.get('channel_binding')==='require'&&[...u.searchParams].length===2);
 need(decodeURIComponent(u.username)==='scout_radar_'+role+'_login'&&u.password&&typeof ca==='string'&&ca.includes('BEGIN CERTIFICATE'));
 return {host:m.host,port:5432,database:'scout_radar',user:decodeURIComponent(u.username),password:decodeURIComponent(u.password),
  ssl:{ca,servername:m.host,rejectUnauthorized:true,minVersion:'TLSv1.2',checkServerIdentity},enableChannelBinding:true,
  connectionTimeoutMillis:1000,statement_timeout:2000,query_timeout:2500,application_name:'scout-radar-v2',options:'-c search_path=pg_catalog'};
}
export async function attest(c,role,m,physical=true){
 const r=await c.query(`SELECT current_database() db,current_user login,session_user=current_user direct,
 current_setting('synchronous_commit')='on' AND NOT pg_is_in_recovery() primary_ok,
 EXISTS(SELECT 1 FROM pg_roles WHERE rolname=current_user AND rolcanlogin AND NOT(rolsuper OR rolcreaterole OR rolcreatedb OR rolreplication OR rolbypassrls)) restricted,
 has_database_privilege(current_user,current_database(),'CREATE,TEMP') db_create,
 EXISTS(SELECT 1 FROM pg_roles WHERE rolname NOT IN(current_user,$1) AND pg_has_role(current_user,oid,'MEMBER')) other_members,
 (SELECT coalesce(bool_or(has_table_privilege(current_user,c.oid,'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,TRIGGER,REFERENCES')),false) FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='scout_radar_v2' AND c.relkind='r') table_access,
 (SELECT jsonb_object_agg(p.proname,jsonb_build_object('sha',encode(sha256(convert_to(p.prosrc,'UTF8')),'hex'),'owner',pg_get_userbyid(p.proowner),'definer',p.prosecdef,'config',p.proconfig,'allowed',has_function_privilege(current_user,p.oid,'EXECUTE'))) FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname='scout_radar_v2') functions`,['scout_radar_'+role]);
 const x=r.rows[0];need(x.db==='scout_radar'&&x.login==='scout_radar_'+role+'_login'&&x.direct&&x.primary_ok&&x.restricted&&!x.db_create&&!x.other_members&&!x.table_access,'ROLE_HOLD');
 need(Object.keys(x.functions).sort().join()===Object.keys(pins).sort().join(),'FUNCTION_HOLD');
 for(const [name,sha] of Object.entries(pins)){const f=x.functions[name];need(f.sha===sha&&f.owner==='scout_radar_owner'&&f.definer===(name!=='immutable')&&JSON.stringify(f.config)==='["search_path=pg_catalog"]'&&f.allowed===(role==='writer'?['step','read_view'].includes(name):name===(role==='reader'?'read_view':'stop')),'FUNCTION_HOLD')}
 if(physical){const d=m.durability;const q=await c.query(`SELECT current_setting('fsync')='off' AND current_setting('full_page_writes')='off' AND current_setting('synchronous_standby_names')='walproposer'
 AND current_setting('neon.project_id',true)=$1 AND current_setting('neon.branch_id',true)=$2 AND current_setting('neon.tenant_id',true)=$3 AND current_setting('neon.timeline_id',true)=$4
 AND (SELECT count(*)=4 FROM pg_settings WHERE name IN('neon.project_id','neon.branch_id','neon.tenant_id','neon.timeline_id') AND context='postmaster') ok`,[d.project,d.branch,d.tenant,d.timeline]);need(q.rows[0].ok===true,'DURABILITY_HOLD')}
}
// Injection is for isolated tests; hosted constructor below never accepts a weaker TLS proof.
export function storeFromClient({open,role,policy,runtime={},verify}){
 const binding=hash(policy);
 async function call(sql,args){let c;try{c=await open();await verify(c);const r=await c.query(sql,args);need(r.rows.length===1);return structuredClone(r.rows[0].result)}catch{throw Error('RADAR_DATABASE_UNAVAILABLE')}finally{if(c){let timer;try{await Promise.race([c.end(),new Promise(resolve=>{timer=setTimeout(()=>{c.connection?.stream?.destroy();resolve()},250)})])}catch{c.connection?.stream?.destroy()}finally{clearTimeout(timer)}}}}
 return Object.freeze({step:(op,input)=>{need(role==='writer');return call('SELECT scout_radar_v2.step($1,$2,$3::jsonb) result',[op,binding,JSON.stringify({...input,...runtime})])},view:()=>{need(role!=='stopper');return call('SELECT scout_radar_v2.read_view() result',[])},stop:()=>{need(role==='stopper');return call('SELECT scout_radar_v2.stop() result',[])}});
}
export function postgresStore({dsn,ca,policy,role,runtime}){const config=configuration(dsn,policy,ca,role);return storeFromClient({policy,role,runtime,open:async()=>{const c=new StrictRadarClient(config);await c.connect();return c},verify:async c=>{need(strictBindingEstablished(c));await attest(c,role,policy)}})}
