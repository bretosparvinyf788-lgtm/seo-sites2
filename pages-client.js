(()=>{
if(window.__pagesStatic)return;window.__pagesStatic=true;
const version=window.__pagesVersion||'1',asset=p=>p+'?v='+encodeURIComponent(version);
const nativeFetch=window.fetch.bind(window),domain=location.hostname.replace(/^www\./,''),legacy=/^(kakobuy|sugargoo|lovegobuy|oopbuy)/.test(domain);
// Guides and static pages do not need the full product catalogue. Share the
// first requested load, and allow a retry after a temporary network failure.
let dataReady,ratesReady;
function loadRates(){return ratesReady??=nativeFetch(asset('/rates.json')).then(r=>{if(!r.ok)throw Error('Rates unavailable');return r.json()}).catch(error=>{ratesReady=undefined;throw error})}
function ready(){return dataReady??=Promise.all([import(asset('/static-data.mjs')),nativeFetch(asset('/catalogue.json')).then(r=>{if(!r.ok)throw Error('Catalogue unavailable');return r.json()}),loadRates()]).then(([m,d,r])=>{m.configureStatic(d,r);return m}).catch(error=>{dataReady=undefined;throw error})}
window.fetch=async(input,init)=>{const url=new URL(typeof input==='string'?input:input.url||input,location.href);if(url.origin===location.origin){if(url.pathname==='/api/visual-index')return nativeFetch('/visual-index.json',init);if(url.pathname==='/api/rates'||url.pathname==='/api/rate'){const r=await loadRates(),fx=r.rates||r,date=r.time_last_update_utc||r.updated||r.date||'';if(url.pathname==='/api/rates')return Response.json({rates:fx,updated:date,date,reference:true});const currency=url.searchParams.get('currency')||'USD';return fx[currency]?Response.json({currency,rate:fx[currency],date}):Response.json({error:'Unsupported currency'},{status:400})}if(url.pathname.startsWith('/api/')&&!url.pathname.startsWith('/api/qc-image/')){const api=await (await ready()).staticApi(url.href,init||{},domain);if(api)return api;}}return nativeFetch(input,init)};

let photoWatchCleanup=()=>{};
function watchProductPhotos(){
 photoWatchCleanup();
 if(!/^(cssbuyfindshub|kakobuysheetdesk|sugargoosheetdesk|lovegobuysheetlab|oopbuyqcguide|orientdigsheetdesk|vigorbuysheetdesk|superbuyfindsdesk)\.com$/.test(domain))return;
 let mounted=null,mountedKey='',pending=null,timer,disposed=false;
 const key=()=>{const m=location.pathname.match(/^\/(?:product|products)\/(\d+)(?:\.html)?\/?$/);return m?[m[1],document.documentElement.lang||'en']:null};
 function refresh(){
  timer=undefined;const current=key();
  if(!current){mounted?.dispose();mounted=null;mountedKey='';return}
  const [id,language]=current,k=id+'|'+language,right=document.querySelector('main .detail-copy,main .detail-info');
  if(!right||mountedKey===k&&mounted?.isCurrent()||pending===right)return;
  pending=right;
  Promise.all([ready(),import(asset('/product-photos.mjs'))]).then(([data,photos])=>{
   if(disposed||!right.isConnected||key()?.join('|')!==k)return;
   const product=data.findProduct(id);if(!product)return;
   mounted?.dispose();mounted=photos.mountProductPhotos({root:right.closest('main'),product,language});mountedKey=k;
  }).catch(error=>console.error('Product photos unavailable',error)).finally(()=>{if(pending===right)pending=null});
 }
 const schedule=()=>{clearTimeout(timer);timer=setTimeout(refresh,30)};
 const observer=new MutationObserver(schedule);observer.observe(document.documentElement,{childList:true,subtree:true,attributes:true,attributeFilter:['lang']});
 window.addEventListener('popstate',schedule);schedule();
 photoWatchCleanup=()=>{disposed=true;observer.disconnect();clearTimeout(timer);window.removeEventListener('popstate',schedule);mounted?.dispose()};
}

function direct(value){try{const u=new URL(value,location.href);if(u.origin===location.origin&&['/image','/media'].includes(u.pathname)){const v=new URL(u.searchParams.get('url'));if(v.protocol==='https:')return v.href}}catch{}return value}
function images(root){if(!root?.querySelectorAll)return;for(const e of root.querySelectorAll('img[src],a[href]')){const a=e.tagName==='IMG'?'src':'href',s=e.getAttribute(a),v=direct(s);if(v!==s)e.setAttribute(a,v)}}
function watch(){images(document);const obs=new MutationObserver(list=>{for(const x of list){if(x.type==='attributes'){const e=x.target,a=e.tagName==='IMG'?'src':'href',v=direct(e.getAttribute(a));if(v!==e.getAttribute(a))e.setAttribute(a,v)}else for(const n of x.addedNodes){if(n.nodeType===1){if(n.matches('img[src]')){const s=n.getAttribute('src');n.setAttribute('src',direct(s))}images(n)}}}});obs.observe(document.documentElement,{childList:true,subtree:true,attributes:true,attributeFilter:['src','href']});watchProductPhotos();}
watch();
// CSSBuy uses full static documents for navigation; each document contains its own React props.
if(domain.startsWith('cssbuy'))document.addEventListener('click',event=>{const a=event.target.closest?.('a[href]');if(!a||a.target==='_blank'||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey||event.button!==0)return;const u=new URL(a.href,location.href);if(u.origin!==location.origin||u.pathname===location.pathname&&u.search===location.search)return;event.preventDefault();event.stopImmediatePropagation();location.assign(u.href)},true);
if(legacy&&location.search&&!window.__pagesRendered&&!window.__pagesRendering){window.__pagesRendering=true;Promise.all([ready(),import(asset('/page-renderer.mjs'))]).then(async([data,renderer])=>{renderer.configureStatic(data.getData(),data.rates());const response=await renderer.default.fetch(new Request(location.href),window.__pagesEnv||{},{});if(!response.ok)throw Error('Page unavailable');let html=await response.text();html=html.replaceAll('"/favicon.ico"','"/favicon.ico?v='+version+'"').replace('</head>','<script src="/pages-client.js?v='+version+'"></script></head>');window.__pagesRendered=true;document.open();document.write(html);document.close();watch()}).catch(e=>{console.error('Static page rendering failed',e);const p=document.createElement('p');p.setAttribute('role','alert');p.textContent='This page could not be loaded. Please refresh to retry.';document.body.prepend(p)});}
})();
