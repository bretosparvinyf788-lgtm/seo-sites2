import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';

const code=fs.readFileSync(new URL('../pages-client.js',import.meta.url),'utf8').replace("import(asset('/static-data.mjs'))","loadModule()");
function harness(){
 const requests=[];let fail=false;
 const context={URL,Request,Response,Promise,console,setTimeout,clearTimeout,MutationObserver:class{observe(){}disconnect(){}},location:new URL('https://superbuyfindsdesk.com/guide'),document:{querySelectorAll:()=>[],documentElement:{}},loadModule:async()=>({configureStatic(){},staticApi:async url=>new Response(JSON.stringify({url}))})};
 context.window={addEventListener(){},removeEventListener(){},fetch:async input=>{requests.push(String(input));if(fail)throw Error('offline');return Response.json({items:[],rates:{USD:1}})}};
 vm.runInNewContext(code,context);
 return {requests,context,setOffline:v=>{fail=v}};
}
const test=harness();
assert.equal(test.requests.length,0,'Static guide must not download the catalogue during initialization');
await test.context.window.fetch('/api/rates');
assert.equal(test.requests.length,1,'A guide that needs only currency conversion downloads only rates');
assert(test.requests[0].startsWith('/rates.json'));
assert.equal((await test.context.window.fetch('/api/rate?currency=UNKNOWN')).status,400);
await Promise.all([test.context.window.fetch('/api/product/4428'),test.context.window.fetch('/api/rates')]);
assert.equal(test.requests.filter(p=>p.startsWith('/catalogue.json')).length,1,'Concurrent API calls share one catalogue request');
assert.equal(test.requests.filter(p=>p.startsWith('/rates.json')).length,1);
await test.context.window.fetch('/api/visual-index');
assert.equal(test.requests.at(-1),'/visual-index.json');
const retry=harness();retry.setOffline(true);
await assert.rejects(retry.context.window.fetch('/api/product/4428'));
retry.setOffline(false);
assert.equal((await retry.context.window.fetch('/api/product/4428')).status,200,'Network recovery must allow the user to retry');
const app=fs.readFileSync(new URL('../superbuyfindsdesk.com/src/app.js',import.meta.url),'utf8');
const prefix=app.slice(app.indexOf('const $='),app.indexOf("document.addEventListener('input'"));
for(const stored of [undefined,'broken-json','{}']){
 const elements=new Map([['link[rel=canonical]',{}],['meta[property="og:url"]',{}],['meta[property="og:title"]',{}]]);
 const context={URL,URLSearchParams,Intl,LANGS:[['en','English']],COPY:{en:[]},location:new URL('https://www.superbuyfindsdesk.com/product/4428'),localStorage:{getItem(){if(stored===undefined)throw Error('Storage disabled');return stored},setItem(){throw Error('Storage disabled')}},document:{querySelector:s=>elements.get(s),title:'Product | Superbuy Finds Desk'}};
 vm.runInNewContext(prefix+";updateMetadata();this.buy=link({weidian:'7896574735'});this.unknownPrice=price(0);",context);
 assert.match(context.buy,/partnercode=8dcUtX$/);
 assert.equal(new URL(context.buy).searchParams.get('url'),'https://weidian.com/item.html?itemID=7896574735');
 assert.equal(elements.get('link[rel=canonical]').href,'https://www.superbuyfindsdesk.com/product/4428');
 assert.equal(context.unknownPrice,'Check current price');
}
console.log('PASS: lazy catalogue loading, shared requests, retry, disabled/corrupt storage, exact purchase referral, canonical updates, unknown prices');
