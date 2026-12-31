import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
const [reportPath,port='4189']=process.argv.slice(2);
if(!reportPath||!/^\d{4,5}$/.test(port))throw Error('server.mjs REPORT.json [PORT]');
const paths={'/new-pairs':['screen.html','text/html'],'/screen.mjs':['screen.mjs','text/javascript'],'/screen.css':['screen.css','text/css']};
createServer(async(req,res)=>{
  res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('Content-Security-Policy',"default-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'");
  if(req.method!=='GET'||req.headers.host!==`127.0.0.1:${port}`){res.writeHead(403);return res.end();}
  try{
    if(req.url==='/report.json'){
      const raw=await readFile(reportPath);if(raw.length>4_000_000)throw Error('report size');
      res.setHeader('Content-Type','application/json');res.end(raw);return;
    }
    if(!paths[req.url]){res.writeHead(404);return res.end();}
    const [file,mime]=paths[req.url];res.setHeader('Content-Type',mime);res.end(await readFile(fileURLToPath(new URL('./ui/'+file,import.meta.url))));
  }catch{res.writeHead(503);res.end('Report unavailable');}
}).listen(Number(port),'127.0.0.1',()=>console.log(`Read-only NEW PAIRS screen on loopback port ${port}; no source calls`));
