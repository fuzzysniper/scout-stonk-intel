import {backup} from 'node:sqlite';
import {readFile,writeFile,rename,copyFile,access} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {check,digest} from './contract.mjs';
import {integrity,open} from './journal.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex');
export async function checkpoint(db,path,provenance){
  check(provenance&&/^[a-f0-9]{40}$/.test(provenance.sha)&&/^\d+$/.test(provenance.runId)&&provenance.workflow==='new-pairs-reviewed-collector'&&provenance.branch==='main','checkpoint provenance');
  const tmp=path+'.partial';
  // SQLite backup API, not a potentially incomplete live file copy. Unique destination per job.
  try{await access(path);throw Error('checkpoint exists');}catch(e){if(e.code!=='ENOENT')throw e;}
  await backup(db,tmp);
  const snapshot=open(tmp);let content;try{content=integrity(snapshot);}finally{snapshot.close();}
  const manifest={version:'new-pairs-checkpoint/1',...content,fileHash:sha(await readFile(tmp)),provenance};
  await rename(tmp,path);await writeFile(path+'.json',JSON.stringify(manifest,null,2),{flag:'wx'});
  return {manifest,anchor:{manifestHash:digest(manifest),id:content.id,sequence:content.sequence}};
}
export async function restore(path,target,{anchor,verifyProvenance}={}){
  check(anchor&&/^[a-f0-9]{64}$/.test(anchor.manifestHash)&&typeof verifyProvenance==='function','independent current anchor and authenticated run verification required');
  const manifest=JSON.parse(await readFile(path+'.json','utf8'));
  check(digest(manifest)===anchor.manifestHash&&manifest.id===anchor.id&&manifest.sequence===anchor.sequence,'stale or conflicting checkpoint');
  check(await verifyProvenance(manifest.provenance)===true,'untrusted workflow/run/ref');
  check(sha(await readFile(path))===manifest.fileHash,'file hash');
  const db=open(path);try{const actual=integrity(db);check(actual.contentHash===manifest.contentHash&&actual.sequence===manifest.sequence&&actual.id===manifest.id,'content identity');}finally{db.close();}
  await copyFile(path,target,1); // COPYFILE_EXCL: never overwrite a current journal.
  return {restored:true,sourceGo:false,activate:false};
}
