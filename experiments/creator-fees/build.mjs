import {readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {scenarios} from './fixtures.mjs';
const root=fileURLToPath(new URL('.',import.meta.url));
const read=name=>readFileSync(root+name,'utf8');
const strip=s=>s.replace(/^import .*;\n/gm,'').replace(/^export /gm,'');
const script=['contract.mjs','fixtures.mjs','view.mjs','app.mjs'].map(name=>strip(read(name))).join('\n');
const options=scenarios.map(s=>'<option value="'+s.id+'">'+s.label.replace(/&/g,'&amp;').replace(/</g,'&lt;')+'</option>').join('');
const output=read('shell.html').replace('/* STYLE */',()=>read('style.css')).replace('/* OPTIONS */',()=>options).replace('/* SCRIPT */',()=>script);
if(process.argv.includes('--check')){
 if(output!==read('standalone.html'))throw Error('Standalone artifact drift');
 console.log('Standalone artifact matches source.');
}else writeFileSync(root+'standalone.html',output);
