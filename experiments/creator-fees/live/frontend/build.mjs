import {readFileSync,writeFileSync} from 'node:fs';
import {EXAMPLES} from './fixtures.mjs';
import {SHEEP} from './receipt.mjs';
const read=name=>readFileSync(new URL(name,import.meta.url),'utf8');
const strip=text=>text.replace(/^import .*;\n/gm,'').replace(/^export /gm,'');
export function bundle(mode){
 if(!['service','preview','synthetic-service-test'].includes(mode))throw Error('Unknown build mode');
 const scripts=['model.mjs','fixtures.mjs','receipt.mjs','view.mjs','controller.mjs'].map(n=>strip(read(n))).join('\n');
 const logo='<svg viewBox="0 0 64 64" aria-hidden="true"><path d="'+SHEEP+'"/></svg>';
 return read('template.html').replace('/* STYLE */',()=>read('styles.css')).replace('/* CONNECT */',()=>mode==='preview'?"'none'":"'self'")
  .replace('/* LOGO */',()=>logo).replace('/* OPTIONS */',()=>EXAMPLES.map(([id,label])=>'<option value="'+id+'">'+label+'</option>').join(''))
  .replace('/* SCRIPT */',()=>"const PAGE_MODE="+JSON.stringify(mode)+";\n"+scripts);
}
for(const [path,mode] of [['../index.html','service'],['preview.html','preview'],['service-test.html','synthetic-service-test']]){
 const output=bundle(mode),url=new URL(path,import.meta.url);
 if(process.argv.includes('--check')){if(readFileSync(url,'utf8')!==output)throw Error('Bundled artifact differs: '+path);}
 else writeFileSync(url,output);
}
console.log('Frontend bundles '+(process.argv.includes('--check')?'match':'written')+'. No provider calls.');
