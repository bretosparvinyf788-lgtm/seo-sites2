import assert from 'node:assert/strict';
import fs from 'node:fs';
for(const domain of ['ootdbuysheetdesk.com','lolobuyfindsdesk.com']) {
 const source=fs.readFileSync(new URL('../'+domain+'/pages-dist/_worker.js',import.meta.url),'utf8');
 const worker=(await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'))).default;
 let assetCalls=[];
 const env={ASSETS:{fetch:async request=>{assetCalls.push(request.url);return new Response('served static asset',{status:218})}}};
 for(const path of ['/pages-client.js?v=test','/rates.json','/catalogue.json','/static-data.mjs']){
  const url='https://'+domain+path,response=await worker.fetch(new Request(url),env,{});
  assert.equal(response.status,218);assert.equal(assetCalls.at(-1),url);
 }
 const home=await worker.fetch(new Request('https://'+domain+'/'),env,{});
 assert.equal(home.status,200);const html=await home.text();assert.match(html,/<html[^>]*translate="no"/);assert.match(html,/name="google" content="notranslate"/);assert.equal((html.match(/src="\/pages-client\.js/g)||[]).length,1);
 const missing=await worker.fetch(new Request('https://'+domain+'/__missing_worker_route_test'),env,{});
 assert.equal(missing.status,404);assert.equal(assetCalls.length,4);
 console.log(domain+': static assets, native HTML loader and missing-route checks passed');
}
