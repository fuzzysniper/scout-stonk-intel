import {api} from './http.mjs';
export default async function handler(req,res){
 const host=process.env.VERCEL_URL;
 if(typeof host!=='string'||req.headers.host!==host){res.writeHead(503,{'cache-control':'no-store'});res.end('{"state":"inactive"}');return}
 const result=await api()(new Request('https://'+host+req.url,{method:req.method,headers:req.headers}));
 res.writeHead(result.status,Object.fromEntries(result.headers));res.end(await result.text());
}
