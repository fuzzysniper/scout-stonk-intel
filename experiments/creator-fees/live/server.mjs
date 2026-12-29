import {createServer} from 'node:http';
import {readFileSync} from 'node:fs';
import {lookup} from './lookup.mjs';
import {isMint} from '../contract.mjs';
const page=readFileSync(new URL('index.html',import.meta.url));
let busy=false,next=0;
createServer(async(req,res)=>{
 res.setHeader('Cache-Control','no-store');
 res.setHeader('Referrer-Policy','no-referrer');
 res.setHeader('Content-Security-Policy',"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'");
 const end=(code,msg)=>{res.writeHead(code,{'Content-Type':'application/json'});res.end(JSON.stringify(msg))};
 if(!['localhost:8787','127.0.0.1:8787'].includes(req.headers.host)||req.method!=='GET')return end(403,{});
 if(req.url==='/'){res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});return res.end(page)}
 if(!req.url.startsWith('/lookup/')||req.headers['x-scout']!=='inspect')return end(404,{});
 const mint=req.url.slice(8);
 if(!isMint(mint))return end(400,{error:'Enter a valid Solana mint.'});
 if(busy||Date.now()<next)return end(429,{error:'Please wait a few seconds before checking again.'});
 busy=true;next=Date.now()+5000;
 try{end(200,await lookup(mint))}catch{end(422,{error:'No verified result. Check the mint or retry later. Only active Pump V2 fee splits are supported.'})}finally{busy=false}
}).listen(8787,'127.0.0.1',()=>console.log('SCOUT on http://127.0.0.1:8787'));
