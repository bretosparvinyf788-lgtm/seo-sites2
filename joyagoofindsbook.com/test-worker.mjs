import fs from 'node:fs/promises';import path from 'node:path';import worker from './dist/_worker.js';
const root=path.resolve('dist');
const env={ASSETS:{async fetch(request){
 const url=new URL(request.url);const p=url.pathname==='/'?'index.html':decodeURIComponent(url.pathname.slice(1));
 try{return new Response(await fs.readFile(path.join(root,p)),{headers:{'Content-Type':p.endsWith('.json')?'application/json':'text/html'}})}
 catch{return new Response('not found',{status:404})}
}}};
let n=0;const langs=JSON.parse(await fs.readFile('dist/locales/languages.json'));for(const {code} of langs){for(const route of ['','catalog/','faq/','guide/','product/7894358305/']){const prefix=code==='en'?'':code+'/';const r=await worker.fetch(new Request('https://joyagoofindsbook.com/'+prefix+route),env,{});const html=await r.text();if(r.status!==200||!html.includes('lang="'+code+'"')||!html.includes('rel="canonical"')||html.includes('href="#product/'))throw Error(code+'/'+route+' '+r.status+' '+html.slice(0,100));if(route==='faq/'&&(html.match(/<details>/g)||[]).length!==40)throw Error('FAQ count');n++}}
for(const bad of ['/product/000000/','/not-a-page/']){const r=await worker.fetch(new Request('https://joyagoofindsbook.com'+bad),env,{});if(r.status!==404)throw Error('status '+bad)}
console.log(JSON.stringify({status:'PASS',server_rendered_pages:n,not_found:2}));
