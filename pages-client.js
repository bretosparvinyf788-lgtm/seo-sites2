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
  const isProduct=()=>/\/(?:product|products)\/\d+(?:\/|$)/i.test(location.pathname);
  const doc=document;
  const id='km-product-layout-v2';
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
`;
  const layouts='.detail-layout,.product-detail,.detail-grid,.detail';
  const sell='.seller-thumbs,.gallery-strip,.thumbnails,.thumbs,.detail-thumbs,.seller-gallery-strip,.gallery-thumbs,[data-seller-thumbs]';
  const styleSection='.product-styles,.gallery-styles,.style-photos,.pages-style-photos,.style-section,.variant-section,.style-gallery,.product-variants';
  const styleGrid='.pages-style-grid,.style-grid,.styles-grid,.variant-grid,.style-thumbs,.variant-thumbs,.qc-grid,.qcgrid,.style-photos-grid';
  const qcGrid='.qc-grid,.qcgrid,.qc-images,.qc-photos,.qc-photo-grid,.qc-list,.qc>.grid,.reference-grid';
  const section='.qc-section,.qc-panel,.qc-gallery,.qc,.reference-section,section';
  const isReact=()=>!!doc.querySelector('[id="__next"],script[src*="/_next/"],script[src*="/assets/index-"]');
  const tag=(el,cls)=>{if(el)el.classList.add(cls)};
  let pending=false;
  function apply(){
    pending=false;
    if(!isProduct()||!doc.head||!doc.body)return;
    if(!doc.getElementById(id)){const st=doc.createElement('style');st.id=id;st.textContent=css;doc.head.append(st)}
    const root=[...doc.querySelectorAll(layouts)].find(n=>{const children=[...n.children].filter(x=>!['SCRIPT','STYLE'].includes(x.tagName));return children.length>=2&&children.some(x=>x.matches('img')||x.querySelector('img'))&&children.some(x=>x.matches('.detail-info,.detailcopy,.detail-copy,.product-info')||x.querySelector('h1,.detail-price,.big-price,.price'))});
    if(!root)return;
    const kids=[...root.children].filter(x=>!['SCRIPT','STYLE'].includes(x.tagName));
    const right=kids.find(x=>x.matches('.detail-info,.detailcopy,.detail-copy,.product-info'))||kids.find(x=>x.querySelector('h1,.detail-price,.big-price,.price'));
    const left=kids.find(x=>x!==right&&(x.matches('img')||x.querySelector('img')));
    if(!left||!right)return;
    tag(root,'km-detail-layout');tag(left,'km-detail-left');tag(right,'km-detail-right');tag(right,'km-balanced');
    let main=left.matches('img')?left:left.querySelector('#detail-main,#main-photo,#main-image,#detail-image,.detail-main-img,.cover,.detail-main-image img,.gallery-main img,.detail-image img,.detail-media img,.main-photo img,.mainphoto img')||left.querySelector('img');
    if(main&&main.tagName!=='IMG')main=main.querySelector('img');
    if(main){tag(main,'km-main-image');const parent=main.parentElement;if(parent!==left&&parent!==root&&parent.matches('.gallery-main,.detail-image,.detail-media,.detail-main-image,.main-photo,.gallery-cover,.image-frame,.mainphoto'))tag(parent,'km-main-frame')}
    const strip=left.querySelector(sell);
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
    // On the original OrientDig layout the style rail is a direct child rather than a section.
    if(!right.querySelector('.km-style-grid')){
      const orientGrid=right.querySelector(':scope > .thumbs');
      if(orientGrid?.querySelector('img')){
        tag(orientGrid,'km-style-grid');tag(orientGrid,'km-style-standalone');
        if(orientGrid.previousElementSibling?.matches('h2,h3'))tag(orientGrid.previousElementSibling,'km-style-heading');
      }
    }
    const actualStyle=right.querySelector('.km-style-grid');
    if(actualStyle){
      tag(right,'km-balanced');
      let slot=actualStyle;while(slot.parentElement!==right&&slot.parentElement)slot=slot.parentElement;
      tag(slot,'km-style-slot');
      // Do not show the descriptive/footer blocks after the style gallery. Interactive
      // purchase/utility controls remain available before the style block through CSS ordering.
      const textOnly=e=>e.matches('p,small,div,aside,footer,section,span,dl,details')&&!e.matches('details')&&!e.querySelector('a,button,input,select,textarea,img,h1,[role="button"],[tabindex]')&&!e.matches('[role="button"],[tabindex]');
      for(let e=slot.nextElementSibling;e;e=e.nextElementSibling){if(textOnly(e))tag(e,'km-style-follow')}
      for(let e=actualStyle.nextElementSibling;e;e=e.nextElementSibling){if(textOnly(e))tag(e,'km-style-follow')}
    }
    for(const grid of doc.querySelectorAll(qcGrid)){
      if(grid.closest(styleSection)||grid.classList.contains('km-style-grid')||!grid.querySelector('img'))continue;
      tag(grid,'km-qc-grid');const sec=grid.closest(section);if(sec&&!sec.contains(root))tag(sec,'km-qc-section');
    }
  }
  function schedule(){if(isProduct()&&!pending){pending=true;requestAnimationFrame(apply)}}
  function start(){schedule();new MutationObserver(schedule).observe(doc.documentElement,{childList:true,subtree:true});}
  if(doc.readyState==='loading')doc.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();
