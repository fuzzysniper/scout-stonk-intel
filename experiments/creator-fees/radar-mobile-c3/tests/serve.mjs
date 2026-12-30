
import {createServer} from 'node:http';import {readFile} from 'node:fs/promises';
const publicRoot=new URL('../../private-preview/public/',import.meta.url);
createServer(async(req,res)=>{try{
 const path=new URL(req.url,'http://127.0.0.1').pathname;
 const file=path==='/review.html'?new URL('../review.html',import.meta.url):path==='/before.html'?new URL('../../radar-forensics/review.html',import.meta.url):/^\/(scout-mobile-c3|scout-forensics)\/(?:[a-z-]+\.mjs)?$/.test(path)?new URL(path.slice(1)+(path.endsWith('/')?'index.html':''),publicRoot):null;
 if(!file){res.writeHead(404);res.end('Not served');return;}
 res.setHeader('Content-Type',path.endsWith('.mjs')?'text/javascript':'text/html');res.setHeader('Cache-Control','no-store');res.end(await readFile(file));
}catch{res.writeHead(404);res.end('Unavailable');}}).listen(4180,'127.0.0.1');
