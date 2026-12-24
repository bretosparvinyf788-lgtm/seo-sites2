'use strict';

const config = window.hipobuyConfig;
const {categories, faq} = window.findsContent;
const languages = Object.entries({
  en:'English',de:'Deutsch',fr:'Français',es:'Español',it:'Italiano',pt:'Português',
  nl:'Nederlands',pl:'Polski',sv:'Svenska',da:'Dansk',no:'Norsk',fi:'Suomi',
  cs:'Čeština',ro:'Română',hu:'Magyar',el:'Ελληνικά',tr:'Türkçe',ru:'Русский',
  uk:'Українська',ar:'العربية',ja:'日本語',ko:'한국어','zh-CN':'简体中文',th:'ไทย'
});
const rates = {
  USD:[1,'$'],EUR:[.92,'€'],GBP:[.79,'£'],CAD:[1.4,'C$'],AUD:[1.54,'A$'],
  NZD:[1.68,'NZ$'],CHF:[.88,'CHF '],SEK:[10.6,'kr '],NOK:[10.9,'kr '],
  DKK:[6.87,'kr '],PLN:[3.98,'zł '],CZK:[23.3,'Kč '],HUF:[375,'Ft '],
  RON:[4.58,'lei '],TRY:[34,'₺'],JPY:[150,'¥'],KRW:[1400,'₩'],CNY:[7.25,'¥'],
  HKD:[7.78,'HK$'],SGD:[1.35,'S$'],THB:[35,'฿'],AED:[3.67,'د.إ '],
  SAR:[3.75,'﷼ '],INR:[84,'₹'],BRL:[5.8,'R$'],MXN:[20,'MX$']
};
const iconPaths = {
  camera:'M4 7h3l2-3h6l2 3h3a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2Z M16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0Z',
  copy:'M8 16H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v3M10 8h9a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-9a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2Z',
  storefront:'M3 9l2-5h14l2 5v2a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0V9h18M5 14v6h14v-6M10 20v-5h4v5',
  menu:'M4 6h16M4 12h16M4 18h16',
  chevron:'m6 9 6 6 6-6',
  previous:'m15 6-6 6 6 6',
  next:'m9 6 6 6-6 6',
  search:'M18 11a7 7 0 1 1-14 0 7 7 0 0 1 14 0Zm-2 5 5 5',
  shoe:'M3 15 7 9l4 2 2-3 3 6 5 1v4H3v-4Zm0 2h18',
  tee:'M8 4 3 7l2 5 3-1v9h8v-9l3 1 2-5-5-3c0 3-8 3-8 0Z',
  coat:'m8 4-4 3-2 11 4 1 2-8v9h8v-9l2 8 4-1-2-11-4-3M12 7v13M8 4l4 3 4-3',
  hoodie:'M8 8V6a4 4 0 0 1 8 0v2l4 3v7h-4v2H8v-2H4v-7l4-3Zm0 0 4 4 4-4M12 12v4',
  pants:'M6 3h12l2 18h-5l-3-12-3 12H4L6 3Zm0 4h12',
  belt:'M3 9h18v6H3zM8 7h7v10H8zm7 5h3',
  bag:'M4 8h16l2 12H2L4 8Zm4 1V6a4 4 0 0 1 8 0v3',
  perfume:'M9 3h6v5H9zM7 11l2-3h6l2 3v10H7zM9 14h6',
  tech:'M6 2h12v20H6zM10 18h4',
  other:'m12 2 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z',
};
const categoryIcons = ['shoe','tee','coat','hoodie','pants','belt','bag','perfume','tech','other'];
const icon = key => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="${iconPaths[key]}"/></svg>`;
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const app = document.querySelector('#app');
const header = document.querySelector('#header');
const footer = document.querySelector('#footer');
const params = new URLSearchParams(location.search);
const path = location.pathname.replace(/index\.html$/, '');
const route = path.split('/')[1];
const imageSearchLabel = 'Image Search';
const nav = [['/','Home'],['/spreadsheet/','Spreadsheet'],['/categories/','Categories'],['/guide/','Buying guide'],['/faq/','FAQ']];
const purchase = id => `https://hipobuy.com/product/weidian/${encodeURIComponent(id)}?inviteCode=${config.inviteCode}`;

function stored(key, area = 'localStorage') {
  try { return window[area].getItem(key); } catch { return null; }
}
function remember(key, value, area = 'localStorage') {
  try { window[area].setItem(key, value); } catch { /* Preferences are optional. */ }
}
let lang = params.get('lang') || stored('hipobuysheetguide-language');
if (!languages.some(([code]) => code === lang)) lang = 'en';
let currency = stored('hipobuysheetguide-currency');
if (!Object.hasOwn(rates,currency)) currency = 'USD';
let dict = {};
let productNames = {};
let requestedLanguage = lang;
const productNameRequests = new Map();
const guideLocaleRequests = new Map();
const guideLocales = {};
const faqLocaleRequests = new Map();
const faqLocales = {};
let catalog = [];
let products = new Map();
let productGallery = null;
let purchasingAgents = [];
let gallerySelection = null;
let columns = stored('hipobuysheetguide-columns') === '3' ? '3' : '4';
let page = Math.max(1, Number.parseInt(params.get('page'),10) || 1);
const guideViewport = matchMedia('(min-width: 760px)');
let guideDevice = stored('hipobuysheetguide-guide-device');
if (!['auto','desktop','mobile'].includes(guideDevice)) guideDevice = 'auto';
if (route === 'guide') guideViewport.addEventListener('change', () => {
  if (guideDevice === 'auto' && catalog.length) render();
});
let photo = null;
let photoBusy = false;
let photoError = '';
const photoStorageKey = 'hipobuysheetguide-photo-v2';
const photoScrollKey = 'hipobuysheetguide-photo-scroll';
try {
  const saved = JSON.parse(stored(photoStorageKey, 'sessionStorage'));
  if (Array.isArray(saved?.ids) && typeof saved.preview === 'string') photo = saved;
} catch { /* Discard invalid session data. */ }
function message(value, replacements = {}) {
  return (dict[lang]?.[value] || value).replace(/\{(\w+)\}/g,
    (token, key) => Object.hasOwn(replacements,key) ? replacements[key] : token);
}
const t = (value, replacements) => esc(message(value,replacements).replaceAll('Sheet Guide','Sheet Guide'));
const localNumber = number => number.toLocaleString(lang);
const productName = product => Object.hasOwn(productNames, product.name) ? productNames[product.name] : product.name;
const labels = c => t(categories[c]?.name || 'Other Stuff');
// Seller-only CNY prices use the same indicative exchange rates as catalog prices.
const productPrice = product => product.price > 0 ? product.price
  : product.sellerPriceCny > 0 ? product.sellerPriceCny / rates.CNY[0] : 0;
