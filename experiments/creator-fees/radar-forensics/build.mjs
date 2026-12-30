
import {readFileSync,writeFileSync} from 'node:fs';
const publicRoot=new URL('../private-preview/public/scout-forensics/',import.meta.url);
const read=p=>readFileSync(new URL(p,publicRoot),'utf8');
export function bundle(files){
 const ordered=['model.mjs','wallet.mjs','fees.mjs','performance.mjs','client.mjs','local.mjs','view.mjs','fixtures.mjs','relationships.mjs','wave.mjs','watch.mjs','wave-view.mjs','wave-fixtures.mjs','supply.mjs','presentation.mjs','tracking.mjs','intelligence.mjs','b-example.mjs','app.mjs'];
 let code='globalThis.SCOUT_OFFLINE=true;\nconst scoutModules={};\n';
 for(const path of ordered){
  let source=files[path];
  source=source.replace(/^import\s+\{([^}]+)\}\s+from\s+['"]\.\/([^'"]+)['"];?\s*$/gm,(_,names,file)=>'const {'+names+'}=scoutModules['+JSON.stringify(file)+'];');
  const names=[...source.matchAll(/export\s+(?:async\s+)?(?:function|class|const|let)\s+(\w+)/g)].map(m=>m[1]);
  source=source.replace(/\bexport\s+/g,'');
  code+='scoutModules['+JSON.stringify(path)+']=(()=>{\n'+source+'\nreturn {'+names.join(',')+'};\n})();\n';
 }
 return code;
}
const list=['model.mjs','wallet.mjs','fees.mjs','performance.mjs','client.mjs','local.mjs','view.mjs','fixtures.mjs','relationships.mjs','wave.mjs','watch.mjs','wave-view.mjs','wave-fixtures.mjs','supply.mjs','presentation.mjs','tracking.mjs','intelligence.mjs','b-example.mjs','app.mjs'];
const files=Object.fromEntries(list.map(p=>[p,read(p)]));
const template=read('index.template.html').replace('__STYLE__',read('style.css'));
const live=template.replace('__CSP__','').replace('__SCRIPT__','<script type="module" src="./app.mjs"></script>');
const csp="<meta http-equiv=\"Content-Security-Policy\" content=\"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'none'; img-src 'none'; base-uri 'none'; form-action 'none'\">";
const preview=template.replace('__CSP__',csp).replace('__SCRIPT__','<script>'+bundle(files).replaceAll('</script','<\\/script')+'</script>');
writeFileSync(new URL('index.html',publicRoot),live);
writeFileSync(new URL('review.html',import.meta.url),preview);
