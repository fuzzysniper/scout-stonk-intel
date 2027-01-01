import {checkServerIdentity} from 'node:tls';
import {need} from './crypto.mjs';
/** New isolated role family; the reviewed native TLS + mandatory negotiated PLUS class is unchanged. */
export function genesisDatabaseConfig(dsn,{host,database},role,ca){
 try{
 need(typeof host==='string'&&/^ep-[a-z0-9-]+(?:\.c-\d+)?\.[a-z0-9-]+\.(?:aws|azure)\.neon\.tech$/.test(host)&&!host.split('.')[0].endsWith('-pooler'));
 need(['neondb','scout_radar'].includes(database)&&['ingest','worker','reader','stopper'].includes(role));
 const u=new URL(dsn);need(['postgresql:','postgres:'].includes(u.protocol)&&u.hostname===host&&u.pathname==='/'+database&&(!u.port||u.port==='5432')&&!u.hash);
 need(u.username==='scout_genesis_'+role+'_login'&&u.password&&u.searchParams.size===2&&u.searchParams.get('sslmode')==='verify-full'&&u.searchParams.get('channel_binding')==='require');
 return {host,port:5432,database,trackingDatabase:database,user:u.username,password:decodeURIComponent(u.password),ssl:{...(ca?{ca}:{}),servername:host,rejectUnauthorized:true,minVersion:'TLSv1.2',checkServerIdentity},enableChannelBinding:true,connectionTimeoutMillis:1000,query_timeout:3000,statement_timeout:2000,application_name:'scout-genesis-private',options:'-c search_path=pg_catalog'};
 }catch{throw Error('genesis_database_configuration_hold');}
}
