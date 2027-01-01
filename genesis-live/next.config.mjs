import {withWorkflow} from 'workflow/next';
export default withWorkflow({
  outputFileTracingRoot:process.cwd(),
  serverExternalPackages:['@solana/web3.js'],
  poweredByHeader:false,
  async rewrites(){return [{source:'/',destination:'/index.html'}];},
  async headers(){return [{source:'/:path*',headers:[
    {key:'Referrer-Policy',value:'no-referrer'},
    {key:'X-Robots-Tag',value:'noindex, nofollow'},
    {key:'X-Content-Type-Options',value:'nosniff'},
    {key:'Content-Security-Policy',value:"default-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'; object-src 'none'"}
  ]}];}
});