const displayPrice = price => {
  if (!(price > 0)) return message('Check on HipoBuy');
  const [rate, symbol] = rates[currency];
  const digits = ['JPY','KRW'].includes(currency) ? 0 : 2;
  return symbol + new Intl.NumberFormat(lang,{minimumFractionDigits:digits,maximumFractionDigits:digits}).format(price * rate);
};

function brand() {
  return '<a class="brand" href="/"><img src="/favicon.png" width="38" height="38" alt=""><span>HipoBuy</span></a>';
}
function join(classes = 'btn primary') {
  return `<a class="${classes}" href="${config.registerUrl}" rel="sponsored noopener" target="_blank">Join HipoBuy</a>`;
}
function headerHtml() {
  const menuOpen = header.classList.contains('open');
  const selectedLanguage = languages.find(([code]) => code === lang)[1];
  header.innerHTML = `<div class="wrap mast-inner">${brand()}
    <button class="btn menu" id="menu" type="button" aria-label="${t("Menu")}" aria-controls="navigation settings" aria-expanded="${menuOpen}">${icon('menu')}</button>
    <nav id="navigation" aria-label="${t("Primary navigation")}">${nav.map(([url,label]) =>
      `<a href="${url}"${path === url || (route === 'category' && url === '/categories/') ? ' aria-current="page"' : ''}>${label === imageSearchLabel ? icon('camera') : ''}${t(label)}</a>`).join('')}</nav>
    <div class="options" id="settings">
      <div class="pick"><button class="btn" type="button" data-panel="language-options" aria-controls="language-options" aria-expanded="false" aria-label="${t('Language')}, ${esc(selectedLanguage)}">${esc(selectedLanguage)}${icon('chevron')}</button>
      <div class="pick-panel" id="language-options" hidden>${languages.map(([code,label]) => `<button type="button" lang="${code}" data-language="${code}" aria-pressed="${lang === code}">${esc(label)}</button>`).join('')}</div></div>
      <div class="pick"><button class="btn" type="button" data-panel="currency-options" aria-controls="currency-options" aria-expanded="false" aria-label="${t('Currency')}, ${currency}">${currency}${icon('chevron')}</button>
      <div class="pick-panel" id="currency-options" hidden>${Object.entries(rates).map(([code,[,symbol]]) => `<button type="button" data-currency="${code}" aria-pressed="${currency === code}">${code} ${esc(symbol.trim())}</button>`).join('')}</div></div>
      ${join()}
    </div></div>`;
}
function footerHtml() {
  footer.innerHTML = `<div class="wrap"><div class="foot-inner">${brand()}<div class="foot-links">
    <a href="/spreadsheet/">${t('Spreadsheet')}</a><a href="/categories/">${t('Categories')}</a><a href="/faq/">${t('FAQ')}</a>
    ${join('')}
    </div></div><p class="disclosure">${t("Independent product directory. Some links contain our HipoBuy referral code.")} ${t('Catalog and reference photos from {site}.').replace('{site}','<a href="https://kakobuymake.com">kakobuymake.com</a>')}</p></div>`;
}
function searchBar(value = '') {
  return `<form class="search" action="/spreadsheet/" role="search">${icon('search')}
    ${params.has('lang') || lang !== 'en' ? `<input name="lang" type="hidden" value="${esc(lang)}">` : ''}
    <input name="q" type="search" aria-label="${t('Search')}" placeholder="${t('Search sneakers, hoodies, bags…')}" value="${esc(value)}">
    <button type="submit" class="btn primary">${t('Search')}</button></form>`;
}
function categoryList({active = -1, showIcons = true} = {}) {
  return `<div class="categories" role="navigation" aria-label="${t('Browse categories')}">${categories.map(({name},idx) =>
    `<a class="category" href="/category/${idx}/"${idx === active ? ' aria-current="page"' : ''}>${showIcons ? icon(categoryIcons[idx]) : ''}
    <span>${t(name)}</span></a>`).join('')}</div>`;
}
function categoryDescriptions() {
  return `<section class="section category-descriptions" aria-labelledby="category-descriptions-title">
    <div class="section-head"><h2 id="category-descriptions-title">${t("Category descriptions")}</h2></div>
    <div class="category-notes">
      ${categories.map(({name,homeDescription},index) => `<a class="category-note" href="/category/${index}/">
        <span class="category-note-icon">${icon(categoryIcons[index])}</span>
        <div><h3>${t(name)}</h3><p>${t(homeDescription)}</p></div>
      </a>`).join('')}
    </div>
  </section>`;
}
function categoryDirectory() {
  return `<div class="wrap category-directory">
    <div class="subhead"><h1>${t('Browse categories')}</h1></div>
    <div class="category-directory-grid">
      ${categories.map(({name,directoryDescription},index) => `<a class="category-directory-card" href="/category/${index}/">
        <h2>${t(name)}</h2><p>${t(directoryDescription)}</p>
      </a>`).join('')}
    </div>
  </div>`;
}
function card(p) {
  return `<a class="card" href="/product/${esc(p.id)}/" title="${esc(productName(p))}"><div class="card-img"><span aria-hidden="true">${t("Photo unavailable")}</span>
    <img loading="${route === '' ? 'eager' : 'lazy'}" decoding="async" src="${esc(p.image)}" alt="${esc(productName(p))}"></div>
    <div class="card-info"><small>${labels(p.cat)}</small><h3>${esc(productName(p))}</h3><span class="price" dir="ltr">${esc(displayPrice(productPrice(p)))}</span></div></a>`;
}
function grid(items, extra = '') {
  return items.length ? `<div class="grid ${extra}">${items.map(card).join('')}</div>` : `<p class="empty">${t("No items match this search.")}</p>`;
}
// Each row contains one listing from Spreadsheet, Spreadsheet2, and Spreadsheet3.
const featuredProductIds = [
  '7758475966', '7918837776', '7912664066',
  '7759182068', '7916688124', '7912705748',
  '7759193954', '7920364550', '7910536642',
  '7747411327', '7913118301', '7909421207',
];
function featuredPicks() {
 const picks = [], seen = new Set();
 const available = catalog.filter(p=>p.image && p.price>0 && /^\d{9,12}$/.test(p.id));
 for(let cat=0;cat<10;cat++) {const p=available.find(p=>p.cat===cat);if(p){picks.push(p);seen.add(p.id);}}
 for(const p of available) {if(picks.length>=12)break;if(!seen.has(p.id)){picks.push(p);seen.add(p.id);}}
 return picks;
}
function home() {
 const picks=featuredPicks();
 return `<div class="sheet-home">
 <section class="sheet-intro wrap"><span class="sheet-kicker">HIPOBUY SHEET GUIDE</span>
 <h1>HipoBuy <span>${t('Spreadsheet')}</span></h1>
 <p>${t('Compare styles and check available QC photos before you order.')}</p>
 ${searchBar()}
 </section>
 <div class="wrap sheet-catalog">
 <aside class="sheet-sidebar" aria-label="${t('Browse categories')}"><div class="sheet-sidebar-title">${t('Categories')}</div>
 <nav class="sheet-category-list">${categories.map(({name},i)=>`<a href="/category/${i}/"><span class="sheet-category-icon">${icon(categoryIcons[i])}</span><span><strong>${t(name)}</strong></span>${icon('chevron')}</a>`).join('')}</nav>
 </aside>
 <section class="sheet-collection"><div class="section-head"><div><span class="eyebrow">${t('All finds')}</span><h2>${t('Featured products')}</h2></div><a class="btn" href="/spreadsheet/">${t('Spreadsheet')}</a></div>
 ${grid(picks,'sheet-product-grid')}
 </section></div>
 <div class="wrap sheet-bottom"><section class="sheet-guide"><div class="sheet-guide-mark">${icon('bag')}</div><div><h2>${t('From first find to first parcel.')}</h2><p>${t('Buying guide')}</p></div><a class="btn primary" href="/guide/">${t('Read the guide')}</a></section>
 <section class="section finds-faq sheet-faq" id="faq"><div class="section-head"><h2>${t('Frequently asked questions')}</h2><a class="btn" href="/faq/">${t('FAQ')} · 25</a></div><div class="faq-grid">${faq.map(([q,a])=>`<details><summary>${t(q)}</summary><p>${t(a)}</p></details>`).join('')}</div></section></div>
 </div>`;
}

