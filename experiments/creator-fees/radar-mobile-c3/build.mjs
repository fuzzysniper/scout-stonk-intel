
import {readFileSync,writeFileSync} from 'node:fs';
const root=new URL('../private-preview/public/scout-mobile-c3/',import.meta.url);
const list=["../scout-forensics/model.mjs","../scout-forensics/view.mjs","../scout-forensics/intelligence.mjs","../scout-forensics/client.mjs","../scout-forensics/wallet.mjs","../scout-forensics/fees.mjs","adapter.mjs","quick-classifier.mjs","quick-adapter.mjs","quick-tracking.mjs","new-pairs-contract.mjs","new-pairs-metrics.mjs","new-pairs-adapter.mjs","tracking-client.mjs","tracking-transport.mjs","tracking-metrics.mjs","tracking-report.mjs","private-session.mjs","genesis-adapter.mjs","private-port.mjs","private-checks.mjs","private-view.mjs","tracking-view.mjs","genesis-client.mjs","genesis-transport.mjs","genesis-bridge.mjs","genesis-model.mjs","genesis-session.mjs","genesis-display.mjs","genesis-view.mjs","genesis-port.mjs","quick-view.mjs","quick-fixtures.mjs","app.mjs"];
export function bundle(files){
 let code='globalThis.SCOUT_OFFLINE=true;\nconst modules={};\n';
 const resolve=(path,relative)=>{const parts=path.split('/');parts.pop();for(const s of relative.split('/')){if(s==='..'){if(parts.length&&parts.at(-1)!=='..')parts.pop();else parts.push('..');}else if(s!=='.')parts.push(s);}return parts.join('/');};
 for(const path of list){
  let source=files[path];
  source=source.replace(/^import\s+\{([^}]+)\}\s+from\s+['"]([^'"]+)['"];?\s*$/gm,(_,names,file)=>'const {'+names+'}=modules['+JSON.stringify(resolve(path,file))+'];');
  const names=[...source.matchAll(/export\s+(?:async\s+)?(?:function|class|const|let)\s+(\w+)/g)].map(m=>m[1]);
  source=source.replace(/\bexport\s+/g,'');
  code+='modules['+JSON.stringify(path)+']=(()=>{\n'+source+'\nreturn {'+names.join(',')+'};\n})();\n';
 }
 return code;
}
const read=p=>readFileSync(new URL(p,root),'utf8');
const files=Object.fromEntries(list.map(p=>[p,read(p)]));
const template=read('index.template.html').replace('__STYLE__',()=>read('style.css'));
const live=template.replace('__CSP__','').replace('__SCRIPT__','<script type="module" src="./app.mjs"></script>');
const csp="<meta http-equiv=\"Content-Security-Policy\" content=\"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'none'; img-src 'none'; base-uri 'none'; form-action 'none'\">";
const offline=template.replace('__CSP__',csp).replace('__SCRIPT__',()=>'<script>'+bundle(files).replaceAll('</script','<\\/script')+'</script>');
writeFileSync(new URL('index.html',root),live);
writeFileSync(new URL('review.html',import.meta.url),offline);
