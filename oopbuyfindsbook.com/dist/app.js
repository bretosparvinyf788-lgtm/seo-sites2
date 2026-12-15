const categories = [
  ['shoes','Shoes / Slippers','Browse low-top and high-top sneakers, running shoes, boots, clogs and slides for everyday wear.','M3 14c4 0 5-2 7-7l3 4 6 2c2 1 2 4 0 5H4c-2 0-2-4-1-4Z'],
  ['t-shirts','T-shirts','Find graphic tees, understated logo shirts, long-sleeve tees and lightweight football jerseys.','M8 4 3 7l2 5 3-1v9h8v-9l3 1 2-5-5-3-4 3Z'],
  ['clothing','Fashion Clothing','Shop cropped jackets, collared shirts, crewneck tops and knitwear, including turtlenecks and half-zip sweaters.','M8 4 4 6 2 17h4l2-6v10h8V11l2 6h4L20 6l-4-2-4 4Z'],
  ['hoodies','Hoodies','Browse graphic pullovers, embroidered zip-ups, crewneck sweatshirts and hoodie-and-jogger sets.','M8 8c-1-5 9-5 8 0l4 3 2 9h-4l-2-5v6H8v-6l-2 5H2l2-9 4-3Zm0 0 4 4 4-4'],
  ['pants','Pants / Trousers','Compare straight-leg and wide-leg jeans, cargo trousers, joggers and shorts in cotton, fleece or mesh.','M7 3h10l2 18h-5l-2-11-2 11H5L7 3Z'],
  ['belts','Leather Belts','Find slim and wide belts for jeans or dress outfits, with simple buckles, check patterns and bold logo hardware.','M2 10h5m8 0h7v4h-7m-8 0H2v-4m5-2h8v8H7Zm4 4h4'],
  ['bags','Fashion Bags','Browse compact phone bags, shoulder and crossbody styles, structured top-handle bags, backpacks and larger duffels.','M5 9h14l2 12H3L5 9Zm3 1V7a4 4 0 0 1 8 0v3'],
  ['perfume','Perfume','Explore bottled fragrances for daily wear or evenings, and check each listing for the scent, concentration and bottle size.','M10 3h4v4h-4Zm-2 4h8v4l3 2v8H5v-8l3-2Z'],
  ['electronics','Electronics','Find everyday tech accessories such as phone cases, wireless earbuds with charging cases, game controllers and digital watches.','M3 4h18v12H3Zm5 16h8m-4-4v4'],
  ['other','Other Stuff','Browse small wardrobe accessories such as watches, chain bracelets, embroidered caps, crew socks and balaclavas.','m12 2 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z']
];
const languages = [['en','English'],['de','Deutsch'],['fr','Français'],['es','Español'],['it','Italiano'],['pt','Português'],['nl','Nederlands'],['pl','Polski'],['sv','Svenska'],['da','Dansk'],['no','Norsk'],['fi','Suomi'],['cs','Čeština'],['ro','Română'],['hu','Magyar'],['el','Ελληνικά'],['tr','Türkçe'],['ru','Русский'],['uk','Українська'],['ar','العربية'],['ja','日本語'],['ko','한국어'],['zh-CN','简体中文'],['th','ไทย']];
const usdRates = {USD:1,EUR:.92,GBP:.79,CAD:1.4,AUD:1.54,NZD:1.68,CHF:.88,SEK:10.6,NOK:10.9,DKK:6.87,PLN:3.98,CZK:23.3,HUF:375,RON:4.58,TRY:34,JPY:150,KRW:1400,CNY:7.25,HKD:7.78,SGD:1.35,THB:35,AED:3.67,SAR:3.75,INR:84,BRL:5.8,MXN:20};
const magnify = 'M16 10a6 6 0 1 1-12 0 6 6 0 0 1 12 0Zm-1.5 4.5L21 21';
const icon = d => '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="'+d+'"/></svg>';
const buy = id => 'https://oopbuy.com/product/weidian/'+id+'?inviteCode=M8WW8HUO2';
const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const app = document.querySelector('main');
document.querySelectorAll('.brand img[data-fallback-src]').forEach(img=>{
 const restoreWordmark=()=>{
   img.classList.remove('seasonal-wordmark');
   img.width=108;
   img.height=28;
   img.src=img.dataset.fallbackSrc;
 };
 if(img.complete&&!img.naturalWidth) restoreWordmark();
 else img.addEventListener('error',restoreWordmark,{once:true});
});
const params = new URLSearchParams(location.search);
const parts = location.pathname.split('/').filter(Boolean);
const requested = params.get('lang') || (parts[0]==='lang' ? parts[1] : null) || 'en';
const lang = languages.some(([key]) => key===requested) ? requested : 'en';
let currency='USD';
try {
 const storedCurrency=localStorage.getItem('oop-currency');
 if(Object.hasOwn(usdRates,storedCurrency)) currency=storedCurrency;
} catch {}
let catalog=[], featured=[], dictionary={};
const t = key => dictionary?.[lang]?.[key] || (lang==='zh-CN' ? ({'Featured finds':'精选商品','Product photos':'商品图','Style photos':'款式图','Weidian carousel':'微店轮播图','No images available':'暂无对应图片','QC images unavailable':'暂无可核对的 QC 参考图','Buy on Oopbuy':'在 Oopbuy 购买','Previous':'上一页','Next':'下一页'})[key] : null) || key;
const localizedPage = (path, locale) => locale==='en' ? path : '/lang/'+locale+path;
const link = path => path==='/'||path==='/guide/' ? localizedPage(path,lang) : lang==='en' ? path : path+(path.includes('?')?'&':'?')+'lang='+encodeURIComponent(lang);
const localizedPath = parts[0]==='lang' ? parts.slice(2) : parts;
const isHome = localizedPath.length===0;
const isGuide = localizedPath.length===1 && localizedPath[0]==='guide';
const localPage = isHome ? '/' : isGuide ? '/guide/' : null;
const usdPrice = p => p.price ?? p.cny/usdRates.CNY;
const money = usd => {
  const total = usd*usdRates[currency];
  const format = new Intl.NumberFormat(lang,{style:'currency',currency,currencyDisplay:'narrowSymbol'});
  const pieces = format.formatToParts(total);
  return pieces.find(part=>part.type==='currency').value+pieces.filter(part=>part.type!=='currency'&&part.type!=='literal').map(part=>part.value).join('');
};
const updatePrices = () => app.querySelectorAll('[data-price-usd]').forEach(el=>{
  el.textContent=money(Number(el.dataset.priceUsd));
});
const thumb = p => featured.includes(p.id) ? '/assets/'+p.id+'.webp' : p.image;
const image = (src,alt,attributes='') => '<img src="'+esc(src)+'" alt="'+esc(alt)+'" referrerpolicy="no-referrer" '+attributes+'>';
function card(p){
  const href=esc(link('/product/'+(p.weidianId||p.id)+'/'));
  const src=thumb(p);
  const photo=src&&!src.endsWith('/not_adv.jpg')?image(src,'','loading="lazy"'):'<span class="media-empty">'+esc(t('No images available'))+'</span>';
  const category=esc(t(categories[p.cat][1]));
  return '<a class="card" href="'+href+'"><div class="card-photo">'+photo+'</div><div class="card-copy"><small>'+category+'</small><h3>'+esc(p.name)+'</h3><strong data-price-usd="'+usdPrice(p)+'">'+esc(money(usdPrice(p)))+'</strong></div></a>';
}
const grid = rows => '<div class="grid results-grid">'+rows.map(p=>card(p)).join('')+'</div>';
function search(q, path, sort){
  const locale=lang==='en'?'':'<input type="hidden" name="lang" value="'+esc(lang)+'">';
  const ordering=sort==='recent'?'':'<input type="hidden" name="sort" value="'+esc(sort)+'">';
  return '<form class="search" action="'+esc(path)+'" role="search">'+icon(magnify)+'<input name="q" type="search" aria-label="'+esc(t('Search'))+'" placeholder="'+esc(t('Search sneakers, hoodies, bags…'))+'" value="'+esc(q)+'">'+locale+ordering+'<button class="btn">'+esc(t('Search'))+'</button></form>';
}
function categoryLinks(expanded=false,active=''){
  return '<div class="'+(expanded?'category-list':'categories')+'">'+categories.map(([slug,name,description,shape])=>'<a class="category" '+(active===slug?'aria-current="page" ':'')+'href="'+esc(link('/category/'+slug+'/'))+'" title="'+esc(description)+'"><i>'+icon(shape)+'</i><span>'+esc(t(name))+'</span>'+(expanded?'<small>'+esc(description)+'</small>':'')+'</a>').join('')+'</div>';
}
function head(title,description=''){return '<section class="page-head"><h1>'+esc(title)+'</h1>'+(description?'<p>'+esc(description)+'</p>':'')+'</section>'}
const mediaData = document.getElementById('product-media');
const productMedia = mediaData ? JSON.parse(mediaData.textContent) : {};
const embeddedProduct = productMedia.product;
const isCatalog = parts[0]==='spreadsheet'||parts[0]==='category';
const needsCatalog = isCatalog||(parts[0]==='product'&&!embeddedProduct);
function list(){
  const active = categories.findIndex(([slug])=>slug===parts[1]);
  const cat=categories[active];
  const input=(params.get('q')||'').trim();
  const match=input.match(/[?&]itemID=(\d+)/i) || input.match(/\/product\/weidian\/(\d+)/i);
  const q=(match?.[1]||input).toLowerCase();
  const exactId=match||/^(?:\d{10}|source-\d+)$/.test(q);
  const terms=q.split(/\s+/);
  const order=params.get('sort');
  const sort=order==='low'||order==='high'?order:'recent';
  const filtered=catalog.filter(p=>{
    if(cat&&active!==p.cat) return false;
    if(!q) return true;
    if(exactId) return p.id===q||p.weidianId===q;
    const searchable=(p.name+' '+p.id+' '+(p.weidianId||'')).toLowerCase();
    return terms.every(word=>searchable.includes(word));
  });
  if(sort==='low'||sort==='high') filtered.sort((a,b)=>(usdPrice(a)-usdPrice(b))*(sort==='low'?1:-1));
  else filtered.sort((a,b)=>Number(b.aid||0)-Number(a.aid||0));
  const max=Math.max(1,Math.ceil(filtered.length/36));
  const page=Math.min(max,Math.max(1,parseInt(params.get('page'),10)||1));
  const url=(name,value)=>{const next=new URLSearchParams(params);next.set(name,value);return location.pathname+'?'+next.toString()};
  app.innerHTML=head(q?t('Search results'):cat?t(cat[1]):'Oopbuy '+t('Spreadsheet'),cat?.[2])+search(input,cat?'/category/'+cat[0]+'/':'/spreadsheet/',sort)+'<section class="shop-section"><div class="shop-aisles">'+categoryLinks(false,cat?.[0])+'</div>'+'<div class="filters"><span>'+filtered.length+' '+esc(t('products'))+'</span><select class="control" aria-label="Sort products" id="sort">'+[['recent','Newest first'],['low','Price: low to high'],['high','Price: high to low']].map(([key,label])=>'<option value="'+key+'" '+(sort===key?'selected':'')+'>'+esc(t(label))+'</option>').join('')+'</select></div>'+(filtered.length?grid(filtered.slice((page-1)*36,page*36)):'<p class="empty">'+esc(t('No matching products. Try another search.'))+'</p>')+'</section>'+(max>1?'<nav class="pagination row" aria-label="Pagination">'+(page>1?'<a class="btn" href="'+esc(url('page',page-1))+'">'+esc(t('Previous'))+'</a>':'')+'<span>'+page+' / '+max+'</span>'+(page<max?'<a class="btn" href="'+esc(url('page',page+1))+'">'+esc(t('Next'))+'</a>':'')+'</nav>':'');
  document.querySelector('#sort').onchange = e => {const next=new URL(url('sort',e.target.value),location.origin);next.searchParams.delete('page');location.href=next};
}
function product(p){
  if(!p){app.innerHTML=head('Product not found')+'<a class="text-link" href="'+esc(link('/spreadsheet/'))+'">'+esc(t('View spreadsheet'))+'</a>';return}
  const {variants=[],gallery=[],qc=[]}=productMedia;
  const cover=p.image?.endsWith('/not_adv.jpg') ? '' : p.image;
  const slides=[...variants.slice(0,1),...gallery,...variants.slice(1)];
  if(!slides.length && cover) slides.push(cover);
  const itemId=p.weidianId||p.id;
  const w='https://weidian.com/item.html?itemID='+itemId;
  const photoButton=(src,label,attributes)=>'<button type="button" '+attributes+' aria-label="'+esc(label)+'">'+image(src,'','loading="lazy"')+'</button>';
  const group=(label,images,offset)=>{
    const buttons=images.map((src,i)=>{
      const index=offset(i);
      return photoButton(src,t(label)+' '+(i+1),'data-slide="'+index+'" aria-pressed="'+(index===0)+'"');
    }).join('');
    return '<div class="photo-group" role="group" aria-label="'+esc(t(label))+'"><h2>'+esc(t(label))+'</h2>'+(buttons?'<div class="thumbs">'+buttons+'</div>':'<p class="muted">'+esc(t('No images available'))+'</p>')+'</div>';
  };
  const photo=slides[0]?'<button type="button" class="detail-media" data-view="'+esc(slides[0])+'" aria-label="Open product photo">'+image(slides[0],p.name)+'</button>':'<div class="detail-media"><p class="muted">'+esc(t('No images available'))+'</p></div>';
  const photos='<div class="detail-gallery">'+photo+group('Weidian carousel',gallery,i=>i+Math.min(variants.length,1))+'</div>';
  const styles=group('Style photos',variants,i=>i===0?0:gallery.length+i);
  app.innerHTML='<div class="breadcrumbs"><a class="text-link" href="'+esc(link('/spreadsheet/'))+'">'+esc(t('Spreadsheet'))+'</a> / <a class="text-link" href="'+esc(link('/category/'+categories[p.cat][0]+'/'))+'">'+esc(t(categories[p.cat][1]))+'</a></div><section class="detail">'+photos+'<div class="detail-copy"><h1>'+esc(p.name)+'</h1><div class="detail-price" data-price-usd="'+usdPrice(p)+'">'+esc(money(usdPrice(p)))+'</div><p class="muted">Weidian · '+itemId+'</p><div class="purchase-actions"><a class="btn" href="'+buy(itemId)+'" target="_blank" rel="sponsored noopener">'+esc(t('Buy on Oopbuy'))+'</a><a class="btn purchase-secondary" href="'+esc(w)+'" target="_blank" rel="noopener">View on Weidian</a></div>'+styles+'</div></section><section class="section"><div class="section-head"><h2>'+esc(t('QC reference photos'))+'</h2></div>'+(qc.length?'<div class="refs">'+qc.map((src,i)=>photoButton(src,'Open QC photo '+(i+1),'data-view="'+esc(src)+'"')).join('')+'</div>':'<p class="muted">'+esc(t('QC images unavailable'))+'</p>')+'</section>';
  document.querySelectorAll('[data-slide]').forEach(button=>button.onclick=()=>{
    document.querySelectorAll('[data-slide]').forEach(el=>el.setAttribute('aria-pressed',String(el===button)));
    const main=document.querySelector('.detail-media');
    main.dataset.view=slides[button.dataset.slide];
    main.querySelector('img').src=main.dataset.view;
  });
}
function render(){
 if(isGuide||isHome) return;
 if(parts[0]==='product') product(embeddedProduct||catalog.find(p=>p.id===parts[1]||(p.weidianId||p.id)===parts[1]));
 else if(parts[0]==='categories') app.innerHTML=head(t('Browse categories'))+categoryLinks(true);
 else if(isCatalog) list();
 else app.innerHTML=head('Page not found')+'<a class="text-link" href="'+esc(link('/spreadsheet/'))+'">'+esc(t('View spreadsheet'))+'</a>';
}
const openPicker = id => {
 const active=document.getElementById(id); const was=active.hidden;
 document.querySelectorAll('.options').forEach(p=>{p.hidden=true;document.querySelector('[aria-controls="'+p.id+'"]').setAttribute('aria-expanded','false')});
 if(was){active.hidden=false;document.querySelector('[aria-controls="'+id+'"]').setAttribute('aria-expanded','true')}
};
function showMissingCardPhoto(photo){
 const fallback=document.createElement('span');
 fallback.className='media-empty';
 fallback.textContent=t('No images available');
 photo.replaceWith(fallback);
}
app.addEventListener('error',e=>{
 if(e.target.matches('.card-photo img')) showMissingCardPhoto(e.target);
},true);
function nav(){
 document.documentElement.lang=lang;document.documentElement.dir=lang==='ar'?'rtl':'ltr';
 document.querySelectorAll('[data-t]').forEach(el=>el.textContent=t(el.dataset.t));
 document.querySelectorAll('[data-link]').forEach(el=>el.href=link(el.dataset.link));
 document.querySelector('#language-label').textContent=languages.find(([key])=>key===lang)[1];
 document.querySelector('#currency-label').textContent=currency;
 document.querySelector('#languages').innerHTML=languages.map(([key,n])=>'<button type="button" lang="'+key+'" data-language="'+key+'" aria-pressed="'+(key===lang)+'">'+esc(n)+'</button>').join('');
 document.querySelector('#currencies').innerHTML=Object.keys(usdRates).map(key=>'<button type="button" data-currency="'+key+'" aria-pressed="'+(key===currency)+'">'+key+'</button>').join('');
 document.querySelectorAll('[data-language]').forEach(el=>el.onclick=()=>{
   const target=el.dataset.language;
   const url=new URL(location.href);
   if(localPage){url.pathname=localizedPage(localPage,target);url.searchParams.delete('lang')}
   else if(target==='en')url.searchParams.delete('lang');
   else url.searchParams.set('lang',target);
   location.href=url;
 });
 document.querySelectorAll('[data-currency]').forEach(el=>el.onclick=()=>{
   currency=el.dataset.currency;
   try { localStorage.setItem('oop-currency',currency) } catch {}
   openPicker('currencies');
   nav();
   updatePrices();
   document.querySelector('#currency-label').focus();
 });
}
document.querySelectorAll('.toggle').forEach(el=>el.onclick=()=>openPicker(el.getAttribute('aria-controls')));
document.querySelector('.menu').onclick=e=>{const expanded=document.querySelector('.bar').classList.toggle('open');e.currentTarget.setAttribute('aria-expanded',String(expanded))};
document.querySelectorAll('[data-close]').forEach(el=>el.onclick=()=>el.closest('dialog').close());
document.querySelectorAll('dialog').forEach(el=>el.onclick=e=>{if(e.target===el)el.close()});
document.addEventListener('click',e=>{
 if(!e.target.closest('.picker'))document.querySelectorAll('.options:not([hidden])').forEach(el=>openPicker(el.id));
 const view=e.target.closest('[data-view]');
 if(view){
   const dialog=document.querySelector('#image-dialog');
   dialog.querySelector('img').src=view.dataset.view;
   const full=dialog.querySelector('[data-full-image]');
   if(full)full.href=view.dataset.view;
   dialog.showModal();
 }
});
document.addEventListener('keydown',e=>{
 if(e.key!=='Escape') return;
 const active=document.querySelector('.options:not([hidden])');
 if(!active) return;
 openPicker(active.id);
 document.querySelector('[aria-controls="'+active.id+'"]').focus();
});
const dataVersion=document.currentScript?.dataset.siteDataVersion;
async function json(url){
 const response=await fetch(dataVersion?url+'?v='+dataVersion:url);
 if(!response.ok)throw new Error('Unable to load '+url);
 return response.json();
}
const pageUrl=new URL(location.href);
const isLegacyLanguageUrl=localPage&&pageUrl.searchParams.has('lang');
if(isLegacyLanguageUrl){
 pageUrl.pathname=localizedPage(localPage,lang);
 pageUrl.searchParams.delete('lang');
 location.replace(pageUrl);
}else{
 const catalogRequest=needsCatalog?json('/catalog.json'):Promise.resolve([]);
 const featuredRequest=isCatalog?json('/featured.json').catch(()=>[]):Promise.resolve([]);
 const translationsRequest=lang==='en'?Promise.resolve({}):json('/translations.json').catch(()=>({}));
 Promise.all([catalogRequest,featuredRequest,translationsRequest]).then(values=>{
  [catalog,featured,dictionary]=values;
  nav();
  render();
  if(isHome) updatePrices();
  app.querySelectorAll('.card-photo img').forEach(photo=>{
   if(photo.complete&&!photo.naturalWidth) showMissingCardPhoto(photo);
  });
 }).catch(()=>{
  nav();
  updatePrices();
  const notice=document.createElement('p');
  notice.className='empty';
  notice.textContent='The interactive catalog could not load. Please reload this page.';
  app.append(notice);
 });
}
const analyticsHost=location.hostname.replace(/^www\./,'');
if(!isLegacyLanguageUrl&&analyticsHost==='oopbuyfindsbook.com'){
 const measurementId='G-E317WBD9LM';
 window.dataLayer=window.dataLayer||[];
 function gtag(){window.dataLayer.push(arguments)}
 gtag('js',new Date());gtag('config',measurementId);
 const tag=document.createElement('script');tag.async=true;tag.src='https://www.googletagmanager.com/gtag/js?id='+measurementId;document.head.append(tag);
}