function faqPage() {
  const data = faqLocales[lang];
  if (!data) return `<div class="wrap section"><h1>${t('Frequently asked questions')}</h1><p>${t('The FAQ could not be loaded.')} <a class="btn" href="">${t('Retry')}</a></p></div>`;
  const groups = [[0,1,2,3,4],[6,7,8,9,12],[13,14,15,16,17],[5,18,19,20,21,22],[10,11,23,24]];
  return `<div class="wrap faq-page"><header class="faq-heading"><h1>${t('Frequently asked questions')}</h1><p>${t('25 detailed answers for using this spreadsheet and ordering with HipoBuy.')}</p></header>
  <div class="faq-layout"><nav class="faq-topics" aria-label="${t('FAQ')}">${data.groups.map((title,i)=>`<a href="#faq-group-${i}">${esc(title)}<span>${groups[i].length}</span></a>`).join('')}</nav>
  <div class="faq-sections" id="faq">${groups.map((indices,i)=>`<section class="faq-group" id="faq-group-${i}" aria-labelledby="faq-heading-${i}"><h2 id="faq-heading-${i}">${esc(data.groups[i])}</h2><div class="faq-answers">${indices.map(index=>{const row=data.rows[index];return `<details id="faq-${esc(row.id)}"><summary>${esc(row.q)}</summary><div class="faq-answer">${row.a.map(text=>`<p>${esc(text)}</p>`).join('')}</div></details>`;}).join('')}</div></section>`).join('')}</div></div>
  <div class="faq-next"><a class="btn" href="/spreadsheet/">${t('Spreadsheet')}</a><a class="btn primary" href="/guide/">${t('Buying guide')}</a></div></div>`;
}
function loadFaqLocale(language) {
  if (route !== 'faq') return Promise.resolve();
  if (!faqLocaleRequests.has(language)) {
    const request = lookupJson(`/data/faq/${language}.json?v=faq-20261224b`).then(data=>{
      if (data.rows?.length !== 25 || data.groups?.length !== 5) throw Error('Invalid FAQ locale');
      faqLocales[language] = data;
    }).catch(()=>{faqLocaleRequests.delete(language);});
    faqLocaleRequests.set(language,request);
  }
  return faqLocaleRequests.get(language);
}

