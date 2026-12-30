
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
const root=new URL('../../private-preview/public/scout-forensics/',import.meta.url);
const review=new URL('../review.html',import.meta.url);
createServer(async(req,res)=>{
 try{
  const path=new URL(req.url,'http://127.0.0.1').pathname;
  const file=path==='/review.html'?review:path==='/scout-forensics/'?new URL('index.html',root):
   /^\/scout-forensics\/[a-z-]+\.mjs$/.test(path)?new URL(path.split('/').at(-1),root):null;
  if(!file){res.writeHead(404);res.end('Not served');return;}
  res.setHeader('Content-Type',path.endsWith('.mjs')?'text/javascript':'text/html');
  res.setHeader('Cache-Control','no-store');res.end(await readFile(file));
 }catch{res.writeHead(404);res.end('Unavailable');}
}).listen(4179,'127.0.0.1');
