import {genesisDatabaseConfig} from './native-config.mjs';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {StrictTrackingClient,plusEstablished} from '../scout-tracking/native.mjs';
import {need} from './crypto.mjs';
export const schema=readFileSync(new URL('./schema.sql',import.meta.url),'utf8');
export const bodyPins=Object.fromEntries([...schema.matchAll(/CREATE FUNCTION scout_genesis\.(\w+)\([^]*?AS \$fn\$([^]*?)\$fn\$;/g)].map(m=>[m[1],createHash('sha256').update(m[2]).digest('hex')]));
export async function attest(c,role,database,{physical=true}={}){
 const r=await c.query(`SELECT current_database() db,current_user login,session_user=current_user direct,
 current_setting('synchronous_commit')='on' AND NOT pg_is_in_recovery() healthy,
 has_database_privilege(current_user,current_database(),'CREATE,TEMP') db_create,
 (SELECT NOT(rolsuper OR rolcreaterole OR rolcreatedb OR rolreplication OR rolbypassrls) AND rolcanlogin FROM pg_roles WHERE rolname=current_user) restricted,
 EXISTS(SELECT 1 FROM pg_roles WHERE rolname NOT IN(current_user,$1) AND pg_has_role(current_user,oid,'MEMBER')) extra_roles,
 EXISTS(SELECT 1 FROM pg_class t JOIN pg_namespace n ON n.oid=t.relnamespace WHERE n.nspname='scout_genesis' AND t.relkind='r' AND has_table_privilege(current_user,t.oid,'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,TRIGGER,REFERENCES')) table_access,
 (SELECT count(*) FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname='scout_genesis') function_count,
 (SELECT jsonb_object_agg(p.proname,jsonb_build_object('hash',encode(sha256(convert_to(p.prosrc,'UTF8')),'hex'),'owner',pg_get_userbyid(p.proowner),'definer',p.prosecdef,'config',p.proconfig,'allowed',has_function_privilege(current_user,p.oid,'EXECUTE'))) FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname='scout_genesis') functions`,['scout_genesis_'+role]);
 const x=r.rows[0];need(x?.db===database&&x.login==='scout_genesis_'+role+'_login'&&x.direct&&x.healthy&&!x.db_create&&x.restricted&&!x.extra_roles&&!x.table_access,'genesis_role_hold');
 need(Number(x.function_count)===Object.keys(bodyPins).length&&x.functions&&Object.keys(x.functions).sort().join()===Object.keys(bodyPins).sort().join(),'genesis_function_hold');
 for(const [name,hash] of Object.entries(bodyPins)){const f=x.functions[name];need(f.hash===hash&&f.owner==='scout_genesis_owner'&&f.definer===(name==='step')&&JSON.stringify(f.config)==='["search_path=pg_catalog"]'&&f.allowed===(name==='step'),'genesis_function_hold');}
 if(physical){const p=await c.query("SELECT current_setting('fsync')='on' AND current_setting('full_page_writes')='on' ok");need(p.rows[0]?.ok===true,'genesis_durability_hold');}
}
// Native hosted constructor must provide an independently reviewed physical durability verifier.
// Neon fsync=off is NOT silently accepted; legacy signed durability lanes stay untouched.
export function postgresStore({open,verify,role}){
 need(typeof open==='function'&&typeof verify==='function');
 return Object.freeze({async step(op,input={}){let c;try{c=await open();await verify(c,role);const r=await c.query('SELECT scout_genesis.step($1,$2::jsonb) result',[op,JSON.stringify(input)]);need(r.rows.length===1);return r.rows[0].result;}catch{throw Error('genesis_store_unavailable');}finally{if(c)await c.end().catch(()=>{});}}});
}
export function nativeStore({dsn,pins,role,ca,verifyDurability}){
 need(typeof verifyDurability==='function','genesis_durability_required');const config=genesisDatabaseConfig(dsn,pins,role,ca);
 return postgresStore({role,open:async()=>{const c=new StrictTrackingClient(config);await c.connect();return c;},verify:async c=>{need(plusEstablished(c));await attest(c,role,pins.database,{physical:false});need(await verifyDurability(c,pins)===true,'genesis_durability_hold');}});
}

/** Suitable for conventional synchronous PostgreSQL. Neon requires its separately reviewed
 * exact-host durability admission; this verifier deliberately rejects its fsync=off. */
export async function physicalDurability(c){const r=await c.query("SELECT current_setting('fsync')='on' AND current_setting('full_page_writes')='on' AND current_setting('synchronous_commit')='on' AND NOT pg_is_in_recovery() ok");return r.rows[0]?.ok===true;}