function guidePage() {
  const desktop = guideDevice === 'desktop' || (guideDevice === 'auto' && guideViewport.matches);
  const {phases, steps} = window.hipobuyGuide;
  const guideMessage = ([en, zh]) => lang === 'zh-CN' ? zh : (guideLocales[lang]?.[en] || message(en));
  const guideText = pair => esc(guideMessage(pair));
  const phaseSteps = phases.map((title, phase) => {
    const start = steps.findIndex(step => step.phase === phase);
    return `<section class="guide-phase" id="guide-phase-${phase}" aria-labelledby="guide-phase-title-${phase}">
      <h2 id="guide-phase-title-${phase}">${guideText(title)}</h2>
      <ol class="guide-steps" start="${start + 1}">
        ${steps.filter(step => step.phase === phase).map(step => {
          const shots = desktop ? step.desktopImages : step.mobileImages;
          return `<li><article><div class="guide-step-copy">
            <h3>${guideText(step.title)}</h3>
            <p>${guideText(desktop ? step.desktop : step.mobile)}</p>
            <p class="guide-check"><strong>${guideText(['Before you continue','下一步前核对'])}</strong> ${guideText(step.check)}</p>
            ${step.url ? `<a class="btn guide-action" href="${esc(step.url)}"${step.url.startsWith('https:') ? ' target="_blank" rel="noopener"' : ''}>${guideText(step.action)}</a>` : ''}
          </div>${shots?.length ? `<div class="guide-illustrations">${shots.map(({file,note,width,height}) => `<figure>
            ${imgButton('/assets/guide/' + file,guideMessage(step.title),'guide-image',{width,height})}
            <figcaption>${guideText(note)}</figcaption>
          </figure>`).join('')}</div>` : ''}</article>
          ${!desktop && step.mobileImageNote ? `<p class="guide-image-note">${guideText(step.mobileImageNote)}</p>` : ''}</li>`;
        }).join('')}
      </ol>
    </section>`;
  }).join('');
  return `<div class="wrap buying-guide">${!['en','zh-CN'].includes(lang) && !guideLocales[lang] ? `<p class="guide-language-notice">${t('Buying guide')} · <a href="/guide/?lang=en">English</a> / <a href="/guide/?lang=zh-CN">简体中文</a></p>` : ''}
    <header class="subhead">
      <h1>${guideText(['How to buy with HipoBuy','HipoBuy 购买实操指南'])}</h1>
      <p>${guideText(['Follow the steps from your first item search to checking the delivered parcel.','从搜索商品开始，按步骤完成下单、入库验货、转运和签收。'])}</p>
      <div class="guide-device" role="group" aria-label="${guideText(['Guide device','指南设备'])}">
        ${[['auto',['Auto','自动']],['desktop',['Desktop','电脑端']],['mobile',['Mobile','手机端']]].map(([device,label]) => `<button class="btn" type="button" data-guide-device="${device}" aria-pressed="${device === guideDevice}">${guideText(label)}</button>`).join('')}
      </div>
      <p class="guide-device-note">${desktop
        ? guideText(['Historical official HipoBuy screenshots. Buttons, fees and availability may differ today.','电脑端采用 HipoBuy 官方历史实操图，当前按钮、费用和可用服务可能不同。'])
        : guideText(['Historical official HipoBuy mobile app screenshots. Mobile web layouts may differ. Tap a screenshot to enlarge it.','手机端采用 HipoBuy 官方历史 App 实操图，手机网页界面可能不同。点击可放大。'])}</p>
    </header>
    <nav class="guide-jumps" aria-label="${guideText(['Guide sections','指南目录'])}">
      ${phases.map((title,index) => `<a class="btn" href="#guide-phase-${index}">${guideText(title)}</a>`).join('')}
    </nav>
    ${phaseSteps}
    <div class="guide-sources"><a href="https://hipobuy.com/notice/1902974843402932226" target="_blank" rel="noopener">${guideText(['Official HipoBuy buying guide','HipoBuy 官方购买指南'])}</a></div>
  </div>`;
}
function listing() {
  const categoryId = path.split('/')[2];
  const cat = route === 'category' ? Number(categoryId) : -1;
  if (route === 'category' && (!/^\d+$/.test(categoryId || '') || !categories[cat])) return notFound();
  const q = (params.get('q') || '').trim();
  let sourceQuery = q;
  try { sourceQuery = decodeURIComponent(q); } catch { /* Search the original input. */ }
  const itemId = sourceQuery.match(/(?:itemID=|\/product\/weidian\/)(\d{9,12})/i)?.[1];
  const key = (itemId || q).normalize('NFC').toLowerCase();
  const sort = params.get('sort') || 'recent';
  const rows = catalog.filter(p => (cat < 0 || p.cat === cat || p.sourceCategories?.includes(cat)) &&
    (!key || `${productName(p)} ${p.name} ${p.id} ${p.sourceName || ''}`.normalize('NFC').toLowerCase().includes(key)));
  if (sort === 'low') rows.sort((a,b) => (productPrice(a) || Infinity) - (productPrice(b) || Infinity));
  if (sort === 'high') rows.sort((a,b) => productPrice(b) - productPrice(a));
  const max = Math.max(1,Math.ceil(rows.length / 48));
  // Recompute on every language render; an empty translation search must not
  // permanently clamp the page used when returning to the previous language.
  page = Math.min(Math.max(1, Number.parseInt(params.get('page'),10) || 1),max);
  const heading = cat >= 0 ? labels(cat) : q ? t('Search results') : `HipoBuy ${t('Spreadsheet')}`;
  return `<div class="wrap"><div class="subhead"><h1>${heading}</h1>
    ${cat >= 0 ? `<p class="muted">${t(categories[cat].summary)}</p>` : ''}${searchBar(q)}</div>
    <div class="section">${categoryList({active:cat})}</div>
    <section class="section"><div class="section-head"><strong>${t("{count} products", {count:localNumber(rows.length)})}</strong>
    <div class="sort"><select id="columns" class="btn" aria-label="${t("Columns")}">
      ${[3,4].map(count => `<option value="${count}"${columns === String(count) ? ' selected' : ''}>${t("{count} columns",{count:localNumber(count)})}</option>`).join('')}
    </select><select id="sort" class="btn" aria-label="${t("Sort products")}">
      ${[['recent','Newest first'],['low','Price: low to high'],['high','Price: high to low']].map(([id,label]) => `<option value="${id}"${sort === id ? ' selected' : ''}>${t(label)}</option>`).join('')}
    </select></div></div>${grid(rows.slice((page - 1)*48,page*48),`cols-${columns}`)}
    ${max > 1 ? `<nav class="pager" aria-label="${t("Catalog pages")}">${pageButton(page-1,'Previous',page === 1)}
    <span>${localNumber(page)} / ${localNumber(max)}</span>${pageButton(page+1,'Next',page === max)}</nav>` : ''}</section></div>`;
}
function pageButton(n,label,disabled) {
  const query = new URLSearchParams(params);
  query.set('page',n);
  return disabled ? `<button class="btn" disabled>${t(label)}</button>` : `<a class="btn" href="?${esc(query.toString())}">${t(label)}</a>`;
}
function imgButton(image,name,cls,dimensions) {
  const size = dimensions ? ` width="${dimensions.width}" height="${dimensions.height}"` : '';
  return `<button class="${cls}" type="button" data-zoom="${esc(image)}" aria-label="${t("Enlarge photo")}"><img loading="lazy" referrerpolicy="no-referrer" src="${esc(image)}" alt="${esc(name)}"${size}></button>`;
}
function photoThumbs(urls, group, selected) {
  return `<div class="thumbs gallery-thumbs gallery-thumbs--${group}" aria-label="${t(group === 'style' ? 'Style photos' : 'Product photos')}">
    ${urls.map((url,i) => `<button class="thumb" type="button" data-gallery="${esc(url)}" data-gallery-group="${group}"
      aria-pressed="${selected.group === group && selected.url === url}" aria-label="${t(group === 'style' ? 'Style {number}' : 'Product photo {number}',{number:localNumber(i+1)})}">
      <img loading="lazy" referrerpolicy="no-referrer" src="${esc(url)}" alt=""></button>`).join('')}
  </div>`;
}
function purchasingAgentPicker(productId) {
  if (!purchasingAgents.length) return '';
  const weidianUrl = encodeURIComponent(`https://weidian.com/item.html?itemID=${productId}`);
  const rows = purchasingAgents.map(agent => {
    const url = esc(agent.template.replaceAll('{id}',productId).replaceAll('{url}',weidianUrl));
    const name = esc(agent.name);
    const current = agent.id === 'hipobuy';
    return `<li class="agent-row${current ? ' agent-current' : ''}" data-agent-name="${name}">
      <img src="${esc(agent.icon)}" width="32" height="32" alt="">
      <span class="agent-name"><strong>${name}</strong>${current ? `<small>${t('Current platform')}</small>` : ''}</span>
      <a class="btn" href="${url}" target="_blank" rel="sponsored noopener" aria-label="${t('Open')} · ${name}">${t('Open')}</a>
      <button class="btn" type="button" data-agent-copy="${url}" aria-label="${t('Copy link')} · ${name}">${t('Copy link')}</button>
    </li>`;
  }).join('');
  return `<button type="button" class="btn agent-trigger" data-open-agents aria-haspopup="dialog" aria-controls="agent-picker">${icon('storefront')}<span>${t('Other purchasing agents')}</span></button>
    <dialog id="agent-picker" class="agent-picker" aria-labelledby="agent-title">
      <div class="agent-panel">
        <div class="agent-heading"><h2 id="agent-title">${t('Other purchasing agents')}</h2>
          <form method="dialog"><button type="submit" class="btn" autofocus>${t('Close')}</button></form>
        </div>
        <input class="agent-search" type="search" aria-label="${t('Search platforms')}" placeholder="${t('Search platforms')}">
        <ul class="agent-list">${rows}</ul>
        <p class="agent-empty muted" hidden>${t('No matching platforms')}</p>
        <div class="agent-copy-status" role="status"></div>
        <input class="agent-fallback" type="text" readonly hidden aria-label="${t('Select and copy this link')}">
      </div>
    </dialog>`;
}
function itemDetail(p) {
  if (!p) return notFound();
  const gallery = productGallery?.id === p.id ? productGallery : null;
  // Canonical main-site QC is authoritative, including an explicitly empty list.
  const qc = Array.isArray(p.qc) ? p.qc : (Array.isArray(gallery?.qc) ? gallery.qc : []);
  const images = Array.isArray(gallery?.carousel) ? gallery.carousel : [];
  const styles = Array.isArray(gallery?.styles) ? gallery.styles : [];
  const selected = gallerySelection || {url:styles[0] || images[0] || p.image, group:styles.length ? 'style' : 'carousel'};
  const purchaseUrl = !p.purchaseUnavailable && /^\d{9,12}$/.test(p.id) ? purchase(p.id) : '';
  const returnPath = photo && document.referrer.startsWith(location.origin + '/photo-search/')
    ? '/photo-search/' : `/category/${p.cat}/`;
  return `<div class="wrap detail${styles.length <= 6 ? ' detail-compact' : ''}">
    ${p.sourceMismatch ? `<p class="source-warning" role="status">${t('The current seller listing does not match this catalog item. Purchasing is paused until the product link is verified.')}</p>` : ''}
    <a class="back" href="${returnPath}">${returnPath === '/photo-search/' ? t('Back to photo results') : labels(p.cat)}</a>
    <div class="detail-grid"><div class="detail-gallery">
    <div class="gallery-main">
      <button class="media-main" type="button" data-zoom="${esc(selected.url)}" aria-label="${t("Enlarge selected product photo")}">
        <span class="gallery-photo-unavailable">${t("Photo unavailable")}</span>
        <img fetchpriority="high" referrerpolicy="no-referrer" src="${esc(selected.url)}" alt="${esc(productName(p))}">
      </button>
      ${images.length > 1 ? `<button class="gallery-step gallery-prev" type="button" data-gallery-step="-1" aria-label="${t("Previous carousel photo")}">${icon('previous')}</button>
      <button class="gallery-step gallery-next" type="button" data-gallery-step="1" aria-label="${t("Next carousel photo")}">${icon('next')}</button>` : ''}
    </div>
    ${images.length ? `<div class="detail-carousel"><h2 class="gallery-heading">${t("Product photos")}</h2>${photoThumbs(images,'carousel',selected)}</div>` : `<p class="muted gallery-unavailable">${t("Seller carousel photos are unavailable for this listing.")}</p>`}
    </div><div class="detail-info"><div class="detail-summary"><div class="detail-title"><h1 class="${productName(p).length>85 ? 'long-product-title' : ''}">${esc(productName(p))}</h1>
    ${purchaseUrl ? `<p class="muted">${t("Weidian item {id}", {id:p.id})}</p>` : `<p class="muted">${t("This listing has no verified HipoBuy purchase link.")}</p>`}
    </div><div class="detail-cost">
    ${productPrice(p) > 0 || purchaseUrl ? `<span class="price" dir="ltr">${esc(displayPrice(productPrice(p)))}</span>` : ''}
    ${purchaseUrl ? `<p class="muted">${t("Catalog price · check the live listing for current options and charges.")}</p>` : ''}
    </div>
    <div class="detail-purchase">
    ${purchaseUrl ? `<div class="buy" role="group" aria-label="${t("Purchase options")}">
    <a class="btn primary" href="${purchaseUrl}" rel="sponsored noopener" target="_blank">${t('Buy on HipoBuy')}</a>
    <button class="btn" type="button" data-copy="${purchaseUrl}">${icon('copy')}<span>${t("Copy purchase link")}</span></button></div>
    <p class="muted copy-status" id="copy-status" role="status"></p>
    <input class="purchase-copy-fallback" type="text" readonly hidden aria-label="${t('Select and copy this link')}">
    ` : ''}
    </div></div><div class="detail-styles">
    ${styles.length ? `<h2 class="gallery-heading">${t("Style photos")}</h2>${photoThumbs(styles,'style',selected)}` : `<p class="muted gallery-unavailable">${t("Seller style photos are unavailable for this listing.")}</p>`}
    </div></div></div>
    <section class="section qc"><h2>${t('QC reference photos')}</h2>
    ${qc.length ? `<div class="qc-grid">${qc.map(url => imgButton(url,productName(p),'thumb')).join('')}</div>` : `<p class="muted">${t("No additional reference photos are available for this listing.")}</p>`}</section>
  </div>`;
}
function photoPage() {
  const matches = photo?.ids.map(id => products.get(id)).filter(Boolean) || [];
  let summary = t('Find the same or similar catalog items using a photo.');

  if (photo?.category !== undefined) summary = labels(photo.category);
  const choose = `<button type="button" class="btn primary" data-photo-choose
    aria-describedby="photo-status"${photoBusy ? ' disabled' : ''}>${t(photo ? 'Change photo' : 'Choose photo')}</button>`;
  return `<div class="wrap image-search${photo ? ' has-photo' : ''}">
    <header class="image-search-heading">
      <h1>${t(imageSearchLabel)}</h1>
      <p>${summary}</p>
    </header>
    <section class="image-input" data-photo-drop aria-label="${t("Choose an image for search")}">
      <input id="photo-file" type="file" accept="image/*" hidden>
      ${photo ? `
        <img class="image-preview" src="${esc(photo.preview)}" alt="${t("Photo used for this search")}">
        <strong class="image-selection">${t("Selected photo")}</strong>
        <div class="image-actions">${choose}
          <button type="button" class="btn" data-photo-clear${photoBusy ? ' disabled' : ''}>${t("Clear")}</button>
        </div>` : `
        <span class="image-camera">${icon('camera')}</span>
        <div class="image-drop-copy"><h2>${t("Choose a product photo")}</h2><p>${t("Drag and drop an image here, or choose one from your device.")}</p></div>
        ${choose}
        <p class="image-limits">${t("Up to 20 MB · The search runs on your device")}</p>`}
    </section>
    <p id="photo-status" class="image-status" role="status">${t(photoBusy ? 'Comparing photos…' : photoError)}</p>
    ${photo ? `<section class="image-results" aria-labelledby="photo-results-heading">
      <div class="image-results-head"><h2 id="photo-results-heading" tabindex="-1">${t("Image Search results")}</h2>
      <span class="muted">${t(matches.length === 1 ? '{count} match' : '{count} matches',{count:localNumber(matches.length)})}</span></div>
      ${matches.length ? grid(matches,'image-results-grid') : `<p class="empty">${t("No close matches. Try a clear photo with one item in view.")}</p>`}
    </section>` : ''}
    </div>`;
}
function notFound() {
  return `<div class="wrap section"><h1>${t("Page not found")}</h1><p><a class="btn" href="/spreadsheet/">${t("Open the spreadsheet")}</a></p></div>`;
}
function render() {
  document.documentElement.lang = lang;
  const canonical = document.querySelector('link[rel="canonical"]');
  if (canonical) {
    const primary = new URL(path, `https://${config.domain}`);
    if (params.has('lang') && lang !== 'en') primary.searchParams.set('lang',lang);
    canonical.href = primary.href;
  }
  document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  headerHtml();
  footerHtml();
  const views = {
    '':home, spreadsheet:listing, category:listing,
    categories:categoryDirectory, guide:guidePage, faq:faqPage,
    'photo-search':photoPage, product:() => itemDetail(products.get(path.split('/')[2]))
  };
  const queryInput = app.querySelector('.search input[name="q"]');
  const enteredQuery = queryInput?.value;
  const openQuestions = [...app.querySelectorAll('#faq details')].map(question => question.open);
  app.innerHTML = (views[route] || notFound)();
  app.querySelectorAll('.qc-grid img').forEach(image => { if (image.complete) fitQCPhoto(image); });
  const nextQueryInput = app.querySelector('.search input[name="q"]');
  if (nextQueryInput && enteredQuery !== undefined) nextQueryInput.value = enteredQuery;
  if (params.has('lang') || lang !== 'en') {
    for (const anchor of document.querySelectorAll('a[href^="/"]:not([href^="//"])')) {
      const url = new URL(anchor.href);
      if (!url.searchParams.has('lang')) url.searchParams.set('lang', lang);
      anchor.setAttribute('href', url.pathname + url.search + url.hash);
    }
  }
  app.querySelectorAll('#faq details').forEach((question,index) => {
    question.open = Boolean(openQuestions[index]);
  });
  const activeCategory = app.querySelector('.categories [aria-current="page"]');
  if (activeCategory) revealInStrip(activeCategory);
  const activeThumb = app.querySelector('[data-gallery][aria-pressed="true"]');
  if (activeThumb) revealInStrip(activeThumb);
  const heading = app.querySelector('h1')?.textContent;
  if (heading) document.title = route ? `${heading} | HipoBuy Sheet Guide` : heading;
  lightbox.setAttribute('aria-label',message('Product image'));
  lightbox.querySelector('[data-close-photo]').textContent = message('Close');
  lightbox.querySelector('[data-photo-zoom]').setAttribute('aria-label', message('Enlarge photo'));
  lightbox.querySelector('img').alt = message('Expanded product photo');
}
function closePanels() {
  for (const panel of header.querySelectorAll('.pick-panel')) panel.hidden = true;
  for (const toggle of header.querySelectorAll('[data-panel]')) toggle.setAttribute('aria-expanded','false');
}
header.addEventListener('click', async e => {
  const button = e.target.closest('button');
  if (!button) return;
  if (button.id === 'menu') {
    button.setAttribute('aria-expanded',header.classList.toggle('open'));
    closePanels();
  }
  if (button.dataset.panel) {
    const panel = document.getElementById(button.dataset.panel);
    const nextOpen = panel.hidden;
    closePanels();
    panel.hidden = !nextOpen;
    button.setAttribute('aria-expanded',String(nextOpen));
    if (nextOpen) {
      panel.classList.remove('pick-panel-up');
      panel.style.removeProperty('--panel-room');
      const bounds = panel.getBoundingClientRect();
      const room = window.innerHeight - bounds.top - 10;
      if (room < bounds.height) {
        const above = panel.parentElement.getBoundingClientRect().top - 10;
        if (matchMedia('(max-width:1160px)').matches && above > room && room < 120) {
          panel.classList.add('pick-panel-up');
          const settingsTop = panel.closest('.options').getBoundingClientRect().top;
          panel.style.setProperty('--panel-room', Math.max(72,settingsTop - 16) + 'px');
        } else panel.style.setProperty('--panel-room', Math.max(72,room) + 'px');
      }
      const selected = panel.querySelector('[aria-pressed="true"]');
      if (selected) panel.scrollTop = Math.max(0, selected.offsetTop - panel.clientHeight / 2);
    }
  }
  if (button.dataset.language) {
    const nextLanguage = button.dataset.language;
    requestedLanguage = nextLanguage;
    const [names] = await Promise.all([loadProductNames(nextLanguage),loadGuideLocale(nextLanguage),loadFaqLocale(nextLanguage)]);
    if (requestedLanguage !== nextLanguage) return;
    lang = nextLanguage;
    if (params.has('lang') || lang !== 'en') {
      params.set('lang', lang);
      history.replaceState(null, '', `?${params}${location.hash}`);
    }
    productNames = names;
    remember('hipobuysheetguide-language',lang);
    render();
    header.querySelector('[data-panel="language-options"]').focus({preventScroll:true});
  }
  if (button.dataset.currency) {
    currency = button.dataset.currency;
    remember('hipobuysheetguide-currency',currency);
    render();
    header.querySelector('[data-panel="currency-options"]').focus();
  }
});
document.addEventListener('click', e => { if (!e.target.closest('.pick')) closePanels(); });
document.addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  const open = header.querySelector('[data-panel][aria-expanded=true]');
  if (open) { closePanels(); open.focus(); }
  else if (header.classList.contains('open') && !document.querySelector('dialog[open]')) {
    header.classList.remove('open');
    const menu = header.querySelector('#menu');
    menu.setAttribute('aria-expanded','false');
    menu.focus();
  }
});
// Keep non-square seller photos at their intrinsic ratio, without clipping.
function fitQCPhoto(image) {
  const control = image.closest('.qc-grid .thumb');
  if (!control || !image.naturalWidth || !image.naturalHeight) return;
  const properties = ['--qc-rotated-ratio','--qc-frame-ratio','--qc-source-width','--qc-source-height'];
  if (image.naturalHeight > image.naturalWidth) {
    control.dataset.photoRotation = '90';
    control.style.setProperty(properties[0], `${image.naturalHeight}/${image.naturalWidth}`);
    control.style.setProperty(properties[1], String(image.naturalHeight/image.naturalWidth));
    control.style.setProperty(properties[2], `${image.naturalWidth/image.naturalHeight*100}%`);
    control.style.setProperty(properties[3], `${image.naturalHeight/image.naturalWidth*100}%`);
  } else {
    delete control.dataset.photoRotation;
    properties.forEach(property => control.style.removeProperty(property));
  }
}
function fitDetailPhoto(image) {
  const detail = image.closest('.detail');
  if (!detail || !image.naturalWidth || !image.naturalHeight) return;
  const ratio = image.naturalWidth / image.naturalHeight;
  detail.style.setProperty('--detail-photo-ratio', String(ratio));
  detail.classList.toggle('detail-portrait', ratio < 0.85);
}
app.addEventListener('load', e => {
  if (e.target.matches?.('.gallery-main .media-main img')) fitDetailPhoto(e.target);
  if (e.target.matches?.('.qc-grid img')) fitQCPhoto(e.target);
}, true);
app.addEventListener('error', e => {
  if (e.target instanceof HTMLImageElement) {
    e.target.hidden = true;
    const control = e.target.closest('[data-zoom],[data-gallery]');
    if (control) {
      control.setAttribute('aria-disabled','true');
      control.title = message('Photo unavailable');
    }
  }
},true);

