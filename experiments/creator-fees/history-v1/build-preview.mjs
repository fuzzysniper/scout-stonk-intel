
import {readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const component=read('component.mjs').replace(/\bexport\s+/g,'');
const app=read('preview.mjs').replace('__FIXTURE__',read('tests/synthetic-summary.json'));
const html=read('preview.template.html').replace('__STYLE__',read('preview.css')+'\n'+read('component.css')).replace('__SCRIPT__',component+'\n'+app);
writeFileSync(fileURLToPath(new URL('preview.html',import.meta.url)),html);
