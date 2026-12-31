import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {validate,RULE_HASH} from '../../radar-ops/new-pairs/contract.mjs';
import {StrictTrackingClient,plusEstablished,databaseConfig} from './native.mjs';
import {need} from './crypto.mjs';
export const publicSchema=readFileSync(new URL('./public-schema.sql',import.meta.url),'utf8');
const hashes=Object.fromEntries([...publicSchema.matchAll(/CREATE FUNCTION scout_discovery\.(\w+)\([^]*?AS \$fn\$([^]*?)\$fn\$;/g)].map(m=>[m[1],createHash('sha256').update(m[2]).digest('hex')]));
export function publicReport(r){
 need(r&&r.version==='new-pairs/1'&&r.ruleHash===RULE_HASH&&r.mode==='public-research'&&Array.isArray(r.rows)&&r.rows.length<=5000);
 for(const x of r.rows){need(x?.ruleVersion==='new-pairs/1'&&x.ruleHash===RULE_HASH&&x.mint===x.row?.mint);validate(x.row,x.at,'public-research');}
 // This input is produced by the separate public journal, never a browser body or private port.
 need(!/"(?:owner|ownerSubject|requestId|observationId|sealed|quickMint)"\s*:/.test(JSON.stringify(r)),'private_public_boundary');return r;
}
/** Same verified native TLS constructor as privateStore; distinct roles and database grants.
 * open() must establish StrictTrackingClient + PLUS; verify() pins host/durability/role below. */
export function publicStore({open,verify,role}){
 need(['reader','writer'].includes(role)&&typeof open==='function'&&typeof verify==='function');
 const execute=async(body)=>{let c;try{c=await open();await verify(c);const v=await c.query(`SELECT current_user login, (SELECT count(*) FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname='scout_discovery') function_count,
 (SELECT jsonb_object_agg(p.proname,jsonb_build_object('hash',encode(sha256(convert_to(p.prosrc,'UTF8')),'hex'),'owner',pg_get_userbyid(p.proowner),'definer',p.prosecdef,'config',p.proconfig,'allowed',has_function_privilege(current_user,p.oid,'EXECUTE'))) FROM pg_proc p JOIN pg_namespace n ON p.pronamespace=n.oid WHERE n.nspname='scout_discovery') functions`);
 const row=v.rows[0];need(Number(row?.function_count)===2&&row?.login==='scout_discovery_'+role+'_login'&&Object.keys(row.functions??{}).sort().join()==='latest,publish');
 for(const [name,hash] of Object.entries(hashes)){const f=row.functions[name];need(f.hash===hash&&f.owner==='scout_discovery_owner'&&f.definer&&JSON.stringify(f.config)==='["search_path=pg_catalog"]'&&f.allowed===(name===(role==='reader'?'latest':'publish')));}
 const result=role==='reader'?await c.query('SELECT scout_discovery.latest() result'):await c.query('SELECT scout_discovery.publish($1::jsonb) result',[JSON.stringify(publicReport(body))]);
 return result.rows[0]?.result;
 }catch{throw Error('public_store_unavailable');}finally{if(c)await c.end().catch(()=>{});}};
 return Object.freeze(role==='reader'?{read:async()=>publicReport(await execute())}:{publish:execute});
}

export function nativePublicStore({dsn,pins,role,ca,verifyDurability}){
 need(typeof verifyDurability==='function');const config=databaseConfig(dsn,pins,role,ca,'discovery');
 return publicStore({role,open:async()=>{const c=new StrictTrackingClient(config);await c.connect();return c;},verify:async c=>{
 need(plusEstablished(c));const r=await c.query(`SELECT current_database() db,session_user=current_user direct,
 NOT pg_is_in_recovery() AND current_setting('synchronous_commit')='on' healthy,
 has_database_privilege(current_user,current_database(),'CREATE,TEMP') db_create,
 (SELECT NOT(rolsuper OR rolcreaterole OR rolcreatedb OR rolreplication OR rolbypassrls) AND rolcanlogin FROM pg_roles WHERE rolname=current_user) restricted,
 EXISTS(SELECT 1 FROM pg_roles WHERE rolname NOT IN(current_user,$1) AND pg_has_role(current_user,oid,'MEMBER')) extra_roles,
 EXISTS(SELECT 1 FROM pg_class t JOIN pg_namespace n ON n.oid=t.relnamespace WHERE n.nspname IN('scout_discovery','scout_tracking') AND t.relkind='r' AND has_table_privilege(current_user,t.oid,'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,TRIGGER,REFERENCES')) table_access`,['scout_discovery_'+role]);
 const x=r.rows[0];need(x.db===pins.database&&x.direct&&x.healthy&&!x.db_create&&x.restricted&&!x.extra_roles&&!x.table_access&&await verifyDurability(c,pins)===true);
 }});
}
