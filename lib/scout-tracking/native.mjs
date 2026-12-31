// Strict pg8.23.1 adapter derived from reviewed #314 84fe3a1. Legacy client unchanged.
// Only the separate database-name pin is parameterized; TLS/PLUS fail-closed hooks preserved.
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {TLSSocket,checkServerIdentity} from 'node:tls';
import {need} from './crypto.mjs';
const require=createRequire(import.meta.url),{Client}=require('pg');
const pins={'pg/lib/client.js':'ad6aa93c26b0bf26db1f2ebe74216212790a04c41af5585c63760f9fa8322a32','pg/lib/crypto/sasl.js':'99f1a2607fe2a29f1c4dd1aaf43dec0fc2b5de8755de72b39d3aa8c575bd6a71','pg/lib/connection.js':'f93e914bf408657f2301393489da561a5a464e9c30f4f51b681b18a21a5f1c84'};
const proof=new WeakSet();let checked=false;
const fail=()=>Error('tracking_database_unavailable');
export function tlsVerified(c){const s=c.connection?.stream;return s instanceof TLSSocket&&s.authorized&&s.encrypted&&s.servername===c.trackingHost&&['TLSv1.2','TLSv1.3'].includes(s.getProtocol());}
export class StrictTrackingClient extends Client{
 constructor(config){
  if(!checked){need(require('pg/package.json').version==='8.23.1');for(const [f,h] of Object.entries(pins))need(createHash('sha256').update(readFileSync(require.resolve(f))).digest('hex')===h);checked=true;}
  need(config&&typeof config.host==='string'&&!config.host.split('.')[0].endsWith('-pooler')&&config.database===config.trackingDatabase&&typeof config.database==='string');
  need(config.connection===undefined&&config.stream===undefined&&config.connectionString===undefined&&config.ssl?.rejectUnauthorized===true&&config.ssl.servername===config.host&&config.ssl.checkServerIdentity===checkServerIdentity&&config.enableChannelBinding===true&&config.connectionTimeoutMillis===1000);
  super(config);this.on('error',()=>this.connection?.stream?.destroy());Object.defineProperty(this,'trackingHost',{value:config.host});
 }
 _deny(){this.connection?.stream?.destroy();this._handleErrorWhileConnecting(fail());}
 _handleAuthCleartextPassword(){this._deny();}
 _handleAuthMD5Password(){this._deny();}
 _handleAuthSASL(msg){if(!tlsVerified(this)||!Array.isArray(msg.mechanisms)||!msg.mechanisms.includes('SCRAM-SHA-256-PLUS'))return this._deny();super._handleAuthSASL(msg);}
 _handleAuthSASLFinal(msg){const plus=this.saslSession?.mechanism==='SCRAM-SHA-256-PLUS';super._handleAuthSASLFinal(msg);if(plus&&this.saslSession===null&&tlsVerified(this))proof.add(this);else this._deny();}
 _handleReadyForQuery(msg){if(!proof.has(this)||!tlsVerified(this))return this._deny();super._handleReadyForQuery(msg);}
 connect(callback){const p=(async()=>{try{await super.connect();if(!proof.has(this)||!tlsVerified(this))throw fail();}catch{this.connection?.stream?.destroy();throw fail();}})();if(callback){p.then(()=>callback(null,this),e=>callback(e));return;}return p;}
}
export const plusEstablished=c=>proof.has(c)&&tlsVerified(c);
export function databaseConfig(dsn,{host,database},role,ca,family='tracking'){
 need(typeof host==='string'&&/^ep-[a-z0-9-]+(?:\.c-\d+)?\.[a-z0-9-]+\.(?:aws|azure)\.neon\.tech$/.test(host)&&!host.split('.')[0].endsWith('-pooler'));
 need(['neondb','scout_radar'].includes(database)&&(family==='tracking'?['ingest','worker','reader','stopper']:family==='discovery'?['reader','writer']:[]).includes(role));
 const u=new URL(dsn);need(['postgresql:','postgres:'].includes(u.protocol)&&u.hostname===host&&u.pathname==='/'+database&&(!u.port||u.port==='5432')&&!u.hash);
 need(u.username==='scout_'+family+'_'+role+'_login'&&u.password&&u.searchParams.size===2&&u.searchParams.get('sslmode')==='verify-full'&&u.searchParams.get('channel_binding')==='require');
 return {host,port:5432,database,trackingDatabase:database,user:u.username,password:decodeURIComponent(u.password),
  ssl:{...(ca?{ca}:{}),servername:host,rejectUnauthorized:true,minVersion:'TLSv1.2',checkServerIdentity},enableChannelBinding:true,
  connectionTimeoutMillis:1000,query_timeout:3000,statement_timeout:2000,application_name:'scout-private-tracking',options:'-c search_path=pg_catalog'};
}