const lightbox = document.createElement('dialog');
lightbox.className = 'lightbox';
lightbox.innerHTML = '<div class="lightbox-controls"><button class="btn" type="button" data-close-photo></button><button class="btn zoom-control" type="button" data-photo-zoom>+</button></div><div class="lightbox-photo"><img referrerpolicy="no-referrer" alt=""></div>';
document.body.append(lightbox);
lightbox.addEventListener('click', e => {
  if (e.target.closest('[data-photo-zoom]')) {
    const expanded = lightbox.classList.toggle('guide-zoomed');
    e.target.closest('[data-photo-zoom]').textContent = expanded ? '−' : '+';
    return;
  }
  if (e.target === lightbox || e.target.closest('[data-close-photo]')) lightbox.close();
});
// Scroll only the relevant strip, never the whole page, when selection changes.
function revealInStrip(item) {
  const strip = item.parentElement;
  if (!strip) return;
  const bounds = strip.getBoundingClientRect(), r = item.getBoundingClientRect();
  const x = r.left < bounds.left ? r.left - bounds.left - 4 : r.right > bounds.right ? r.right - bounds.right + 4 : 0;
  const y = r.top < bounds.top ? r.top - bounds.top - 4 : r.bottom > bounds.bottom ? r.bottom - bounds.bottom + 4 : 0;
  if (x || y) strip.scrollBy({left:x,top:y,behavior:'instant'});
}
function selectGalleryPhoto(button) {
  const main = app.querySelector('.media-main');
  const image = main.querySelector('img');
  gallerySelection = {url:button.dataset.gallery, group:button.dataset.galleryGroup};
  for (const thumb of app.querySelectorAll('[data-gallery]')) {
    thumb.setAttribute('aria-pressed',String(thumb === button));
  }
  main.dataset.zoom = button.dataset.gallery;
  image.hidden = false;
  image.src = button.dataset.gallery;
  main.removeAttribute('aria-disabled');
  revealInStrip(button);
}
app.addEventListener('click', async e => {
  if (e.target.closest('[data-open-agents]')) {
    const picker = app.querySelector('#agent-picker');
    const search = picker.querySelector('.agent-search');
    search.value = '';
    search.dispatchEvent(new Event('input',{bubbles:true}));
    picker.querySelector('.agent-copy-status').textContent = '';
    picker.querySelector('.agent-fallback').hidden = true;
    picker.showModal();
    return;
  }
  if (e.target.id === 'agent-picker') {
    e.target.close();
    return;
  }
  const agentCopy = e.target.closest('[data-agent-copy]');
  if (agentCopy) {
    const picker = agentCopy.closest('dialog');
    const fallback = picker.querySelector('.agent-fallback');
    const status = picker.querySelector('.agent-copy-status');
    fallback.hidden = true;
    status.textContent = '';
    try {
      await navigator.clipboard.writeText(agentCopy.dataset.agentCopy);
      status.textContent = message('Purchase link copied.');
    } catch {
      fallback.value = agentCopy.dataset.agentCopy;
      fallback.hidden = false;
      fallback.focus();
      fallback.select();
    }
    return;
  }
  if (e.target.closest('[data-photo-choose]')) {
    const picker = app.querySelector('#photo-file');
    picker.click();
    return;
  }
  if (e.target.closest('[data-photo-clear]')) {
    photo = null;
    photoError = '';
    remember(photoStorageKey,'null','sessionStorage');
    remember(photoScrollKey,'0','sessionStorage');
    render();
    app.querySelector('[data-photo-choose]').focus();
    return;
  }
  const zoom = e.target.closest('[data-zoom]');
  const gallery = e.target.closest('[data-gallery]');
  const galleryStep = e.target.closest('[data-gallery-step]');
  const copy = e.target.closest('[data-copy]');
  if (zoom && zoom.getAttribute('aria-disabled') !== 'true') {
    lightbox.classList.toggle('guide-lightbox',zoom.classList.contains('guide-image'));
    lightbox.classList.remove('guide-zoomed');
    lightbox.querySelector('[data-photo-zoom]').textContent = '+';
    lightbox.scrollTop = 0;
    lightbox.scrollLeft = 0;
    lightbox.classList.toggle('photo-rotated',zoom.dataset.photoRotation === '90');
    for (const property of ['--qc-rotated-ratio','--qc-frame-ratio','--qc-source-width','--qc-source-height']) {
      const value = zoom.style.getPropertyValue(property);
      if (value) lightbox.style.setProperty(property,value); else lightbox.style.removeProperty(property);
    }
    lightbox.querySelector('img').src = zoom.dataset.zoom;
    lightbox.showModal();
  }
  if (gallery && gallery.getAttribute('aria-disabled') !== 'true') selectGalleryPhoto(gallery);
  if (galleryStep) {
    const thumbs = [...app.querySelectorAll('[data-gallery-group="carousel"]')].filter(button => button.getAttribute('aria-disabled') !== 'true');
    if (!thumbs.length) return;
    const current = thumbs.findIndex(button => button.getAttribute('aria-pressed') === 'true');
    const step = Number(galleryStep.dataset.galleryStep);
    const next = current < 0 ? (step > 0 ? 0 : thumbs.length - 1) : (current + step + thumbs.length) % thumbs.length;
    selectGalleryPhoto(thumbs[next]);
  }
  if (copy) {
    const status = app.querySelector('#copy-status');
    const fallback = app.querySelector('.purchase-copy-fallback');
    fallback.hidden = true;
    try {
      await navigator.clipboard.writeText(copy.dataset.copy);
      status.textContent = message('Purchase link copied.');
    } catch {
      fallback.value = copy.dataset.copy;
      fallback.hidden = false;
      fallback.focus();
      fallback.select();
      status.textContent = message('Copy the link manually');
    }
  }
});
app.addEventListener('input', e => {
  if (!e.target.matches('.agent-search')) return;
  const picker = e.target.closest('dialog');
  const query = e.target.value.trim().toLowerCase();
  for (const row of picker.querySelectorAll('.agent-row')) {
    row.hidden = !row.dataset.agentName.toLowerCase().includes(query);
  }
  picker.querySelector('.agent-empty').hidden = !!picker.querySelector('.agent-row:not([hidden])');
});
app.addEventListener('keydown', e => {
  const picker = e.target.closest('#agent-picker');
  if (!picker || e.key !== 'Escape') return;
  e.preventDefault();
  picker.close();
});
function lookupJson(url) {
  return fetch(url).then(r => {
    if (!r.ok) throw new Error(`Unable to load ${url}`);
    return r.json();
  });
}
async function searchPhoto(file) {
  if (photoBusy || !file) return;
  photoBusy = true;
  photoError = '';
  render();
  try {
    if (file && ((file.type && !file.type.startsWith('image/')) || file.size > 20_000_000)) {
      throw new Error('Choose an image smaller than 20 MB.');
    }
    const {describePhoto, matchPhoto} = await import('/image-match.mjs');
    const query = await describePhoto(file);
    const result = await matchPhoto(query, products);
    photo = {...result, preview:query.preview};
    remember(photoStorageKey,JSON.stringify(photo),'sessionStorage');
    remember(photoScrollKey,'0','sessionStorage');
  } catch (error) {
    const knownError = [
      'Choose an image smaller than 20 MB.',
      'The photo index could not load. Try again.',
      'This image could not be opened. Try a JPEG, PNG or WebP photo.',
      'The image model could not load. Try again.',
      'The image index is being refreshed. Try again shortly.'
    ].includes(error.message);
    photoError = knownError ? error.message : 'Unable to search this image.';
  } finally {
    photoBusy = false;
    render();
  }
  if (photoError) app.querySelector('[data-photo-choose]')?.focus();
  else app.querySelector('#photo-results-heading')?.focus({preventScroll:true});
}
app.addEventListener('click', e => {
  const device = e.target.closest('[data-guide-device]')?.dataset.guideDevice;
  if (!device) return;
  guideDevice = device;
  remember('hipobuysheetguide-guide-device', device);
  render();
  app.querySelector(`[data-guide-device="${device}"]`).focus({preventScroll:true});
});
app.addEventListener('change', e => {
  if (e.target.id === 'columns') {
    columns = e.target.value;
    remember('hipobuysheetguide-columns',columns);
    const grid = app.querySelector('.grid');
    if (grid) { grid.classList.toggle('cols-3', columns === '3'); grid.classList.toggle('cols-4', columns === '4'); }
  }
  if (e.target.id === 'sort') {
    const query = new URLSearchParams(params);
    query.set('sort',e.target.value);
    query.delete('page');
    location.search = query.toString();
  }
  if (e.target.id === 'photo-file' && e.target.files[0]) searchPhoto(e.target.files[0]);
});
app.addEventListener('dragover', e => {
  const drop = e.target.closest('[data-photo-drop]');
  if (!drop || !e.dataTransfer?.types.includes('Files')) return;
  e.preventDefault();
  e.dataTransfer.dropEffect = photoBusy ? 'none' : 'copy';
  if (!photoBusy) drop.classList.add('dragging');
});
app.addEventListener('dragleave', e => {
  const drop = e.target.closest('[data-photo-drop]');
  if (drop && !drop.contains(e.relatedTarget)) drop.classList.remove('dragging');
});
app.addEventListener('drop', e => {
  const drop = e.target.closest('[data-photo-drop]');
  if (!drop || !e.dataTransfer?.files.length) return;
  e.preventDefault();
  drop.classList.remove('dragging');
  searchPhoto(e.dataTransfer.files[0]);
});
if (route === 'photo-search') {
  window.addEventListener('pagehide', () => {
    if (photo) remember(photoScrollKey,String(window.scrollY),'sessionStorage');
  });
}
function analytics() {
  if (!config.analyticsEnabled || ![config.domain,`www.${config.domain}`].includes(location.hostname)) return;
  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }
  const script = document.createElement('script');
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${config.measurementId}`;
  document.head.append(script);
  gtag('js',new Date());
  gtag('config',config.measurementId);
}
function loadGuideLocale(language) {
  if (route !== 'guide' || ['en','zh-CN'].includes(language)) return Promise.resolve();
  if (!guideLocaleRequests.has(language)) {
    const request = lookupJson(`/data/guide/${language}.json?v=faq-20261224b`).then(data => {guideLocales[language]=data;}).catch(()=>{guideLocaleRequests.delete(language);});
    guideLocaleRequests.set(language,request);
  }
  return guideLocaleRequests.get(language);
}
function loadProductNames(language) {
  if(!['','spreadsheet','photo-search','category','product'].includes(route)) return Promise.resolve({});
  if (!productNameRequests.has(language)) {
    const request = lookupJson(`/data/names/${language}.json?v=faq-20261224b`).catch(() => {
      productNameRequests.delete(language);
      return {};
    });
    productNameRequests.set(language,request);
  }
  return productNameRequests.get(language);
}
const galleryRequest = route === 'product'
  ? lookupJson('/data/galleries/' + encodeURIComponent(path.split('/')[2]) + '.json?v=faq-20261224b').then(g => {
      if (g.id !== path.split('/')[2]) return null;
      for (const key of ['carousel','styles','qc']) if (Array.isArray(g[key])) g[key]=g[key].map(url=>new URL(url,location.origin).href);
      return g;
    }).catch(() => null)
  : Promise.resolve(null);
const agentsRequest = Promise.resolve([]);
Promise.all([route === 'faq' ? Promise.resolve([]) : lookupJson('/catalog.json?v=faq-20261224b'),lookupJson('/translations.json').catch(() => ({})),galleryRequest,loadProductNames(lang),agentsRequest,loadGuideLocale(lang),loadFaqLocale(lang)]).then(([rows,translations,gallery,names,agents]) => {
  productNames = names;
  purchasingAgents = agents;
  catalog = rows;
  products = new Map(rows.map(p => [p.id,p]));
  if (photo) {
    const legacyIds = new Map(rows.filter(p => p.legacyId).map(p => [p.legacyId,p.id]));
    const ids = photo.ids.map(id => legacyIds.get(id) || id);
    if (ids.some((id,index) => id !== photo.ids[index])) {
      photo = {...photo,ids};
      remember(photoStorageKey,JSON.stringify(photo),'sessionStorage');
    }
  }
  dict = translations;
  productGallery = gallery;
  render();
  if (route === 'photo-search' && photo) {
    const position = Number(stored(photoScrollKey,'sessionStorage'));
    if (position > 0) requestAnimationFrame(() => window.scrollTo(0,position));
  }
  if (location.hash === '#faq' || /^#(?:guide-phase-[0-2]|faq-group-[0-4])$/.test(location.hash)) {
    document.getElementById(location.hash.slice(1))?.scrollIntoView();
  }
}).catch(() => {
  headerHtml();
  footerHtml();
  app.innerHTML = `<div class="wrap section"><p class="empty">${t("The catalog could not be loaded.")} <a class="btn" href="">${t("Retry")}</a></p></div>`;
});

// Record production visits independently of catalog loading.
analytics();
