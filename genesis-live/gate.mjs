export function json(data,status=200){
  return Response.json(data,{status,headers:{'Cache-Control':'private, no-store','X-Robots-Tag':'noindex'}});
}
export async function field(req,key){
  const host=req.headers.get('host');
  const local=!process.env.VERCEL && /^127\.0\.0\.1:\d+$/.test(host);
  const preview=process.env.VERCEL_ENV==='preview'&&process.env.VERCEL==='1'&&
    process.env.GENESIS_TRACKING==='private-pilot'&&host===process.env.VERCEL_URL;
  if(!(local||preview) || req.headers.get('origin')!==(local?'http://':'https://')+host ||
    req.headers.get('x-scout')!=='inspect'||req.headers.get('content-type')!=='application/json'||
    !/^[1-9]\d{0,2}$/.test(req.headers.get('content-length')||''))throw Error('denied');
  const obj=await req.json();
  if(typeof obj?.[key]!=='string'||Object.keys(obj).length!==1)throw Error('bad_body');
  return obj[key];
}
