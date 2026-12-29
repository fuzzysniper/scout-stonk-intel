import {api,configuration} from './http.mjs';
export default async function handler(req,res){
 const config=configuration(process.env),host=req.headers.host;
 if(!config||typeof host!=='string'||!(host===process.env.VERCEL_URL||config.policy.ingressHosts.includes(host))){res.writeHead(503,{'cache-control':'no-store'});res.end('{"state":"inactive"}');return}
 // Request ingress remains distinct from native immutable execution identity passed to PostgreSQL.
 try{const result=await api()(new Request('https://'+host+req.url,{method:req.method,headers:req.headers}));
 res.writeHead(result.status,Object.fromEntries(result.headers));res.end(await result.text());}
 catch{res.writeHead(503,{'cache-control':'no-store'});res.end('{"state":"unavailable"}');}
}
