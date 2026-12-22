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

;(()=>{
  const isProduct=()=>/\/(?:product|products)\/\d+(?:\.html)?(?:\/|$)/i.test(location.pathname);
  const doc=document;
  const id='km-product-layout-v21';
  const css=`
.km-detail-layout{display:grid!important;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr)!important;gap:36px!important;align-items:start!important;max-width:100%!important}
.km-detail-left,.km-detail-right{min-width:0!important;max-width:100%!important}
.km-detail-left>.km-main-frame,.km-main-frame{width:100%!important;max-width:100%!important;height:auto!important;min-height:0!important;max-height:none!important;aspect-ratio:1/1;box-sizing:border-box;overflow:hidden;background:#fff;border:1px solid rgba(127,127,127,.22);border-radius:10px;display:grid!important;place-items:center}
.km-main-image{width:100%!important;height:auto!important;max-height:none!important;max-width:100%!important;aspect-ratio:1/1!important;object-fit:contain!important;background:#fff;display:block!important;box-sizing:border-box}
.km-seller-strip{display:flex!important;flex-wrap:nowrap!important;grid-template-columns:none!important;align-items:center!important;gap:8px!important;overflow-x:auto!important;overflow-y:hidden!important;scroll-snap-type:x proximity;max-width:100%!important;padding:2px 0 8px!important;box-sizing:border-box}
.km-seller-strip>*{flex:0 0 78px!important;width:78px!important;min-width:78px!important;max-width:78px!important;aspect-ratio:1/1!important;box-sizing:border-box;scroll-snap-align:start}
.km-seller-strip img,.km-style-grid img{width:100%!important;height:100%!important;max-height:none!important;aspect-ratio:1/1!important;object-fit:contain!important;display:block!important;background:#fff;border-radius:6px}
.km-seller-strip>*:not(img),.km-style-grid>*{padding:3px!important;border:1px solid rgba(127,127,127,.24);border-radius:7px;background:#fff;overflow:hidden}
.km-seller-title{font-size:17px;font-weight:600;margin:20px 0 8px;color:inherit}
.km-seller-nav{display:flex;justify-content:flex-end;gap:6px;margin:4px 0 0}
.km-seller-nav button{background:transparent;color:inherit;border:1px solid rgba(127,127,127,.35);border-radius:6px;width:32px;height:32px;cursor:pointer;font-size:20px;line-height:1}
.km-style-section{width:100%!important;max-width:100%!important;padding:0!important;margin:24px 0 0!important;min-width:0!important}
.km-style-grid{display:grid!important;grid-template-columns:repeat(6,minmax(0,1fr))!important;gap:8px!important;max-height:310px!important;overflow-y:auto!important;overflow-x:hidden!important;align-content:start!important;padding:2px 4px 4px 0!important;box-sizing:border-box}
.km-style-grid>*{min-width:0!important;width:100%!important;aspect-ratio:1/1!important;box-sizing:border-box}
.km-qc-section{border-top:1px solid rgba(127,127,127,.28)!important;margin-top:34px!important;padding-top:32px!important;grid-column:1/-1!important}
.km-qc-grid{display:grid!important;grid-template-columns:repeat(4,minmax(0,1fr))!important;gap:20px!important;width:100%!important;max-width:100%!important;overflow:visible!important;max-height:none!important}
.km-qc-grid>*{min-width:0!important;width:100%!important;box-sizing:border-box}
.km-qc-grid img{display:block!important;width:100%!important;height:auto!important;aspect-ratio:1/1!important;object-fit:contain!important;background:#fff;border-radius:8px}

/* Keep the right column the same height as the natural seller-photo column. */
.km-detail-right.km-balanced{display:flex!important;flex-direction:column!important;gap:8px!important;min-width:0!important}
.km-balanced>*{flex:0 0 auto;min-width:0;max-width:100%;margin-block:0!important}
.km-balanced>.km-style-slot,.km-balanced>.km-style-standalone{order:100;min-width:0;margin-top:8px!important;margin-bottom:0!important}
.km-style-section{display:flex!important;flex-direction:column!important;min-height:0;gap:8px!important}
.km-style-section>.km-style-grid{order:100}
.km-style-grid{grid-auto-rows:max-content;align-items:start!important;align-content:start!important}
.km-style-grid figcaption,.km-style-grid .style-caption,.km-style-grid .variant-caption,.km-style-grid .photo-caption{display:none!important}
.km-style-follow{display:none!important}
.km-balanced>.km-style-heading{order:99;margin-top:8px!important}
@media(min-width:701px){
 .km-detail-layout:has(>.km-balanced){align-items:stretch!important}
 .km-detail-layout:has(>.km-balanced)>.km-detail-left{align-self:start!important}
 .km-detail-right.km-balanced{contain:size;align-self:stretch!important;min-height:0!important;height:auto!important;overflow-y:auto;overflow-x:hidden;box-sizing:border-box}
 .km-balanced>.km-style-slot:not(.km-style-standalone){flex:1 1 0!important;min-height:120px!important;display:flex!important;flex-direction:column!important;overflow:hidden}
 .km-style-slot .km-style-section{flex:1 1 0;min-height:0}
 .km-style-slot .km-style-grid,.km-balanced>.km-style-standalone{flex:1 1 0!important;min-height:80px!important;max-height:none!important;overflow-y:auto!important;overflow-x:hidden!important}
 .km-balanced h1{line-height:1.2!important;margin-bottom:0!important}
}
@media(max-width:700px){.km-detail-right.km-balanced{contain:none;height:auto!important;overflow:visible!important}.km-balanced>.km-style-slot{flex:0 0 auto!important;min-height:0!important}.km-balanced>.km-style-standalone{max-height:290px!important}}

@media(max-width:950px){.km-detail-layout{gap:24px!important}.km-style-grid{grid-template-columns:repeat(4,minmax(0,1fr))!important}.km-qc-grid{gap:12px!important}}
@media(max-width:700px){.km-detail-layout{grid-template-columns:minmax(0,1fr)!important;gap:22px!important}.km-qc-grid{grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:12px!important}.km-style-grid{grid-template-columns:repeat(4,minmax(0,1fr))!important;max-height:290px!important}.km-seller-strip>*{flex-basis:68px!important;min-width:68px!important;width:68px!important}.km-qc-section{margin-top:24px!important;padding-top:24px!important}}
/* Minimal product details: gallery, title, price, own-platform action, copy and styles. */
.km-detail-layout{grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:28px!important;margin-inline:auto!important;max-width:1160px!important;width:100%;box-sizing:border-box}
.km-detail-left,.km-detail-right{box-sizing:border-box}
.km-clean-hidden{display:none!important}
.km-detail-left .km-seller-title,.km-detail-left .seller-gallery-label,.km-detail-left .gallery-source,.km-detail-left .gallery-label,.km-detail-left .km-seller-nav{display:none!important}
.km-detail-left .km-seller-strip{margin-top:8px!important;padding-bottom:4px!important}
.km-seller-strip>*{flex-basis:64px!important;width:64px!important;min-width:64px!important;max-width:64px!important}
.km-detail-right.km-balanced{gap:12px!important;padding:0!important;border:0!important;background:transparent!important;box-shadow:none!important}
.km-clean-title{order:0!important;line-height:1.25!important;font-size:clamp(20px,2.15vw,32px)!important}
.km-clean-price{order:1!important;font-size:clamp(19px,1.9vw,27px)!important;font-weight:650!important}
.km-clean-buy-wrap{order:2!important}
.km-clean-copy-wrap{order:3!important}
.km-clean-action{width:100%!important;max-width:100%!important;min-width:0!important;display:flex!important;flex-direction:column!important;gap:10px!important;box-sizing:border-box;font-size:0!important;padding:0!important;border:0!important;background:transparent!important;line-height:0!important}
.km-clean-action *:not(.km-clean-control):not(.km-clean-control *):not(:has(.km-clean-control)){display:none!important}
.km-clean-control{width:100%!important;max-width:none!important;min-height:44px!important;padding:10px 14px!important;box-sizing:border-box;display:flex!important;justify-content:center!important;align-items:center!important;gap:6px!important;font-size:14px!important;line-height:1.35!important;text-align:center!important;border-radius:7px!important;white-space:normal!important;text-decoration:none!important;cursor:pointer}
.km-clean-control *{font-size:inherit!important;line-height:inherit!important}
.km-clean-copy{border:1px solid rgba(127,127,127,.38)!important;background:transparent!important;color:inherit!important}
.km-clean-buy:not([class*="primary"]):not([class*="yellow"]):not([class*="solid"]){border:1px solid currentColor}
.km-balanced>.km-style-slot,.km-balanced>.km-style-standalone{order:100!important;border-top:1px solid rgba(127,127,127,.24)!important;padding-top:14px!important;margin-top:6px!important}
.km-style-grid{gap:8px!important}
.km-style-grid>*{padding:0!important;border-radius:6px!important}
.km-style-grid img{border-radius:6px!important}
.km-qc-section{max-width:1160px!important;width:100%;margin-inline:auto!important;box-sizing:border-box}
.km-qc-grid{grid-template-columns:repeat(3,minmax(0,1fr))!important;gap:12px!important}
.km-qc-grid img{aspect-ratio:4/3!important;object-fit:contain!important}
@media(max-width:700px){.km-detail-layout{grid-template-columns:minmax(0,1fr)!important;gap:20px!important}.km-detail-right.km-balanced{gap:10px!important}.km-qc-grid{grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:9px!important}.km-seller-strip>*{flex-basis:58px!important;width:58px!important;min-width:58px!important;max-width:58px!important}}
/* One dimension system for every product page, independent of theme geometry. */
:root{--km-content-width:min(1000px,calc(100vw - 40px));--km-column-gap:28px;--km-photo-edge:calc((var(--km-content-width) - var(--km-column-gap))/2);--km-rail-edge:64px;--km-detail-height:calc(var(--km-photo-edge) + 76px)}
.km-detail-layout{width:var(--km-content-width)!important;max-width:none!important;min-width:0!important;margin-inline:calc((100% - var(--km-content-width))/2)!important;padding:0!important;border:0!important;box-shadow:none!important;background:transparent!important;gap:var(--km-column-gap)!important;grid-template-columns:repeat(2,minmax(0,1fr))!important;box-sizing:border-box!important}
.km-detail-layout>.km-detail-left,.km-detail-layout>.km-detail-right{width:100%!important;min-width:0!important;max-width:100%!important;padding:0!important;margin:0!important;border:0!important;box-sizing:border-box!important}
.km-detail-layout>.km-detail-left{display:flex!important;flex-direction:column!important;gap:8px!important;align-items:stretch!important;justify-content:flex-start!important;position:relative;overflow:hidden!important}
.km-detail-left .gallery-caption,.km-detail-left .gallery-message,.km-detail-left .gallery-help,.km-detail-left>.subtle,.km-detail-left>.note,.km-detail-left>.muted,.km-detail-left>.seller-gallery-label,.km-detail-left>.gallery-source,.km-detail-left>.km-seller-title,.km-detail-left>.gallery-label,.km-detail-left>.km-seller-nav,.km-detail-left>.km-extra-gallery-copy{display:none!important}
.km-detail-left>.km-photo-slot,.km-detail-left>.km-main-frame,.km-detail-left>.km-main-image{box-sizing:border-box!important;width:100%!important;max-width:100%!important;aspect-ratio:1/1!important;height:auto!important;min-height:0!important;max-height:none!important;flex:0 0 auto!important;padding:0!important;margin:0!important;overflow:hidden!important;position:relative}
.km-photo-slot:not(img){display:block!important;background:#fff;border:1px solid rgba(127,127,127,.17);border-radius:8px!important}
.km-photo-slot .km-main-image,.km-main-frame .km-main-image{width:100%!important;height:100%!important;min-height:0!important;max-height:100%!important;max-width:100%!important;object-fit:contain!important;aspect-ratio:1/1!important;position:static!important;display:block!important;margin:0!important;padding:0!important}
.km-photo-slot .km-photo-inner,.km-photo-slot .km-main-frame{width:100%!important;height:100%!important;border:0!important;margin:0!important;padding:0!important}
.km-rail-slot{flex:0 0 auto!important;min-width:0!important;width:100%!important;max-width:100%!important;margin:0!important;padding:0!important;box-sizing:border-box!important}
.km-detail-left .km-seller-strip{width:100%!important;max-width:100%!important;height:calc(var(--km-rail-edge) + 8px)!important;min-height:0!important;max-height:calc(var(--km-rail-edge) + 8px)!important;gap:8px!important;margin:0!important;padding:0 0 4px!important;box-sizing:border-box!important;align-items:flex-start!important}
.km-detail-left .km-seller-strip>*{width:var(--km-rail-edge)!important;height:var(--km-rail-edge)!important;min-width:var(--km-rail-edge)!important;max-width:var(--km-rail-edge)!important;flex:0 0 var(--km-rail-edge)!important;box-sizing:border-box!important;padding:0!important;margin:0!important;border-radius:6px!important;overflow:hidden!important}
.km-detail-left .km-seller-strip img{width:100%!important;height:100%!important;object-fit:contain!important;box-sizing:border-box!important}
.km-detail-left.km-has-rail>.gallery-controls{display:none!important}
.km-detail-right.km-balanced{gap:10px!important;justify-content:flex-start!important;min-height:0!important;min-width:0!important;box-sizing:border-box!important}
.km-clean-title{font-size:26px!important;line-height:1.23!important;margin:0!important}
.km-clean-price{font-size:23px!important;line-height:1.25!important;margin:0!important}
.km-clean-control{height:44px!important;min-height:44px!important;font-size:14px!important;border-radius:7px!important}
.km-balanced>.km-style-slot,.km-balanced>.km-style-standalone{margin-top:8px!important;padding-top:12px!important;min-width:0!important}
.km-style-grid{grid-template-columns:repeat(6,minmax(0,1fr))!important;gap:8px!important;min-height:0!important;grid-auto-rows:max-content!important;align-content:start!important}
.km-style-grid>*{width:100%!important;max-width:100%!important;aspect-ratio:1/1!important;margin:0!important;box-sizing:border-box!important}
.km-qc-heading-axis,.km-qc-section,.km-qc-grid{width:var(--km-content-width)!important;max-width:none!important;min-width:0!important;margin-inline:calc((100% - var(--km-content-width))/2)!important;box-sizing:border-box!important}
.km-qc-section{padding-inline:0!important;margin-top:28px!important;border-top:1px solid rgba(127,127,127,.25)!important}
.km-qc-grid{grid-template-columns:repeat(3,minmax(0,1fr))!important;gap:12px!important;padding:0!important}
.km-qc-grid img{width:100%!important;height:auto!important;aspect-ratio:4/3!important;object-fit:contain!important;box-sizing:border-box!important}
@media(min-width:801px){
 .km-detail-layout{height:var(--km-detail-height)!important;min-height:var(--km-detail-height)!important;max-height:var(--km-detail-height)!important;grid-template-rows:minmax(0,1fr)!important;align-items:stretch!important;overflow:visible!important}
 .km-detail-layout>.km-detail-left,.km-detail-layout>.km-detail-right{height:100%!important;max-height:100%!important;min-height:0!important;align-self:stretch!important}
 .km-detail-left>.km-photo-slot,.km-detail-left>.km-main-frame,.km-detail-left>.km-main-image{height:var(--km-photo-edge)!important;min-height:var(--km-photo-edge)!important;max-height:var(--km-photo-edge)!important}
 .km-detail-right.km-balanced{overflow-y:auto!important;overflow-x:hidden!important;contain:size}
 .km-balanced>.km-style-slot:not(.km-style-standalone){flex:1 1 0!important;min-height:0!important;overflow:hidden!important}
 .km-style-slot .km-style-grid,.km-balanced>.km-style-standalone{flex:1 1 0!important;min-height:0!important;max-height:100%!important;overflow-y:auto!important}
}
@media(max-width:800px){
 :root{--km-content-width:calc(100vw - 32px);--km-rail-edge:58px;--km-column-gap:20px}
 .km-detail-layout{grid-template-columns:minmax(0,1fr)!important;grid-template-rows:auto!important;height:auto!important;min-height:0!important;max-height:none!important;gap:20px!important}
 .km-detail-layout>.km-detail-left,.km-detail-layout>.km-detail-right{height:auto!important;min-height:0!important;max-height:none!important;contain:none!important;overflow:visible!important}
 .km-detail-right.km-balanced{overflow:visible!important}
 .km-clean-title{font-size:23px!important}
 .km-clean-price{font-size:21px!important}
 .km-balanced>.km-style-slot,.km-balanced>.km-style-standalone{flex:0 0 auto!important;min-height:0!important;overflow:visible!important}
 .km-style-grid,.km-style-slot .km-style-grid,.km-balanced>.km-style-standalone{grid-template-columns:repeat(4,minmax(0,1fr))!important;flex:0 0 auto!important;max-height:260px!important;overflow-y:auto!important}
 .km-qc-grid{grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:10px!important}
}
/* Independent mobile dimensions, based on the actual usable viewport (not theme padding). */
@media(max-width:800px){
 :root{--km-content-width:min(560px,calc(var(--km-viewport-width,100vw) - 32px));--km-rail-edge:58px;--km-column-gap:20px;--km-mobile-style-edge:calc((var(--km-content-width) - 24px)/4);--km-mobile-qc-edge:calc((var(--km-content-width) - 10px)/2)}
 .km-detail-layout{width:var(--km-content-width)!important;margin-inline:calc((100% - var(--km-content-width))/2)!important;gap:20px!important;grid-template-columns:minmax(0,1fr)!important;grid-template-rows:auto!important;box-sizing:border-box!important}
 .km-detail-layout>.km-detail-left,.km-detail-layout>.km-detail-right{width:100%!important;max-width:100%!important;min-width:0!important;margin:0!important;padding:0!important;box-sizing:border-box!important}
 .km-detail-layout>.km-detail-left{gap:8px!important;overflow:hidden!important}
 .km-detail-left>.km-photo-slot,.km-detail-left>.km-main-frame,.km-detail-left>.km-main-image{width:100%!important;height:var(--km-content-width)!important;min-height:var(--km-content-width)!important;max-height:var(--km-content-width)!important;aspect-ratio:1/1!important;box-sizing:border-box!important;border:0!important;padding:0!important;margin:0!important;border-radius:8px!important}
 .km-detail-left .km-photo-slot .km-main-image,.km-detail-left .km-main-frame .km-main-image,.km-detail-left>.km-main-image{width:100%!important;height:var(--km-content-width)!important;min-height:0!important;max-height:var(--km-content-width)!important;max-width:100%!important;object-fit:contain!important;aspect-ratio:1/1!important;margin:0!important;padding:0!important;border:0!important;box-sizing:border-box!important;border-radius:8px!important}
 .km-detail-left .km-seller-strip{height:66px!important;min-height:66px!important;max-height:66px!important;gap:8px!important;overflow-x:auto!important;overflow-y:hidden!important;scroll-snap-type:x proximity;scrollbar-width:thin;overscroll-behavior-x:contain}
 .km-detail-left .km-seller-strip>*{width:58px!important;height:58px!important;min-width:58px!important;max-width:58px!important;flex:0 0 58px!important;box-sizing:border-box!important}
 .km-detail-right.km-balanced{gap:10px!important;min-height:0!important;height:auto!important;max-height:none!important;overflow:visible!important;contain:none!important}
 .km-detail-right .km-clean-title{font-size:22px!important;line-height:1.3!important;margin:0!important;overflow-wrap:anywhere!important}
 .km-detail-right .km-clean-price{font-size:21px!important;line-height:1.3!important;margin:0!important}
 .km-detail-right .km-clean-control{width:100%!important;max-width:100%!important;height:46px!important;min-height:46px!important;max-height:46px!important;padding:6px 12px!important;font-size:14px!important;line-height:1.25!important;box-sizing:border-box!important;border-radius:7px!important;white-space:normal!important;overflow-wrap:anywhere!important}
 .km-balanced>.km-style-slot,.km-balanced>.km-style-standalone{width:100%!important;max-width:100%!important;padding-inline:0!important;padding-top:12px!important;margin-top:8px!important;gap:8px!important;box-sizing:border-box!important}
 .km-style-section{padding:0!important;margin:0!important}
 .km-style-section h2,.km-style-section h3,.km-style-heading{font-size:16px!important;line-height:1.3!important;margin:0!important}
 .km-style-grid,.km-style-slot .km-style-grid,.km-balanced>.km-style-standalone{width:100%!important;max-width:100%!important;grid-template-columns:repeat(4,minmax(0,1fr))!important;grid-auto-rows:var(--km-mobile-style-edge)!important;gap:8px!important;padding:0!important;max-height:calc(var(--km-mobile-style-edge)*2 + 8px)!important;overflow-y:auto!important;overflow-x:hidden!important;box-sizing:border-box!important;scrollbar-width:thin;overscroll-behavior-y:contain}
 .km-style-grid>*{height:var(--km-mobile-style-edge)!important;min-height:0!important;max-height:var(--km-mobile-style-edge)!important;width:100%!important;padding:0!important;margin:0!important;box-sizing:border-box!important;overflow:hidden!important;border:0!important;border-radius:6px!important}
 .km-style-grid img{height:100%!important;width:100%!important;object-fit:contain!important;border-radius:6px!important}
 .km-qc-section{margin-top:24px!important;padding-top:16px!important;padding-inline:0!important;box-sizing:border-box!important}
 .km-qc-grid{grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:10px!important;grid-auto-rows:minmax(calc(var(--km-mobile-qc-edge)*0.75),auto)!important;padding:0!important;align-content:start!important;box-sizing:border-box!important}
 .km-qc-grid>.km-qc-tile{display:block!important;width:100%!important;height:calc(var(--km-mobile-qc-edge)*0.75)!important;min-height:0!important;max-height:calc(var(--km-mobile-qc-edge)*0.75)!important;margin:0!important;padding:0!important;border:0!important;overflow:hidden!important;box-sizing:border-box!important;border-radius:7px!important}
 .km-qc-grid>.km-qc-tile img,.km-qc-grid>img.km-qc-tile{width:100%!important;height:100%!important;max-width:100%!important;max-height:100%!important;aspect-ratio:4/3!important;object-fit:contain!important;border-radius:7px!important}
}

/* Bottom alignment: the visible seller and style thumbnails share a baseline.
   Keep the site's own theme, links and existing product media. */
.km-detail-left .km-seller-strip,.km-style-grid{scrollbar-width:thin}
.km-style-grid figcaption,.km-style-grid .style-caption,.km-style-grid .variant-caption,.km-style-grid .photo-caption{display:none!important}
.km-detail-left .km-rail-slot>h2,.km-detail-left .km-rail-slot>h3,.km-detail-left .km-rail-slot>.gallery-label{display:none!important}
@media(min-width:801px){
 :root{--km-content-width:min(1000px,calc(var(--km-viewport-width,100vw) - 40px));--km-thumb-gap:8px;--km-rail-reserve:8px;--km-detail-height:calc(var(--km-photo-edge) + var(--km-rail-edge) + var(--km-thumb-gap) + var(--km-rail-reserve))}
 .km-detail-layout>.km-detail-left{gap:var(--km-thumb-gap)!important}
 .km-detail-left>.km-rail-slot{height:calc(var(--km-rail-edge) + var(--km-rail-reserve))!important;max-height:calc(var(--km-rail-edge) + var(--km-rail-reserve))!important;min-height:0!important;margin-top:auto!important;flex:0 0 auto!important}
 .km-detail-left .km-seller-strip{padding:0!important;height:calc(var(--km-rail-edge) + var(--km-rail-reserve))!important;min-height:0!important;max-height:calc(var(--km-rail-edge) + var(--km-rail-reserve))!important}
 .km-detail-layout .km-detail-left .km-seller-strip>*{flex:0 0 var(--km-rail-edge)!important;width:var(--km-rail-edge)!important;height:var(--km-rail-edge)!important;min-width:var(--km-rail-edge)!important;max-width:var(--km-rail-edge)!important;box-sizing:border-box!important;margin:0!important;padding:0!important}
 .km-detail-layout>.km-detail-right.km-balanced{padding-bottom:var(--km-rail-reserve)!important;overflow-y:auto!important;justify-content:flex-start!important}
 .km-balanced>.km-style-slot:not(.km-style-standalone){display:flex!important;flex-direction:column!important;justify-content:flex-end!important;flex:1 1 0!important;min-height:96px!important;margin-top:10px!important;padding-top:12px!important;padding-bottom:0!important;gap:8px!important;overflow:hidden!important}
 .km-style-slot .km-style-chain,.km-style-slot .km-style-section{display:flex!important;flex-direction:column!important;justify-content:flex-end!important;flex:1 1 0!important;min-height:0!important;margin:0!important;padding:0!important;gap:8px!important;overflow:hidden!important}
 .km-detail-layout .km-detail-right .km-style-slot .km-style-grid,.km-detail-layout .km-balanced>.km-style-standalone{display:grid!important;grid-template-columns:repeat(auto-fill,var(--km-rail-edge))!important;grid-auto-rows:var(--km-rail-edge)!important;grid-auto-flow:row!important;gap:var(--km-thumb-gap)!important;align-content:start!important;justify-content:start!important;flex:0 1 auto!important;min-height:var(--km-rail-edge)!important;height:auto!important;max-height:min(100%,var(--km-style-fit,100%))!important;padding:0!important;margin-bottom:0!important;overflow-y:auto!important;overflow-x:hidden!important;scroll-snap-type:y proximity;overscroll-behavior-y:contain;box-sizing:border-box!important}
 .km-balanced>.km-style-standalone{margin-top:auto!important;border-top:0!important;padding-top:0!important}
 .km-balanced>.km-style-heading{margin-top:auto!important;flex:0 0 auto!important}
 .km-balanced:has(>.km-style-heading)>.km-style-standalone{margin-top:0!important}
 .km-detail-layout .km-detail-right .km-style-grid>*{width:var(--km-rail-edge)!important;height:var(--km-rail-edge)!important;min-width:0!important;min-height:0!important;max-height:var(--km-rail-edge)!important;padding:0!important;margin:0!important;scroll-snap-align:start;box-sizing:border-box!important;border-radius:6px!important}
 .km-style-grid img{height:100%!important;width:100%!important;object-fit:contain!important}
}
/* Small screens use the same thumbnail size on each rail, stacked in reading order. */
@media(max-width:800px){
 :root{--km-mobile-style-edge:var(--km-rail-edge)}
 .km-detail-layout .km-detail-left .km-seller-strip>*{flex:0 0 var(--km-rail-edge)!important;width:var(--km-rail-edge)!important;height:var(--km-rail-edge)!important;min-width:var(--km-rail-edge)!important;max-width:var(--km-rail-edge)!important;box-sizing:border-box!important;margin:0!important;padding:0!important}

 .km-balanced>.km-style-slot,.km-balanced>.km-style-standalone,.km-style-slot .km-style-chain{min-width:0!important;max-width:100%!important}
 .km-detail-layout .km-detail-right .km-style-grid,.km-detail-layout .km-style-slot .km-style-grid,.km-detail-layout .km-balanced>.km-style-standalone{grid-template-columns:repeat(auto-fill,var(--km-rail-edge))!important;grid-auto-rows:var(--km-rail-edge)!important;justify-content:start!important;align-content:start!important;max-height:calc(var(--km-rail-edge)*2 + 8px)!important;padding:0!important}
 .km-detail-layout .km-detail-right .km-style-grid>*{width:var(--km-rail-edge)!important;height:var(--km-rail-edge)!important;max-height:var(--km-rail-edge)!important;min-height:0!important}
}

/* Keep legacy gallery labels out of the fixed photo/rail height. */
.km-detail-left.km-has-rail>.gallery-top{position:absolute!important;top:10px!important;right:10px!important;left:auto!important;z-index:4!important;width:auto!important;height:auto!important;margin:0!important;padding:0!important;border:0!important;background:transparent!important;display:flex!important;align-items:center!important;gap:0!important;pointer-events:none!important}
.km-detail-left.km-has-rail>.gallery-top>span:not([id*="count"]):not([class*="count"]){display:none!important}
.km-detail-left.km-has-rail>.gallery-top [id*="count"],.km-detail-left.km-has-rail>.gallery-top [class*="count"]{background:rgba(0,0,0,.68)!important;color:#fff!important;border:0!important;border-radius:999px!important;padding:4px 9px!important;font-size:12px!important;line-height:1.2!important;white-space:nowrap!important}
@media(min-width:801px){
 .km-detail-layout>.km-detail-left.km-has-rail>.km-photo-slot{order:-1!important}
 .km-detail-layout>.km-detail-left.km-has-rail>.km-rail-slot{position:absolute!important;left:0!important;right:0!important;bottom:0!important;top:auto!important;margin:0!important;z-index:2!important}
}

/* Recognize older product-style-grid markup and keep only image tiles. */
.km-style-slot h2,.km-style-slot h3,.km-style-slot .product-styles-head,.km-style-heading{font-size:16px!important;line-height:1.25!important;height:auto!important;min-height:0!important;max-height:none!important;flex:0 0 auto!important;padding:0!important;margin:0!important}
.km-style-slot .product-styles-head>strong,.km-style-slot .product-styles-head>[class*="count"],.km-style-grid .product-style>span{display:none!important}
.km-style-grid .product-style{display:block!important;overflow:hidden!important}
.km-style-grid .product-style>img{width:100%!important;height:100%!important;object-fit:contain!important}
@media(min-width:801px){
 .km-detail-layout .km-detail-right .km-style-slot .km-style-grid.km-fit-rows,.km-detail-layout .km-balanced>.km-style-standalone.km-fit-rows{flex:0 0 auto!important;height:var(--km-style-fit)!important;max-height:var(--km-style-fit)!important}
}

/* Compact purchase-to-style spacing; retain the equal-height gallery panels. */
.km-detail-layout>.km-detail-right.km-balanced{gap:10px!important}
.km-detail-layout>.km-balanced>.km-style-slot,
.km-detail-layout>.km-balanced>.km-style-standalone{
 margin-top:4px!important;margin-bottom:0!important;padding:0!important;border-top:0!important;
 justify-content:flex-start!important;gap:0!important
}
.km-detail-layout .km-style-slot .km-style-chain,
.km-detail-layout .km-style-slot .km-style-section{
 justify-content:flex-start!important;gap:0!important;padding:0!important;margin:0!important
}
.km-detail-layout .km-style-slot h2,.km-detail-layout .km-style-slot h3,
.km-detail-layout .km-style-slot .product-styles-head,.km-detail-layout .km-style-heading{
 position:absolute!important;width:1px!important;height:1px!important;min-height:0!important;
 padding:0!important;margin:-1px!important;overflow:hidden!important;clip-path:inset(50%)!important;white-space:nowrap!important
}
@media(min-width:801px){
 .km-detail-layout>.km-balanced>.km-style-slot:not(.km-style-standalone){
  flex:1 1 0!important;min-height:var(--km-rail-edge)!important;overflow:hidden!important
 }
 .km-detail-layout .km-detail-right .km-style-slot .km-style-grid,
 .km-detail-layout .km-balanced>.km-style-standalone{
  flex:1 1 0!important;height:auto!important;min-height:var(--km-rail-edge)!important;max-height:none!important;
  align-content:start!important;overflow-y:auto!important
 }
}
@media(max-width:800px){
 .km-detail-layout>.km-balanced>.km-style-slot,.km-detail-layout>.km-balanced>.km-style-standalone{flex:0 0 auto!important;min-height:0!important}
 .km-detail-layout .km-detail-right .km-style-grid{flex:0 0 auto!important;height:auto!important;max-height:calc(var(--km-rail-edge)*2 + 8px)!important;overflow-y:auto!important}
}


/* Keep the style gallery flush with the final control and fill its available height. */
.km-detail-layout .km-detail-right .km-style-grid:not(.km-style-standalone){margin:0!important}
.km-detail-layout .km-scroll-style .style-paging{display:none!important}
.km-detail-layout>.km-balanced>.km-style-standalone{margin:4px 0 0!important}
@media(min-width:801px){
 .km-detail-layout>.km-detail-right.km-balanced{overflow-y:auto!important;overflow-x:hidden!important}
 .km-detail-layout>.km-balanced>.km-style-slot:not(.km-style-standalone),
 .km-detail-layout .km-style-slot .km-style-chain,
 .km-detail-layout .km-style-slot .km-style-section{flex:1 1 0!important;min-height:0!important;height:auto!important;max-height:none!important;overflow:hidden!important}
 .km-detail-layout .km-detail-right .km-style-slot .km-style-grid,
 .km-detail-layout .km-balanced>.km-style-standalone{
  flex:1 1 0!important;min-height:0!important;height:auto!important;max-height:none!important;
  grid-template-columns:repeat(var(--km-style-cols,6),minmax(0,1fr))!important;
  grid-auto-rows:var(--km-style-row,var(--km-rail-edge))!important;
  align-content:start!important;align-items:stretch!important;justify-content:stretch!important;
  padding:0!important;overflow-y:auto!important;scrollbar-gutter:stable;
 }
 .km-detail-layout .km-detail-right .km-style-grid>*{
  width:100%!important;min-width:0!important;max-width:100%!important;height:100%!important;
  min-height:0!important;max-height:100%!important;aspect-ratio:auto!important;align-self:stretch!important;
 }
 .km-detail-layout .km-detail-right .km-style-grid img{display:block!important;width:100%!important;height:100%!important;object-fit:contain!important}
}


/* Two visible rows only; allocate remaining space above the purchase controls. */
.km-detail-layout>.km-detail-right.km-balanced>.km-clean-price-top:not(.km-clean-title-top){order:1!important}
.km-detail-layout>.km-detail-right.km-balanced>.km-clean-title-top{order:0!important}
.km-detail-layout>.km-detail-right.km-balanced>.km-clean-title-top .km-clean-price{margin-top:12px!important}
@media(min-width:801px){
 .km-detail-layout>.km-detail-right.km-balanced>.km-clean-price-top:not(.km-clean-title-top){margin-top:auto!important;margin-bottom:0!important;flex-shrink:0!important}
 .km-detail-layout>.km-detail-right.km-balanced>.km-clean-buy-wrap:not(.km-clean-title-top):not(.km-clean-price-top){margin-top:auto!important;margin-bottom:0!important;flex-shrink:0!important}
 .km-detail-layout>.km-detail-right.km-balanced>.km-clean-title-top,
 .km-detail-layout>.km-detail-right.km-balanced>.km-clean-copy-wrap{flex-shrink:0!important}
 .km-detail-layout>.km-balanced>.km-style-slot:not(.km-style-standalone),
 .km-detail-layout .km-style-slot .km-style-chain,
 .km-detail-layout .km-style-slot .km-style-section{
  flex:0 0 auto!important;height:var(--km-style-box,144px)!important;min-height:0!important;max-height:var(--km-style-box,144px)!important;overflow:hidden!important
 }
 .km-detail-layout .km-detail-right .km-style-slot .km-style-grid,
 .km-detail-layout .km-balanced>.km-style-standalone{
  flex:0 0 auto!important;height:var(--km-style-box,144px)!important;min-height:0!important;max-height:var(--km-style-box,144px)!important;
  grid-template-columns:repeat(var(--km-style-cols,3),minmax(0,1fr))!important;
  grid-auto-rows:var(--km-style-row,68px)!important;scroll-snap-type:y proximity;
 }
}
@media(max-width:800px){
 .km-detail-layout>.km-detail-right.km-balanced>.km-clean-price-top:not(.km-clean-title-top){margin-top:4px!important}
 .km-detail-layout>.km-detail-right.km-balanced>.km-clean-buy-wrap:not(.km-clean-price-top):not(.km-clean-title-top){margin-top:10px!important}
 .km-detail-layout .km-detail-right .km-style-grid,.km-detail-layout .km-balanced>.km-style-standalone{max-height:calc(var(--km-rail-edge)*2 + 8px)!important}
}


/* Style photos select the existing main gallery image, not a separate modal. */
.km-detail-layout .km-style-grid>*{cursor:pointer!important}
.km-detail-layout .km-style-grid>.km-style-selected{outline:2px solid currentColor!important;outline-offset:-2px!important}
.km-detail-layout .km-style-grid>*:focus-visible{outline:2px solid currentColor!important;outline-offset:-2px!important}


/* Compact, consistently square style thumbnails; never scale a sparse gallery up. */
@media(min-width:801px){
 .km-detail-layout .km-detail-right .km-style-slot .km-style-grid,
 .km-detail-layout .km-balanced>.km-style-standalone{
  grid-template-columns:repeat(var(--km-style-cols,5),var(--km-style-row,88px))!important;
  grid-auto-rows:var(--km-style-row,88px)!important;justify-content:start!important;align-content:start!important;
 }
 .km-detail-layout>.km-detail-right.km-balanced>.km-clean-copy-wrap:not(.km-clean-buy-wrap):not(.km-clean-title-top):not(.km-clean-price-top){
  margin-top:var(--km-copy-space,0px)!important;margin-bottom:0!important
 }
}


/* Match the desktop image frame to the natural height of the purchase panel.
   The image itself remains contained and its intrinsic aspect is untouched. */
@media(min-width:801px){
 .km-detail-layout>.km-detail-left>.km-photo-slot,
 .km-detail-layout>.km-detail-left>.km-main-frame,
 .km-detail-layout>.km-detail-left>.km-main-image{
  height:var(--km-photo-height,var(--km-photo-edge))!important;
  min-height:var(--km-photo-height,var(--km-photo-edge))!important;
  max-height:var(--km-photo-height,var(--km-photo-edge))!important;
  aspect-ratio:auto!important;
 }
 .km-detail-layout>.km-detail-left .km-main-image{object-fit:contain!important}
 .km-detail-layout>.km-detail-right.km-balanced>.km-clean-copy-wrap:not(.km-clean-buy-wrap):not(.km-clean-title-top):not(.km-clean-price-top){
  margin-top:0!important;margin-bottom:0!important
 }
 .km-detail-layout.km-no-seller-rail>.km-detail-right.km-balanced{padding-bottom:0!important}
}


/* The shortened desktop viewer must resize every nested image wrapper, not
   merely clip the square image inside its outer frame. */
@media(min-width:801px){
 .km-detail-layout>.km-detail-left>.km-photo-slot:not(img),
 .km-detail-layout>.km-detail-left>.km-main-frame:not(img){
  display:block!important;grid-template-rows:minmax(0,1fr)!important;align-content:stretch!important
 }
 .km-detail-layout>.km-detail-left .km-photo-slot .km-photo-inner,
 .km-detail-layout>.km-detail-left .km-main-frame .km-photo-inner,
 .km-detail-layout>.km-detail-left .km-photo-slot .km-main-frame{
  display:block!important;width:100%!important;height:100%!important;min-height:0!important;max-height:100%!important;
  min-width:0!important;max-width:100%!important;aspect-ratio:auto!important;box-sizing:border-box!important
 }
 .km-detail-layout>.km-detail-left .km-photo-slot:not(img) .km-main-image,
 .km-detail-layout>.km-detail-left .km-main-frame:not(img) .km-main-image{
  display:block!important;width:100%!important;height:100%!important;min-height:0!important;max-height:100%!important;
  max-width:100%!important;aspect-ratio:auto!important;object-fit:contain!important;object-position:center!important
 }
 .km-detail-layout>.km-detail-left>.km-main-image{
  aspect-ratio:auto!important;object-fit:contain!important;object-position:center!important
 }
}


/* Keep each main photo edge-to-edge horizontally without cropping. On desktop
   the two columns use a photo-proportional width; the viewer grows vertically
   for portrait images, rather than introducing white side bars. */
@media(min-width:801px){
 .km-detail-layout{
  width:var(--km-balanced-desktop-width,var(--km-content-width))!important;
  margin-inline:calc((100% - var(--km-balanced-desktop-width,var(--km-content-width)))/2)!important;
 }
 .km-qc-heading-axis,.km-qc-section,.km-qc-grid{
  width:var(--km-balanced-desktop-width,var(--km-content-width))!important;
  margin-inline:calc((100% - var(--km-balanced-desktop-width,var(--km-content-width)))/2)!important;
 }
}
@media(max-width:800px){
 .km-detail-layout>.km-detail-left>.km-photo-slot,
 .km-detail-layout>.km-detail-left>.km-main-frame,
 .km-detail-layout>.km-detail-left>.km-main-image{
  height:var(--km-mobile-photo-height,var(--km-content-width))!important;
  min-height:var(--km-mobile-photo-height,var(--km-content-width))!important;
  max-height:var(--km-mobile-photo-height,var(--km-content-width))!important;
  aspect-ratio:auto!important;
 }
 .km-detail-layout>.km-detail-left>.km-photo-slot:not(img),
 .km-detail-layout>.km-detail-left>.km-main-frame:not(img){display:block!important}
 .km-detail-layout>.km-detail-left .km-photo-slot .km-photo-inner,
 .km-detail-layout>.km-detail-left .km-main-frame .km-photo-inner,
 .km-detail-layout>.km-detail-left .km-photo-slot .km-main-frame{
  display:block!important;width:100%!important;height:100%!important;min-height:0!important;max-height:100%!important;aspect-ratio:auto!important
 }
 .km-detail-layout>.km-detail-left .km-photo-slot:not(img) .km-main-image,
 .km-detail-layout>.km-detail-left .km-main-frame:not(img) .km-main-image{
  width:100%!important;height:100%!important;min-height:0!important;max-height:100%!important;aspect-ratio:auto!important;object-fit:contain!important
 }
}

`;
  const layouts='.detail-layout,.product-detail,.detail-grid,.detail';
  const sell='.seller-thumbs,.seller-gallery .thumbs,.seller-gallery .gallery-track,.gallery-strip,.thumbnails,.thumbs,.detail-thumbs,.seller-gallery-strip,.gallery-thumbs,[data-seller-thumbs]';
  const styleSection='.product-styles,.gallery-styles,.style-photos,.pages-style-photos,.style-section,.variant-section,.style-gallery,.product-variants';
  const styleGrid='.product-style-grid,.pages-style-grid,.style-grid,.styles-grid,.variant-grid,.style-thumbs,.variant-thumbs,.qc-grid,.qcgrid,.style-photos-grid,.qc-gallery';
  const qcGrid='.qc-grid,.qcgrid,.qc-images,.qc-photos,.qc-photo-grid,.qc-list,.qc>.grid,.reference-grid,.section>.refs,.detail-qc>.cards,.qc-panel>.qc-gallery';
  const section='.qc-section,.qc-panel,.qc-gallery,.qc,.reference-section,section';
  const isReact=()=>!!doc.querySelector('[id="__next"],script[src*="/_next/"],script[src*="/assets/index-"]');
  const tag=(el,cls)=>{if(el)el.classList.add(cls)};
  const platformByDomain={
    hipobuy:['hipobuy.com'],usfans:['usfans.com'],litbuy:['litbuy.com'],joyagoo:['joyagoo.com'],
    oopbuy:['oopbuy.com'],cssbuy:['cssbuy.com','cssb.uy'],lovegobuy:['lovegobuy.com'],
    kakobuy:['kakobuy.com','ikako.vip'],superbuy:['superbuy.com'],sugargoo:['sugargoo.com'],
    vigorbuy:['vigorbuy.com'],orientdig:['orientdig.com'],ootdbuy:['ootdbuy.com'],
    lolobuy:['lolobuy.com'],pikobuy:['pikobuy.com']
  };
  const copyLabels={en:['Copy Weidian link','Copied'],zh:['复制微店链接','已复制'],de:['Weidian-Link kopieren','Kopiert'],fr:['Copier le lien Weidian','Copié'],es:['Copiar enlace de Weidian','Copiado'],it:['Copia link Weidian','Copiato'],pt:['Copiar link Weidian','Copiado'],nl:['Weidian-link kopiëren','Gekopieerd'],pl:['Kopiuj link Weidian','Skopiowano'],ru:['Копировать ссылку Weidian','Скопировано'],uk:['Копіювати посилання Weidian','Скопійовано'],tr:['Weidian bağlantısını kopyala','Kopyalandı'],ar:['نسخ رابط Weidian','تم النسخ'],ja:['Weidianリンクをコピー','コピー済み'],ko:['Weidian 링크 복사','복사됨'],vi:['Sao chép liên kết Weidian','Đã sao chép'],th:['คัดลอกลิงก์ Weidian','คัดลอกแล้ว'],id:['Salin tautan Weidian','Disalin'],ms:['Salin pautan Weidian','Disalin'],sv:['Kopiera Weidian-länk','Kopierad'],da:['Kopiér Weidian-link','Kopieret'],no:['Kopier Weidian-lenke','Kopiert'],fi:['Kopioi Weidian-linkki','Kopioitu'],cs:['Kopírovat odkaz Weidian','Zkopírováno'],ro:['Copiază linkul Weidian','Copiat'],el:['Αντιγραφή συνδέσμου Weidian','Αντιγράφηκε'],he:['העתקת קישור Weidian','הועתק'],hu:['Weidian-link másolása','Másolva']};
  const directChild=(el,right)=>{while(el&&el.parentElement!==right){el=el.parentElement}return el};
  const ownPurchase=(a,hosts)=>{
    try{const u=new URL(a.getAttribute('href'),location.href),h=u.hostname.toLowerCase();
      return hosts.some(x=>h===x||h.endsWith('.'+x))&&!/register|sign.?up|login|passport|member\/register/i.test(u.pathname+u.search)&&(/product|goods|item|\/buy\b|url=|productlink|producturl/i.test(u.pathname+u.search)||a.matches('.purchase,.purchase-cta,.buy-button,.primary-button'));
    }catch{return false}
  };
  const copyControl=e=>e.matches('.km-copy-fallback,.copy,.copy-button,.copy-link,.copy-btn,[data-copy],[data-copy-url],[data-action*="copy"],[data-action*="clipboard"]')||/copy|clipboard|复制|copiar|copi[ae]|kopie|kopir|скоп|копир|คัดลอก|sao chép|salin|نسخ|コピー|복사|kopyala|kopiuj|másol/i.test([e.getAttribute('aria-label'),e.getAttribute('title'),e.textContent].join(' '));
  function weidianSource(right,buy){
    for(const a of [...right.querySelectorAll('a[href*="weidian.com/item.html"]')].filter(x=>{try{return new URL(x.href).hostname.endsWith('weidian.com')}catch{return false}}).concat(buy?[buy]:[])){
      if(a.closest('.km-style-grid'))continue;
      let h=a.getAttribute('href')||'';for(let i=0;i<2;i++){try{h=decodeURIComponent(h)}catch{break}}
      const m=h.match(/weidian\.com\/item\.html[^\s#]*?[?&]itemID=(\d{8,12})/i);
      if(m)return 'https://weidian.com/item.html?itemID='+m[1];
    }
    if(buy){const u=new URL(buy.href),p=u.pathname,s=u.searchParams;let m=p.match(/(?:item-micro-|product\/(?:weidian|2|3)\/)(\d{8,12})(?:\D|$)/i);
      if(!m&&/weidian/i.test(u.href)){const k=s.get('id')||s.get('itemID')||s.get('productId');if(/^\d{8,12}$/.test(k||''))m=[k,k]}
      if(m)return 'https://weidian.com/item.html?itemID='+m[1];}
    // An explicit marketplace identifier is safe; do not use the local catalog ID.
    for(const e of right.querySelectorAll('dl,.source-id,.detail-reference,.listing-ref,.detail-facts,.detail-data,.detail-meta,.notice')){
      const t=e.textContent||'',m=t.match(/(?:Weidian\s*(?:item\s*)?ID|Marketplace\s*(?:item\s*)?ID|微店商品ID|微店ID)\s*[:：#]?\s*(\d{8,12})/i);
      if(m)return 'https://weidian.com/item.html?itemID='+m[1];
    }
    return '';
  }
  function cleanInfo(right){
    const hostname=location.hostname.replace(/^www\./,'');
    const hosts=Object.entries(platformByDomain).find(([k])=>hostname.startsWith(k))?.[1]||[];
    if(!hosts.length)return;
    let h=right.querySelector('h1');
    if(!h){const external=right.closest('main')?.querySelector('h1');if(external&&!right.contains(external)){h=doc.createElement('h1');h.className='km-local-title';h.textContent=external.textContent;right.prepend(h);tag(external,'km-clean-hidden')}}
    if(!h)return;
    const price=right.querySelector('.detail-price,.big-price,.price,.money,.product-price,.price-value,[data-price]')||
      [...right.children].find(e=>e!==h&&e.matches('p,span,div')&&e.textContent.trim().length<40&&/(?:USD|EUR|GBP|CNY|JPY|CAD|AUD|[$€£¥₹₽]|美元|人民币)\s*\d|\d[\d., ]*\s*(?:USD|EUR|GBP|CNY|JPY|CAD|AUD|[$€£¥₹₽]|美元)/i.test(e.textContent));
    const style=right.querySelector('.km-style-grid');
    const buy=[...right.querySelectorAll('a[href]')].find(a=>!style?.contains(a)&&ownPurchase(a,hosts));
    let copy=[...right.querySelectorAll('button,a[role="button"],[data-copy],[data-copy-url]')].find(e=>!style?.contains(e)&&copyControl(e)&&!e.matches('.km-copy-fallback'));
    const source=weidianSource(right,buy);
    if(source){
      copy=right.querySelector('.km-copy-fallback');
      if(!copy){copy=doc.createElement('button');copy.type='button';copy.className='km-copy-fallback';right.append(copy);
        copy.addEventListener('click',async()=>{const url=copy.dataset.source,lang=(doc.documentElement.lang||'en').split('-')[0],labels=copyLabels[lang]||copyLabels.en;try{await navigator.clipboard.writeText(url);copy.textContent=labels[1];setTimeout(()=>{if(copy.isConnected)copy.textContent=labels[0]},1500)}catch{window.prompt(labels[0],url)}});
      }
      copy.dataset.source=source;const l=(doc.documentElement.lang||'en').split('-')[0];if(!copy.textContent)copy.textContent=(copyLabels[l]||copyLabels.en)[0];
    }
    // Keep only the existing title, verified price, this site's purchase link, original link copy,
    // and the existing style gallery. Never infer an affiliate target from another agent's link.
    for(const e of right.querySelectorAll('.km-clean-control')){if(e!==buy&&e!==copy){e.classList.remove('km-clean-control','km-clean-buy','km-clean-copy');}}
    const allowed=new Map();
    function mark(e,cls,wrapClass){if(!e)return;const top=directChild(e,right);if(!top)return;tag(e,cls);allowed.set(top,true);if(wrapClass){tag(top,wrapClass);if(top!==e)tag(top,'km-clean-action');}}
    mark(h,'km-clean-title');mark(price,'km-clean-price');tag(directChild(h,right),'km-clean-title-top');if(price)tag(directChild(price,right),'km-clean-price-top');
    mark(buy,'km-clean-control','km-clean-buy-wrap');if(buy)tag(buy,'km-clean-buy');
    mark(copy,'km-clean-control','km-clean-copy-wrap');if(copy)tag(copy,'km-clean-copy');
    if(style){let slot=directChild(style,right);if(slot)allowed.set(slot,true);if(style.previousElementSibling?.matches('h2,h3')&&style.parentElement===right)allowed.set(style.previousElementSibling,true)}
    for(const e of right.children){if(e.matches('script,style'))continue;if(allowed.has(e)){e.classList.remove('km-clean-hidden');}else tag(e,'km-clean-hidden')}
    // Inside shared button wrappers, keep the permitted actions only.
    for(const e of right.querySelectorAll('.km-clean-action'))for(const x of e.querySelectorAll('a[href],button,select,input,summary'))if(x!==buy&&x!==copy&&!x.contains(buy)&&!x.contains(copy))tag(x,'km-clean-hidden');
  }


  const photoLayoutWidths=new WeakMap();
  const put=(node,key,value)=>{if(node.style.getPropertyValue(key)!==value)node.style.setProperty(key,value)};
  function fillStyleRows(grid,root,left,right,main){
    if(!root||!left||!right||!main)return;
    const loaded=main.complete&&main.naturalWidth>0&&main.naturalHeight>0;
    const previous=photoLayoutWidths.get(root);
    const ratio=loaded?main.naturalWidth/main.naturalHeight:(previous?.ratio||1);
    if(window.innerWidth<=800){
      const w=left.clientWidth;if(w>0)put(root,'--km-mobile-photo-height',Math.ceil(w/ratio)+'px');
      return;
    }
    // Refit when the selected photo's intrinsic ratio changes.
    let basis=photoLayoutWidths.get(root);
    if(!basis||basis.path!==location.pathname||(loaded&&Math.abs((basis.ratio||1)-ratio)>0.005)||(!basis.loaded&&loaded)){
      basis={path:location.pathname,loaded,ratio,width:Math.max(310,Math.min(420,Math.round(360*ratio)))};
      photoLayoutWidths.set(root,basis);
    }
    const available=Math.max(310,Math.floor((doc.documentElement.clientWidth-68)/2));
    const col=Math.min(basis.width,available),total=col*2+28;
    put(root,'--km-balanced-desktop-width',total+'px');
    put(doc.documentElement,'--km-balanced-desktop-width',total+'px');
    const count=grid?[...grid.children].filter(e=>e.matches('img')||e.querySelector('img')).length:0;
    const width=grid?.clientWidth||Math.max(1,col-8),gap=8;
    const row=Math.min(88,Math.max(48,Math.floor((width-gap*3)/4)));
    const cols=Math.max(1,Math.min(6,Math.floor((width+gap)/(row+gap))));
    const rows=Math.min(2,Math.ceil(count/cols)),box=rows?row*rows+gap*(rows-1):0;
    const slot=grid&&directChild(grid,right),style=getComputedStyle(right),flexGap=parseFloat(style.rowGap)||10;
    const visible=[...right.children].filter(e=>{const s=getComputedStyle(e);return s.display!=='none'&&s.position!=='absolute'&&s.position!=='fixed'&&!e.matches('script,style')});
    const other=visible.filter(e=>e!==slot).reduce((v,e)=>v+e.getBoundingClientRect().height,0);
    const hasRail=!!left.querySelector('.km-seller-strip');
    root.classList.toggle('km-no-seller-rail',!hasRail);
    const rail=hasRail?80:0,reserve=hasRail?8:0;
    const natural=other+box+flexGap*Math.max(0,visible.length-1)+(grid?4:0)+reserve+34;
    // At least the natural image height at the full inner width: the photo
    // can never be forced narrower by a too-short frame.
    const photoMin=Math.ceil(col/ratio)+2;
    const panel=Math.ceil(Math.max(natural,photoMin+rail)),photo=panel-rail;
    put(root,'--km-detail-height',panel+'px');put(root,'--km-photo-height',photo+'px');
    if(grid){
      put(right,'--km-style-cols',String(cols));put(right,'--km-style-row',row+'px');put(right,'--km-style-box',box+'px');put(right,'--km-copy-space','0px');
    }
  }

  let activeStylePreview=null;
  const imageURL=value=>{
    if(!value||!String(value).trim())return '';
    const v=String(value).trim();
    if(/^data:image\//i.test(v)||/^blob:/i.test(v))return v;
    if(!/^(?:https?:\/\/|\/|\.\.?\/)|\.(?:avif|webp|png|jpe?g|gif|bmp)(?:[?#]|$)/i.test(v))return '';
    try{const u=new URL(v,location.href);return /^https?:$/.test(u.protocol)?u.href:''}catch{return ''}
  };
  function getStyleImage(tile,img){
    const link=img.closest('a[href]')||tile.closest('a[href]');
    for(const node of [tile,img,link])if(node){
      for(const name of ['data-full','data-full-src','data-original','data-large','data-large-src','data-image','data-photo']){
        const url=imageURL(node.getAttribute(name));if(url)return url;
      }
    }
    if(link&&(link.hasAttribute('data-photo')||link.hasAttribute('data-gallery')||/\.(avif|webp|png|jpe?g|gif)(?:[?#]|$)/i.test(link.getAttribute('href')||''))){
      const url=imageURL(link.getAttribute('href'));if(url)return url;
    }
    return imageURL(img.getAttribute('data-src'))||imageURL(img.currentSrc)||imageURL(img.getAttribute('src'));
  }
  function clearStylePreview(restore=true){
    const state=activeStylePreview;if(!state)return;activeStylePreview=null;
    state.tile?.classList.remove('km-style-selected');state.tile?.removeAttribute('aria-current');
    if(restore)for(const [node,name,old] of state.attrs){if(!node.isConnected)continue;if(old===null)node.removeAttribute(name);else node.setAttribute(name,old)}
  }
  function chooseStyle(tile,grid){
    const root=grid.closest('.km-detail-layout'),left=root?.querySelector('.km-detail-left');
    const main=left?.querySelector('.km-main-image')||(left?.matches('img.km-main-image')?left:null);
    const img=tile.matches('img')?tile:tile.querySelector('img');
    if(!main||!img)return false;
    const url=getStyleImage(tile,img);if(!url)return false;
    clearStylePreview(true);
    const attrs=[],save=(node,name,value)=>{attrs.push([node,name,node.getAttribute(name)]);if(value===null)node.removeAttribute(name);else node.setAttribute(name,value)};
    const link=main.closest('a[href]');
    if(link&&(link.hasAttribute('data-photo')||link.hasAttribute('data-gallery')||/\.(avif|webp|png|jpe?g|gif)(?:[?#]|$)/i.test(link.getAttribute('href')||''))){
      save(link,'href',url);
      if(imageURL(link.getAttribute('data-photo')))save(link,'data-photo',url);
    }
    const picture=main.closest('picture');
    if(picture)for(const source of picture.querySelectorAll('source[srcset]'))save(source,'srcset',null);
    const refit=()=>{if(main.isConnected&&grid.isConnected&&imageURL(main.getAttribute('src'))===url)fillStyleRows(grid,root,left,grid.closest('.km-detail-right'),main)};
    main.addEventListener('load',refit,{once:true});
    save(main,'srcset',null);save(main,'sizes',null);save(main,'src',url);
    if(typeof main.decode==='function')main.decode().then(refit,()=>schedule());
    requestAnimationFrame(refit);schedule();
    if(img.alt)save(main,'alt',img.alt);
    tile.classList.add('km-style-selected');tile.setAttribute('aria-current','true');
    activeStylePreview={root,left,main,tile,attrs};
    if(window.innerWidth<=800){const frame=main.closest('.km-photo-slot')||main;const rect=frame.getBoundingClientRect();if(rect.top<0||rect.bottom>window.innerHeight)frame.scrollIntoView({block:'start',behavior:'smooth'})}
    return true;
  }
  function styleTileFrom(target){
    if(!(target instanceof Element))return null;
    const grid=target.closest('.km-detail-right .km-style-grid');if(!grid)return null;
    const tile=directChild(target,grid);
    return tile&&(tile.matches('img')||tile.querySelector('img'))?{tile,grid}:null;
  }
  function onGalleryClick(event){
    const hit=styleTileFrom(event.target);
    if(hit&&chooseStyle(hit.tile,hit.grid)){event.preventDefault();event.stopImmediatePropagation();return}
    if(activeStylePreview&&event.target instanceof Element){
      const target=event.target,state=activeStylePreview;
      if(!state.main.isConnected){clearStylePreview(false);return}
      const rail=target.closest('.km-seller-strip');
      const nav=target.closest('.gallery-prev,.gallery-next,.gallery-controls,.gallery-scroll,[data-prev],[data-next],[data-gallery-prev],[data-gallery-next]');
      if(state.left.contains(target)&&(rail||nav)){clearStylePreview(true)}
    }
  }
  function onStyleKey(event){
    if(event.key!=='Enter'&&event.key!==' ')return;
    const hit=styleTileFrom(event.target);
    if(hit&&chooseStyle(hit.tile,hit.grid)){event.preventDefault();event.stopImmediatePropagation()}
  }
  function prepareStyleTiles(grid){
    for(const tile of grid.children){
      if(!(tile.matches('img')||tile.querySelector('img')))continue;
      if(!tile.matches('button,a[href],[role="button"],[tabindex]')&&!tile.querySelector('button,a[href],[role="button"],[tabindex]')){
        tile.setAttribute('tabindex','0');tile.setAttribute('role','button');
      }
    }
  }

  const observedMainImages=new WeakSet();
  const mainSourceObserver=new MutationObserver(schedule);
  let pending=false;
  const observedGalleries=new WeakSet();
  const galleryObserver=typeof ResizeObserver==='function'?new ResizeObserver(schedule):null;
  function apply(){
    pending=false;
    if(!isProduct()||!doc.head||!doc.body)return;
    updateViewport();
    if(!doc.getElementById(id)){const st=doc.createElement('style');st.id=id;st.textContent=css;doc.head.append(st)}
    // Prefer the innermost valid two-column layout; outer .detail wrappers may also contain QC.
    const eligiblePhotoPanel=x=>!x.matches('.qc,.qc-section,.qc-gallery,.detail-qc,.reference-section,.qc-panel')&&!x.querySelector('h1')&&(x.matches('img')||x.querySelector('img'));
    const root=[...doc.querySelectorAll(layouts)].reverse().find(n=>{const children=[...n.children].filter(x=>!['SCRIPT','STYLE'].includes(x.tagName));const info=children.find(x=>x.matches('.detail-info,.detailcopy,.detail-copy,.product-info')||x.querySelector('h1,.detail-price,.big-price,.price,.money'));return !!info&&children.some(x=>x!==info&&eligiblePhotoPanel(x));});
    if(!root)return;
    const kids=[...root.children].filter(x=>!['SCRIPT','STYLE'].includes(x.tagName));
    const right=kids.find(x=>x.matches('.detail-info,.detailcopy,.detail-copy,.product-info'))||kids.find(x=>x.querySelector('h1,.detail-price,.big-price,.price,.money'));
    const left=kids.find(x=>x!==right&&eligiblePhotoPanel(x));
    if(!left||!right)return;
    tag(root,'km-detail-layout');tag(left,'km-detail-left');tag(right,'km-detail-right');tag(right,'km-balanced');
    let main=left.matches('img')?left:left.querySelector('#detail-main,#main-photo,#main-image,#detail-image,.detail-main-img,.cover,.detail-main-image img,.gallery-main img,.detail-image img,.detail-media img,.main-photo img,.mainphoto img')||left.querySelector('img');
    if(main&&main.tagName!=='IMG')main=main.querySelector('img');
    if(main){if(!observedMainImages.has(main)){observedMainImages.add(main);main.addEventListener('load',schedule);mainSourceObserver.observe(main,{attributes:true,attributeFilter:['src','srcset']});}tag(main,'km-main-image');const parent=main.parentElement;if(parent!==left&&parent!==root&&parent.matches('.gallery-main,.detail-image,.detail-media,.detail-main-image,.main-photo,.gallery-cover,.image-frame,.mainphoto,.detail-primary'))tag(parent,'km-main-frame')}
    const strip=left.querySelector(sell);
    const photoTop=main&&directChild(main,left),railTop=strip&&directChild(strip,left);
    if(photoTop&&photoTop!==railTop){tag(photoTop,'km-photo-slot');if(photoTop!==main)tag(photoTop,'km-main-frame');for(let x=main.parentElement;x&&x!==photoTop&&photoTop.contains(x);x=x.parentElement)tag(x,'km-photo-inner')}
    if(railTop&&railTop!==photoTop){tag(railTop,'km-rail-slot');tag(left,'km-has-rail')}
    for(const ch of left.children){if(ch!==photoTop&&ch!==railTop&&ch.matches('p,small,h2,h3,aside')&&!ch.querySelector('img,button,a[href]'))tag(ch,'km-extra-gallery-copy')}

    if(strip){tag(strip,'km-seller-strip');
      if(!isReact()&&!left.querySelector('.seller-gallery-label,.gallery-label,.gallery-top,.km-seller-title,.seller-gallery')&&!strip.previousElementSibling?.matches('h2,h3')){
        const l=(doc.documentElement.lang||'en').toLowerCase().split('-')[0];
        const words={en:'Seller photos',es:'Fotos del vendedor',fr:'Photos du vendeur',de:'Verkäuferfotos',it:'Foto del venditore',pt:'Fotos do vendedor',nl:'Verkopersfoto’s',pl:'Zdjęcia sprzedawcy',ru:'Фото продавца',uk:'Фото продавця',tr:'Satıcı fotoğrafları',ar:'صور البائع',ja:'出品者の写真',ko:'판매자 사진',zh:'卖家图片',vi:'Ảnh người bán',th:'รูปภาพผู้ขาย',id:'Foto penjual',ms:'Foto penjual',sv:'Säljarfoton',da:'Sælgerfotos',no:'Selgerbilder',fi:'Myyjän kuvat',cs:'Fotografie prodejce',ro:'Fotografiile vânzătorului',el:'Φωτογραφίες πωλητή',he:'תמונות המוכר',hi:'विक्रेता की तस्वीरें',hu:'Eladói fotók'};
        const heading=doc.createElement('h2');heading.className='km-seller-title';heading.textContent=words[l]||words.en;strip.before(heading);
      }
      if(!isReact()&&strip.children.length>1&&!left.querySelector('.gallery-controls,.gallery-prev,.gallery-next,.gallery-scroll,.km-seller-nav,[data-prev],[data-next]')){
        const nav=doc.createElement('div');nav.className='km-seller-nav';
        for(const [d,label] of [[-1,'‹'],[1,'›']]){const b=doc.createElement('button');b.type='button';b.textContent=label;b.title=label;b.setAttribute('aria-label',label);b.addEventListener('click',()=>strip.scrollBy({left:d*Math.max(strip.clientWidth*.75,80),behavior:'smooth'}));nav.append(b)}
        strip.after(nav);
      }
    }
    for(const s of doc.querySelectorAll(styleSection)){
      const grid=s.querySelector(styleGrid);if(!grid||!grid.querySelector('img'))continue;
      tag(s,'km-style-section');tag(grid,'km-style-grid');
      if(!right.contains(s)&&!isReact()&&!s.contains(root)&&!s.closest('.km-detail-left'))right.append(s);
    }
    // Litbuy/KakoBuy use direct style rails; Oopbuy/Sugargoo use a dedicated
    // photo-group/detail-strip inside the right-hand column.
    if(!right.querySelector('.km-style-grid')){
      const nested=right.querySelector('.photo-group .thumbs,.detail-strip .thumbs');
      if(nested?.querySelector('img')){
        const group=nested.closest('.photo-group,.detail-strip');
        tag(group,'km-style-section');tag(nested,'km-style-grid');
      }else{
        const standalone=right.querySelector(':scope > .thumbs,:scope > .gallery-thumbs--style');
        if(standalone?.querySelector('img')){
          tag(standalone,'km-style-grid');tag(standalone,'km-style-standalone');
          if(standalone.previousElementSibling?.matches('h2,h3'))tag(standalone.previousElementSibling,'km-style-heading');
        }
      }
    }
    const actualStyle=right.querySelector('.km-style-grid');
    if(actualStyle){
      tag(right,'km-balanced');
      let slot=actualStyle;while(slot.parentElement!==right&&slot.parentElement)slot=slot.parentElement;
      tag(slot,'km-style-slot');
      // Legacy pagination is redundant when every style tile is already rendered
      // in the scrollable two-row grid. Keep pagination on genuinely paged galleries.
      if(slot.querySelector('.style-paging')&&actualStyle.children.length>0){
        const allRendered=[...actualStyle.children].every(e=>!e.hidden&&getComputedStyle(e).display!=='none');
        slot.classList.toggle('km-scroll-style',allRendered);
      }
      for(let node=actualStyle.parentElement;node&&node!==slot&&node!==right;node=node.parentElement)tag(node,'km-style-chain');
      // Do not show the descriptive/footer blocks after the style gallery. Interactive
      // purchase/utility controls remain available before the style block through CSS ordering.
      const textOnly=e=>e.matches('p,small,div,aside,footer,section,span,dl,details')&&!e.matches('details')&&!e.querySelector('a,button,input,select,textarea,img,h1,[role="button"],[tabindex]')&&!e.matches('[role="button"],[tabindex]');
      for(let e=slot.nextElementSibling;e;e=e.nextElementSibling){if(textOnly(e))tag(e,'km-style-follow')}
      for(let e=actualStyle.nextElementSibling;e;e=e.nextElementSibling){if(textOnly(e))tag(e,'km-style-follow')}
    }
    cleanInfo(right);
    fillStyleRows(actualStyle,root,left,right,main);
    if(actualStyle){
      prepareStyleTiles(actualStyle);

      if(galleryObserver){for(const x of [right,actualStyle,actualStyle.parentElement]){if(x&&!observedGalleries.has(x)){observedGalleries.add(x);galleryObserver.observe(x)}}}
    }
    for(const section of doc.querySelectorAll('main .decision-section,main .agent-picker,main .other-agents,main .other-platforms,main .agent-links,main .platform-picker,main .other-agent-picker'))if(!section.contains(root)&&!section.contains(right)&&!section.querySelector('.km-clean-buy'))tag(section,'km-clean-hidden');
    for(const qcSection of doc.querySelectorAll('.qc-section,.qc-panel,.detail-qc,.reference-section,section[id*="qc"],section[id*="reference"]')){
      if(!qcSection.contains(root)&&!qcSection.closest('.km-detail-layout,.km-style-section')&&!qcSection.matches('.km-style-section')){
        const heading=qcSection.querySelector('h2,h3,h4,.qc-heading,.section-heading,.section-title');
        if(heading)renameQCHeading(heading);
      }
    }
    for(const grid of doc.querySelectorAll(qcGrid)){
      if(grid.closest(styleSection)||grid.classList.contains('km-style-grid')||!grid.querySelector('img'))continue;
      for(const child of grid.children){child.classList.toggle('km-qc-tile',child.matches('img')||child.querySelectorAll('img').length===1)}
      renameQCHeading(qcHeadingFor(grid,root));
      tag(grid,'km-qc-grid');const sec=grid.parentElement?.closest(section)||grid.closest(section);if(sec&&!sec.contains(root))tag(sec,'km-qc-section');else {let e=grid.previousElementSibling;for(let n=0;e&&n<3;n++,e=e.previousElementSibling){if(e.matches('h2,h3,.qc-heading,.section-heading,.section-title')){tag(e,'km-qc-heading-axis');break}if(e.matches('p'))tag(e,'km-qc-heading-axis')}}
    }
  }

  const qcTitles={
    en:'QC Photos',zh:'QC 图片',de:'QC-Fotos',fr:'Photos QC',es:'Fotos QC',it:'Foto QC',pt:'Fotos QC',nl:'QC-foto’s',
    pl:'Zdjęcia QC',ru:'Фото QC',uk:'Фото QC',tr:'QC Fotoğrafları',ar:'صور QC',ja:'QC 写真',ko:'QC 사진',
    vi:'Ảnh QC',th:'รูปภาพ QC',id:'Foto QC',ms:'Foto QC',sv:'QC-bilder',da:'QC-billeder',no:'QC-bilder',
    fi:'QC-kuvat',cs:'Fotografie QC',ro:'Fotografii QC',el:'Φωτογραφίες QC',he:'תמונות QC',hu:'QC-fotók',hi:'QC फ़ोटो'
  };
  function qcTitleText(){
    let lang=(new URLSearchParams(location.search).get('lang')||doc.documentElement.lang||'en').toLowerCase().split(/[-_]/)[0];
    return qcTitles[lang]||qcTitles.en;
  }
  function renameQCHeading(heading){
    if(!heading||heading.closest('.km-detail-layout,.km-style-section'))return;
    const target=heading.matches('h2,h3,h4')?heading:heading.querySelector('h2,h3,h4')||heading;
    const label=qcTitleText();
    // QC labels are translated by this layout, not by competing browser/site translators.
    if(target.getAttribute('translate')!=='no')target.setAttribute('translate','no');
    if(!target.classList.contains('notranslate'))target.classList.add('notranslate');
    if(target.hasAttribute('data-t'))target.removeAttribute('data-t');
    const hasControls=!!target.querySelector('a[href],button,select,input,[class*="count"],[data-count]');
    if(!hasControls&&target.querySelector('[data-t]'))target.textContent=label;
    if(target.textContent.trim()===label)return;
    // Keep interactive controls in heading wrappers; change only the heading text.
    if(target.querySelector('a[href],button,select,input,[class*="count"],[data-count]')){
      const node=[...target.childNodes].find(n=>n.nodeType===3&&n.textContent.trim());
      if(node){if(node.textContent!==label+' ')node.textContent=label+' ';}
      else{const title=target.querySelector('.title,.heading-label,.section-title-text');if(title&&title.textContent!==label)title.textContent=label}
    }else target.textContent=label;
  }
  function qcHeadingFor(grid,root){
    const sec=grid.closest('.qc-section,.qc-panel,.detail-qc,.reference-section,.qc,section[id*="qc"],section[id*="reference"]');
    if(sec&&!sec.contains(root)){
      const heading=sec.querySelector('h2,h3,h4,.qc-heading,.section-heading,.section-title');
      if(heading)return heading;
    }
    for(let node=grid;node&&node!==root&&node!==doc.body;node=node.parentElement){
      for(let prev=node.previousElementSibling,n=0;prev&&n<4;prev=prev.previousElementSibling,n++){
        if(prev.matches('h2,h3,h4,.qc-heading,.section-heading,.section-title'))return prev;
        if(prev.matches('.section-head,.section-header,.qc-header,.qc-head,.heading,.section-title-row,header')){
          const h=prev.querySelector('h2,h3,h4,.qc-heading,.section-heading,.section-title');
          if(h)return h;
        }
      }
      if(node.matches('section,.qc-section,.qc-panel,.detail-qc,.reference-section'))break;
    }
    return null;
  }

  function schedule(){if(isProduct()&&!pending){pending=true;requestAnimationFrame(apply)}}
  function updateViewport(){const w=doc.documentElement.clientWidth;if(w>0){const v=w+'px';if(doc.documentElement.style.getPropertyValue('--km-viewport-width')!==v)doc.documentElement.style.setProperty('--km-viewport-width',v)}}
  function start(){window.addEventListener('click',onGalleryClick,true);window.addEventListener('keydown',onStyleKey,true);doc.addEventListener('load',e=>{if(e.target?.matches?.('.km-main-image'))schedule()},true);schedule();window.addEventListener('resize',()=>{if(isProduct()){updateViewport();schedule()}},{passive:true});new MutationObserver(schedule).observe(doc.documentElement,{childList:true,subtree:true});}
  if(doc.readyState==='loading')doc.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();
