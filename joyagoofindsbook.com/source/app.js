const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const storage={get(key,fallback){try{return localStorage.getItem(key)??fallback}catch{return fallback}},set(key,value){try{localStorage.setItem(key,value);return true}catch{return false}}};
function readSaved(){try{const value=JSON.parse(storage.get('jfb-saved','[]'));return Array.isArray(value)?[...new Set(value.filter(id=>typeof id==='string'&&/^\d+$/.test(id)))]:[]}catch{return []}}
let products=[],lang=storage.get('jfb-language','en'),currency=storage.get('jfb-currency','USD'),saved=readSaved(),category='All',tab='all',query='',sort='recent',limit=48,page=1;
const languages=window.JFB_LANGUAGES,localeCache=new Map(Object.entries(window.JFB_SEED));
if(lang==='zh')lang='zh-CN';
if(!languages.some(x=>x.code===lang))lang='en';
let locale=localeCache.get(lang)||localeCache.get('en'),languageRequest=0;
async function loadLocale(code){
 if(localeCache.has(code))return localeCache.get(code);
 const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),20000);let pack;
 try{const response=await fetch('/locales/'+encodeURIComponent(code)+'.json?v='+window.JFB_SEED.en.source_hash,{signal:controller.signal});if(!response.ok)throw Error('locale');pack=await response.json()}finally{clearTimeout(timeout)}
 const keys=Object.keys(window.JFB_SEED.en.ui);
 if(pack.code!==code||pack.source_hash!==window.JFB_SEED.en.source_hash||pack.dir!==languages.find(x=>x.code===code)?.dir||pack.faq?.length!==40||pack.guide?.length!==10||!keys.every(k=>typeof pack.ui?.[k]==='string'&&pack.ui[k].trim())||![...pack.faq,...pack.guide].every(pair=>pair.length===2&&pair.every(v=>typeof v==='string'&&v.trim())))throw Error('locale');
 localeCache.set(code,pack);return pack;
}
async function changeLanguage(code){
 if(!languages.some(x=>x.code===code))return;
 const request=++languageRequest;
 try{const next=await loadLocale(code);if(request!==languageRequest)return;lang=code;locale=next;storage.set('jfb-language',lang);initnav();render(true)}
 catch{if(request!==languageRequest)return;initnav();showToast(tr('Language')+' — '+tr('Try again'))}
}
if(!['USD','EUR','GBP','CAD','AUD','CNY'].includes(currency))currency='USD';
let currentRoute='',styleObserver=null;const routeScroll=new Map();
const cats=['Shoes','T-Shirts','Clothing','Hoodies','Pants','Belts','Bags','Perfume','Electronics','Accessories'];
const dict={home:['Home','首页'],spreadsheet:['Spreadsheet','电子表格'],guide:['Buying guide','购买指南'],footer:['An independent book of finds. Discover here, shop on Joyagoo.','独立商品发现手册，在这里挑选，在 Joyagoo 下单。'],disclaimer:['Not affiliated with Joyagoo. Some links are referral links. Product prices exclude service fees and international shipping; confirm final details on Joyagoo.','本站独立运营，与 Joyagoo 无官方隶属关系。部分链接含推荐参数。商品价格不含服务费及国际运费，最终价格及商品信息请在 Joyagoo 核实。'],edition:['THE FINDS BOOK · ONLINE EDITION','商品发现手册 · 在线版']};
const tr=(a,b)=>{
 let key=a,count=null;
 if(/^All \d+ questions$/.test(a)){key='All {count} questions';count=a.match(/\d+/)[0]}
 else if(/^\d+ useful answers about/.test(a)){key='{count} useful answers about finding products, ordering through Joyagoo and using this website.';count=a.match(/\d+/)[0]}
 const text=locale.ui[key]??(lang==='zh-CN'?b:a)??a;
 return count===null?text:text.replace('{count}',count);
};const ci=c=>({All:tr('All finds','全部商品'),Shoes:tr('Shoes & slippers','鞋靴 / 拖鞋'),'T-Shirts':tr('T-shirts','T 恤'),Clothing:tr('Clothing','服装'),Hoodies:tr('Hoodies','卫衣'),Pants:tr('Pants & shorts','长裤 / 短裤'),Bags:tr('Bags','包袋'),Belts:tr('Leather belts','皮带'),Perfume:tr('Perfume','香水'),Electronics:tr('Electronics','电子产品'),Accessories:tr('Other finds','其他商品')})[c]||c;
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const galleries={},galleryPending=new Set(),galleryErrors=new Set();let viewer={id:null,url:null,group:null,index:0};
const rates={USD:1,EUR:.95,GBP:.8,CAD:1.4,AUD:1.55,CNY:7.2};
const money=p=>p==null||!Number.isFinite(p)||p<=0?tr('See current price','查看实时价格'):new Intl.NumberFormat(lang==='zh-CN'?'zh-CN':'en-US',{style:'currency',currency,currencyDisplay:'narrowSymbol'}).format(p*rates[currency]);
const note=()=>tr('Listed item prices only. Currency conversions are illustrative estimates; check the final quote on Joyagoo.','仅为商品标价。汇率换算是展示估值，实际金额请以 Joyagoo 最终报价为准。');
const buy=id=>'https://joyagoo.com/product/?shop_type=weidian&id='+id+'&ref=300189539';
const photo=(p,i=0)=>p.images[i]||p.images[0];
const faq=[
['What is Joyagoo Finds Book?','Joyagoo Finds Book is an independent product discovery website. You can browse categories, view the product photos available from our source catalog and follow a product link to Joyagoo. We do not take orders or payments.','Joyagoo Finds Book 是什么？','这是一个独立商品发现网站。你可以按分类浏览商品、查看主站提供的图片，并通过商品链接前往 Joyagoo。本站不接收订单或付款。'],
['How do I buy an item I find here?','Open the item page and choose “Buy on Joyagoo”. Review the live listing, select the exact size and style, and follow the checkout process in your Joyagoo account. Confirm availability before paying.','如何购买这里的商品？','打开商品详情页，点击“在 Joyagoo 购买”。在实时页面核对商品，选择准确尺码和款式，并在你的 Joyagoo 账户内完成结算。付款前请确认库存。'],
['Do prices include international shipping?','No. The prices shown are item prices from the source catalog. Domestic delivery, agent services, payment charges and international shipping may be added separately. Review all charges in your account.','价格包含国际运费吗？','不包含。本站显示主站商品标价。国内运输、代购服务、支付手续费及国际运输可能需要另外付费，请在账户内核对全部费用。'],
['Are you the official Joyagoo website?','No. This site is independently operated. Account support, payments, orders, returns and parcel questions should be handled through the official Joyagoo service.','这是 Joyagoo 官方网站吗？','不是。本站独立运营。账户、支付、订单、退货及包裹问题请联系 Joyagoo 官方服务。'],
['Why can the live price be different?','Sellers can change prices, variations and availability. Source catalog prices may be out of date or show the starting price for a collection. The live price for your selected option is the one to check.','为什么跳转后的价格不同？','卖家可能调整价格、款式和库存。主站标价可能未及时更新，或仅为系列起价。请核对所选款式的实时价格。'],
['How do I search for a product?','Search by an English product name, a keyword or the Weidian product ID. You can also choose a category. Clear the search and select all finds to return to the full preview catalog.','如何搜索商品？','可以输入英文商品名、关键词或微店商品 ID，也可以选择分类。清空搜索并选择全部商品，即可返回完整预览目录。'],
['How do saved finds work?','Use the bookmark button on a product card. Your saved list stays in this browser’s local storage. It does not create a Joyagoo cart or synchronize between devices.','收藏如何使用？','点击商品卡片右上角的收藏按钮。收藏保存在当前浏览器本地，不会添加到 Joyagoo 购物车，也不会跨设备同步。'],
['What does a Weidian product ID identify?','It identifies the source listing. Our product links insert that ID into the Joyagoo URL, so each card opens its corresponding source item. Still verify the live title and selected variation.','微店商品 ID 是什么？','它用于识别源商品链接。本站将对应 ID 填入 Joyagoo 商品链接，确保每张卡片跳转到相应商品。仍请核对实时标题和款式。'],
['Can I change the displayed currency?','Yes. Use the currency selector in the navigation. Non-USD conversions are illustrative estimates. The agent’s exchange rate, payment currency and fees can differ.','可以切换显示货币吗？','可以，使用导航中的货币菜单。非美元换算仅用于展示估值，代购平台的实际汇率、支付币种及手续费可能不同。'],
['Does changing language translate seller options?','The language menu changes this site’s interface and editorial help. Original product titles remain as supplied by the source catalog. Seller options and checkout are managed on Joyagoo.','语言切换会翻译卖家选项吗？','语言菜单切换本站界面与帮助内容。商品原标题保留来源提供的名称。卖家选项及结算页面由 Joyagoo 管理。'],
['Are all of the photos QC photos?','No. Product photos and style options come from the matching Weidian listing. The QC section shows archive photos from the matching main-site listing, excluding its cover. Review your own order’s QC photos before shipping.','所有图片都是 QC 实拍图吗？','不是。商品轮播和款式图片来自对应微店商品，QC 板块展示主站同一商品的历史实拍图，并排除主图。国际发货前仍需检查你自己订单的 QC 照片。'],
['How do I check warehouse QC photos?','When photos become available for your own order, review them in your Joyagoo account. Check the size label, color, visible condition and accessories before choosing your next step.','如何查看仓库 QC 图？','你的订单产生照片后，请在 Joyagoo 账户内查看。检查尺码标签、颜色、可见外观和配件，再决定下一步操作。'],
['Can I rely on a size letter alone?','No. A size such as M or L can differ between sellers and styles. Compare the listing’s measurements with a garment you own, and ask the agent for clarification when details are missing.','只看 M、L 等尺码就够了吗？','不够。不同卖家和款式的尺码可能不同。请将商品尺寸表与现有衣物对比；资料不足时向代购客服确认。'],
['What should I check before payment?','Confirm the source item, variation, measurements, quantity, stock, total item cost and any seller delivery charge. Read the current service and return terms on the platform.','付款前应检查什么？','确认源商品、款式、尺寸、数量、库存、商品总价及卖家运费，并阅读平台当前服务与退货条款。'],
['Why does a product link show an unavailable item?','The seller may have removed or restricted the listing, or the agent may be unable to load it. We cannot restore a seller listing. Recheck later or contact Joyagoo with the source item ID.','为什么商品链接显示不可用？','卖家可能下架或限制商品，代购平台也可能暂时无法加载。本站无法恢复卖家链接；可稍后重试，或携带商品 ID 联系 Joyagoo。'],
['Can I order directly on this website?','No. Checkout takes place on Joyagoo. This site is a discovery catalog and does not collect your shipping address, payment information or order payment.','可以直接在本站下单吗？','不可以。订单结算在 Joyagoo 完成。本站用于商品发现，不收集你的收货地址、支付资料或订单款项。'],
['How do I choose an international shipping method?','Use the options shown for your packed parcel, destination, weight and item restrictions. Compare tracking, estimated delivery ranges and coverage terms. Availability can vary by route.','如何选择国际运输方式？','根据打包后的包裹、目的地、重量及商品限制，查看可用线路。对比追踪、预计时效及保障条款，不同目的地的选项可能不同。'],
['What is volumetric weight?','Some shipping services calculate a chargeable weight using parcel dimensions as well as actual weight. Ask for the specific route’s formula and check the quote after packing.','什么是体积重？','部分运输线路根据包裹尺寸和实际重量计算计费重。请查询具体线路的计算公式，并在打包后核对报价。'],
['Are delivery dates guaranteed here?','No. This site does not quote or guarantee delivery dates. Seller dispatch, warehouse processing, customs and the selected carrier can all affect timing. Refer to your order and carrier tracking.','本站保证到货日期吗？','不保证。卖家发货、仓库处理、海关及承运商均可能影响时间，请以订单状态和物流追踪为参考。'],
['How do I request a return or exchange?','Contact Joyagoo from the order page as early as possible. Eligibility depends on the seller’s terms, the order stage and the platform’s current policy. Do not assume every item can be returned.','如何申请退换货？','尽早从订单页面联系 Joyagoo。是否支持退换取决于卖家条款、订单阶段及平台现行政策，并非所有商品都支持。'],
['How do referral links work?','Registration and product buttons can include referral parameters. We may receive a referral benefit. Review the platform’s actual terms; this site does not promise discounts or rewards.','推荐链接如何运作？','注册和商品按钮可能包含推荐参数，本站可能获得推荐收益。具体规则以平台实际条款为准，本站不承诺优惠或奖励。'],
['Why are some photos missing?','A source listing may not supply all photo types, or an image may be unavailable. This preview does not replace missing QC or style photos with the main product image.','为什么部分图片缺失？','源页面可能没有全部图片类型，或图片暂时不可用。本站不会用主图冒充缺失的 QC 图或款式图。'],
['How do I open and close an enlarged photo?','Click a product photo to open the viewer. Close it with the close button, by clicking outside the image or with the Escape key on a keyboard.','如何放大和关闭图片？','点击商品图片打开查看器。可点击关闭按钮、图片外部区域，或使用键盘 Escape 键关闭。'],
['Where can I find help for a payment problem?','Contact the official platform support through your signed-in account. This website cannot view transactions, reverse charges or resolve payment disputes. Never post payment credentials in public.','支付出现问题在哪里求助？','请登录官方平台账户联系平台客服。本站无法查看交易、撤销扣款或处理支付争议，请勿公开支付凭证中的敏感资料。'],
['How often does this catalog update?','This catalog is a source-catalog snapshot prepared on 26 December 2026. It does not automatically synchronize inventory or prices. Always verify the live listing before buying.','目录多久更新一次？','当前预览为 2026 年 12 月 26 日采集的主站商品快照，不会自动同步库存或价格。购买前请核对实时页面。'],

 [
  "How can I check that photos and the buying link belong to the same item?",
  "Use the Weidian item ID as your reference. Compare the item ID in this detail page’s address with the ID in the Joyagoo destination link. Similar names or colors can belong to different listings, so also compare the live listing and selected option before ordering.",
  "如何确认图片与购买链接属于同一件商品？",
  "以微店商品 ID 为核对依据。将本站详情页地址中的商品 ID 与 Joyagoo 跳转链接中的 ID 对照。相似的名称或颜色可能属于不同链接，下单前还应核对实时商品页面与所选款式。"
 ],
 [
  "Does clicking a style photo select that variation for my order?",
  "No. A style thumbnail only changes the picture in the main viewing frame on this website. It does not choose a size, color or quantity in a Joyagoo order. After following the buying link, select and confirm the exact option on Joyagoo.",
  "点击款式图会替我的订单选中对应款式吗？",
  "不会。本站的款式缩略图仅用于切换上方主图框中的预览图片，不会为 Joyagoo 订单选择尺码、颜色或数量。进入购买链接后，请在 Joyagoo 页面重新选择并确认准确款式。"
 ],
 [
  "How do I see styles beyond the first two rows?",
  "The style area shows up to two rows at a time. Scroll inside that area to reach the remaining available thumbnails, then choose a photo to display it in the main frame. The visible two-row limit does not mean that the listing only has those options.",
  "款式图超过两行后如何查看？",
  "款式区域一次最多显示两行。请在该区域内向下滚动，继续查看其余可用缩略图，点击后即可在主图框中预览。页面只显示两行，并不代表商品只有这些款式。"
 ],
 [
  "Where are language and currency controls on a phone?",
  "Both selectors are visible in the top navigation beside the menu button. The language selector shows a compact code; open it to choose from all 24 languages by their native names. The currency selector shows a code such as USD or EUR. You can change them directly without opening the navigation menu.",
  "手机端在哪里切换语言和货币？",
  "两个下拉选择器直接显示在顶部导航栏中，位于菜单按钮旁边。语言选择器显示简短语言标识，展开后可以按各自名称选择 24 种语言；货币选择器显示 USD、EUR 等代码。无需展开导航菜单，就能直接切换。"
 ],
 [
  "What does “See current price” mean?",
  "It means this catalog does not have a usable listed price for that item. It does not mean the item is free. Open the corresponding Joyagoo listing, choose the intended option and check the displayed item price and any additional charges there.",
  "“查看实时价格”是什么意思？",
  "表示当前目录没有这件商品可用的标价，并不代表商品免费。请打开对应的 Joyagoo 商品链接，选择目标款式，再核对页面显示的商品价格及其他费用。"
 ],
 [
  "Will changing pages remove my search or sorting choice?",
  "Within the current browsing session, pagination keeps the active search text, category, saved-list filter and sorting choice. Changing the search, category or sort starts the matching list from its first page. A full page reload can reset browsing filters, so check the controls if results look different.",
  "翻页会丢失搜索、分类或排序条件吗？",
  "在当前浏览会话中，翻页会保留搜索词、分类、收藏筛选和排序条件。修改搜索、分类或排序后，匹配列表会从第一页重新开始。整页刷新可能重置浏览筛选，如果结果发生变化，请重新查看筛选栏。"
 ],
 [
  "Why can a search or saved list be empty?",
  "Check the search text, selected category and whether the Saved tab is active. These conditions can narrow the same list together. Clear the search, choose All finds and return to the full list to browse again; changing currency alone will not restore filtered-out products.",
  "为什么搜索结果或收藏列表是空的？",
  "先检查搜索词、当前分类，以及是否选中了收藏筛选。这些条件可能同时缩小结果范围。可以清空搜索，选择全部商品并返回完整列表；单独切换货币不会恢复被筛选掉的商品。"
 ],
 [
  "Does the photo count on a product card indicate stock?",
  "No. It describes image entries available in this catalog, not the number of items in stock or included in an order. A source image can appear in more than one photo group. Open the detail page to inspect the available pictures and check live stock on Joyagoo.",
  "商品卡片上的图片数量代表库存吗？",
  "不代表。该数字描述本站目录中的图片条目，并不是库存数量，也不是一个订单包含的商品件数。同一源图片可能出现在不同图片分组中。请打开详情页查看图片，并在 Joyagoo 核实实时库存。"
 ],
 [
  "What should I do when photos fail to load?",
  "Use Reload photos if the gallery reports a loading problem. If a particular image shows a retry message, tap that image to request the same source photo again, including in the enlarged viewer. A permanently unavailable source image may still fail; a retry does not replace it with another product or a cover photo.",
  "图片加载失败时应该怎么办？",
  "如果图库提示加载异常，可点击重新加载图片。某张图片显示重试提示时，可以点击该图片重新请求相同源图，放大查看器中也适用。如果源图片已经失效，重试后仍可能失败；本站不会换成其他商品图片或用主图冒充缺图。"
 ],
 [
  "Why are Previous and Next disabled for some products?",
  "Those controls cycle through seller carousel photos. If the source only provides one carousel image, there is no different carousel photo to switch to, so both controls are disabled. Available style thumbnails and QC photos remain separate and can still be opened.",
  "为什么有些商品的上一张、下一张按钮不可用？",
  "这两个按钮用于切换卖家轮播图。如果来源只提供一张轮播图片，就没有其他轮播图可切换，因此两个按钮会停用。商品已有的款式图和 QC 图仍属于独立区域，可以继续查看。"
 ],
 [
  "Does saving a find remember the color or size I previewed?",
  "No. A saved find records the product listing in this browser, not a specific color, size or purchase quantity. Previewing a style or saving its product does not reserve that option. When you are ready to buy, open the listing and confirm your choices on Joyagoo.",
  "收藏商品会记住我预览的颜色或尺码吗？",
  "不会。收藏保存的是当前浏览器中的商品链接，并不会保存具体颜色、尺码或购买数量。预览或收藏商品也不会预留所看款式。准备购买时，请打开商品链接，在 Joyagoo 重新确认选项。"
 ],
 [
  "How can I share a specific product page?",
  "Open that product detail page and copy the complete address from your browser. Keep the product part of the address so it opens the same listing rather than only the homepage. A private-preview recipient still needs access permission; sharing a link does not share your saved list or Joyagoo account.",
  "如何分享某件商品的详情页？",
  "先打开该商品详情页，再复制浏览器中的完整地址。请保留地址中的商品部分，避免只分享首页。私有预览的接收者仍需具备访问权限；分享商品链接不会共享你的收藏列表或 Joyagoo 账户。"
 ],
 [
  "Can I upload a photo or search using an image?",
  "This website currently offers text search by product keywords, category terms or Weidian item ID. It does not provide a photo-upload or image-search feature. Use the available text search and photo galleries to compare listings; uploading images is not part of this site's browsing process.",
  "可以上传照片或用图片搜索商品吗？",
  "本站目前提供商品关键词、分类词和微店商品 ID 的文字搜索，没有照片上传或图片搜索功能。可以结合文字搜索和商品图库对比链接，浏览本站不需要上传图片。"
 ],
 [
  "Why do some photos have space around them?",
  "Photos are fitted into the viewing area while preserving their original proportions. Portrait or wide pictures, and files that already contain borders, can therefore show surrounding space. Open the enlarged viewer to inspect the original image; the layout does not crop it to force every source photo into the same shape.",
  "为什么有些图片周围仍有留白？",
  "图片会保持原始比例适配展示区域。竖图、横图以及源文件自带白边的图片，周围仍可能出现留白。可以打开大图查看原图细节；页面不会为了让所有源图外形相同而强行裁剪图片。"
 ],
 [
  "Will switching language or currency change the product I am viewing?",
  "No. The controls update this site's interface or displayed price. The current product ID, destination buying link and saved products stay the same. Seller photos and source titles are not new order selections, and these controls do not change settings in your Joyagoo account.",
  "切换语言或货币会改变正在查看的商品吗？",
  "不会。选择器只更新本站界面或显示价格，当前商品 ID、购买跳转链接和收藏商品保持不变。卖家图片和源商品标题不是新的下单选项，这些控件也不会修改你的 Joyagoo 账户设置。"
 ]

];
const homeFaq=[0,1,2,3,5,6,10,12,16,28].map(index=>faq[index]);
function faqs(items){return items.map(f=>{const pair=locale.faq[faq.indexOf(f)];return `<details><summary>${esc(pair[0])}</summary><p>${esc(pair[1])}</p></details>`}).join('')}
function card(p){return `<article class="productcard"><button class="save ${saved.includes(p.id)?'saved':''}" data-save="${p.id}" aria-label="${saved.includes(p.id)?tr('Unsave product','取消收藏商品'):tr('Save product','收藏商品')}" aria-pressed="${saved.includes(p.id)}">${saved.includes(p.id)?'♥':'♡'}</button><a href="#product/${p.id}"><div class="productimage"><img referrerpolicy="no-referrer" src="${photo(p)}" loading="lazy" alt="${esc(p.title)}"></div><div class="productmeta"><span>${ci(p.category)}</span><span>${p.photoCount||p.images.length} ${tr('photos','张图片')}</span></div><h3>${esc(p.title)}</h3><div class="price">${money(p.price)}</div></a></article>`}
function categories(){return cats.map((c,i)=>`<button class="category" data-cat="${c}"><span class="catnum">${['◒','◯','◇','⌁','Ⅱ','▱','✳'][i]}</span><div><span>${ci(c)}</span><small>${products.filter(p=>p.category===c).length} ${tr('finds','件商品')}</small></div></button>`).join('')}
function searchform(cl=''){return `<form class="searchbox ${cl}" role="search"><input aria-label="${tr('Search products','搜索商品')}" name="search" placeholder="${tr('Search shoes, hoodies, bags…','搜索鞋靴、卫衣、包袋等分类…')}" value="${esc(query)}"><button type="submit">${tr('Search','搜索')}</button></form>`}
function home(){
const picks=[...cats.map(c=>products.find(p=>p.category===c)).filter(Boolean)];
const featured=[...picks,...products.filter(p=>!picks.includes(p))].slice(0,12);
return `<div class="wrap homecompact"><section class="introbar"><div class="introtitle"><div class="eyebrow">${tr('THE JOYAGOO SPREADSHEET','JOYAGOO 商品电子表格')}</div><h1>Joyagoo <em>Finds Book.</em></h1><p>${tr('Your everyday finds, all in one book.','日常好物发现，一册尽览。')}</p></div><div class="introsearch">${searchform()}<div class="introhint"><span>${products.length.toLocaleString()} ${tr('finds to explore','件商品等你发现')}</span><a href="#guide">${tr('First time here? Read the guide','初次使用？查看购买指南')}</a></div></div></section><section class="shopfront"><div class="categorynav" aria-label="${tr('Product categories','商品分类')}"><button class="active" data-homeall>${tr('All finds','全部商品')}</button>${cats.map(c=>`<button data-cat="${c}">${ci(c)}</button>`).join('')}</div><div class="sectionhead shopheading"><div><h2>${tr('Open the book. Find your next favorite.','翻开手册，发现下一件心动好物。')}</h2><p>${tr('A selection from the full source catalog.','来自主站完整商品目录的精选。')}</p></div><a class="textlink" href="#catalog">${tr('Browse all','浏览全部')} ${products.length.toLocaleString()} ${tr('finds','件商品')}</a></div><div class="productgrid">${featured.map(card).join('')}</div><div class="collectionend"><span>${tr('There’s more in the book.','手册中还有更多好物。')}</span><a class="primary" href="#catalog">${tr('Explore the full spreadsheet','浏览完整电子表格')}</a></div><p class="source-note">${note()}</p></section><div class="quickguide"><div><span class="eyebrow">${tr('NEW TO JOYAGOO?','JOYAGOO 购物新手？')}</span><h2>${tr('Find it. Check it. Make it yours.','发现好物，核对细节，再下单。')}</h2></div><a class="secondary" href="#guide">${tr('Buying guide','购买指南')}</a></div><section class="faqpreview"><div><div class="eyebrow">${tr('HELPFUL NOTES','贴心解答')}</div><h2>${tr('A few things to know.','先了解这些。')}</h2><a class="textlink" href="#faq">${tr('All '+faq.length+' questions','查看全部 '+faq.length+' 条问答')}</a></div><div>${faqs(homeFaq)}</div></section></div>`}

const categorySearch={Shoes:'shoes slippers 鞋靴 拖鞋','T-Shirts':'t-shirts tshirts tees T恤 T 恤',Clothing:'clothing 服装',Hoodies:'hoodies hoodie 卫衣',Pants:'pants shorts 长裤 短裤',Belts:'belts leather belts 皮带',Bags:'bags bag 包袋',Perfume:'perfume 香水',Electronics:'electronics 电子产品',Accessories:'accessories other finds 其他商品 配饰'};
const normalizeSearch=value=>String(value).normalize('NFKC').toLowerCase().replace(/[\s\-–—]+/g,'');
function filtered(){return products.filter(p=>(category==='All'||p.category===category)&&(tab!=='saved'||saved.includes(p.id))&&(!query||normalizeSearch(`${p.title} ${p.id} ${p.category} ${categorySearch[p.category]||''} ${window.JFB_CATEGORY_ALIASES?.[p.category]||ci(p.category)}`).includes(normalizeSearch(query)))).sort((a,b)=>sort==='low'?(a.price>0?a.price:Infinity)-(b.price>0?b.price:Infinity):sort==='high'?(b.price>0?b.price:-Infinity)-(a.price>0?a.price:-Infinity):0)}
function catalog(){let list=filtered();let pages=Math.max(1,Math.ceil(list.length/limit));page=Math.min(page,pages);return `<div class="wrap"><div class="pagehead"><div class="eyebrow">${tr('THE COMPLETE COLLECTION','完整商品目录')}</div><h1>Joyagoo ${tr('Spreadsheet','电子表格')}</h1><p>${tr('Browse the book by category, save your favorites and take a closer look at every find.','按分类翻阅商品手册，收藏心仪款式，查看商品细节。')}</p></div>${searchform('catalogsearch')}<div class="catalogcategories">${['All',...cats].map(c=>`<button data-filter="${c}" class="${category===c?'active':''}">${ci(c)}</button>`).join('')}</div><div class="filterbar"><div class="tabs"><button data-tab="all" class="${tab==='all'?'active':''}">${tr('All finds','全部')} (${products.length})</button><button data-tab="saved" class="${tab==='saved'?'active':''}">${tr('Saved','收藏')} (${saved.length})</button></div><select id="sort" aria-label="${tr('Sort products','商品排序')}"><option value="recent">${tr('Catalog order','目录顺序')}</option><option value="low">${tr('Price: low to high','价格从低到高')}</option><option value="high">${tr('Price: high to low','价格从高到低')}</option></select></div><div class="catalogbody"><div class="productgrid">${list.slice((page-1)*limit,page*limit).map(card).join('')||`<div class="empty">${tr('No finds here yet. Try another keyword or category.','暂无匹配商品，请尝试其他关键词或分类。')}</div>`}</div>${pages>1?`<div class="pagination"><button class="secondary" data-page="${page-1}" ${page===1?'disabled':''}>${tr('Previous','上一页')}</button><label>${tr('Page','第')} <select id="pagepick" aria-label="${tr('Page number','页码')}">${Array.from({length:pages},(_,i)=>`<option value="${i+1}" ${page===i+1?'selected':''}>${i+1}</option>`).join('')}</select> / ${pages}</label><button class="secondary" data-page="${page+1}" ${page===pages?'disabled':''}>${tr('Next','下一页')}</button></div>`:''}<p class="source-note">${list.length} ${tr('matching finds','件匹配商品')} · ${note()}</p></div></div>`}
function detail(id){
const p=products.find(p=>p.id===id);if(!p)return `<div class="wrap pagehead"><h1>${tr('Item not found','未找到商品')}</h1><a href="#catalog">${tr('Return to spreadsheet','返回电子表格')}</a></div>`;
const g=galleries[id]||{carousel:[],styles:[],qc:[]};
if(!galleries[id]&&!galleryPending.has(id)&&!galleryErrors.has(id))loadGallery(id);
if(viewer.id!==id||(viewer.group==='cover'&&(g.styles.length||g.carousel.length))){viewer={id,url:g.styles[0]||g.carousel[0]||photo(p),group:g.styles.length?'styles':g.carousel.length?'carousel':'cover',index:0}}
return `<div class="wrap productpage"><div class="breadcrumb"><a href="#catalog">${tr('Spreadsheet','电子表格')}</a> / ${ci(p.category)}</div><div class="productdetail typedgallery"><div class="galleryleft"><button class="mainphoto" data-light="${viewer.url}" aria-label="${tr('Enlarge product photo','放大商品图片')}"><img referrerpolicy="no-referrer" id="mainphoto" src="${viewer.url}" alt="${esc(p.title)}" draggable="false"></button>${g.carousel.length?`<div class="carouselheading"><span>${tr('Product photos','商品轮播图')}</span><div><button data-cycle="-1" ${g.carousel.length<2?'disabled':''}>${tr('Previous','上一张')}</button><button data-cycle="1" ${g.carousel.length<2?'disabled':''}>${tr('Next','下一张')}</button></div></div><div class="photothumbs" tabindex="0" role="group" aria-label="${tr('Product photos, scroll horizontally for more','商品轮播图，可横向滑动查看更多')}">${g.carousel.map((src,i)=>`<button class="${viewer.group==='carousel'&&viewer.index===i?'active':''}" data-photo="${src}" data-group="carousel" data-index="${i}" aria-label="${tr('Product photo','商品轮播图')} ${i+1}"><img referrerpolicy="no-referrer" src="${src}" alt="${esc(p.title)} ${i+1}" loading="lazy"></button>`).join('')}</div>`:''}<div class="galleryload" role="status">${galleryErrors.has(id)?`<span>${tr('Photos could not load.','图片暂时无法加载。')}</span> <button class="secondary" id="retry-gallery" data-gallery-retry="${id}">${tr('Reload photos','重新加载图片')}</button>`:!galleries[id]?tr('Loading photos…','正在加载图片…'):''}</div></div><div class="detailcopy"><h1>${esc(p.title)}</h1><div class="detailprice">${money(p.price)}</div><a class="primary" data-buy="${p.id}" href="${buy(p.id)}" target="_blank" rel="sponsored noopener">${tr('Buy on Joyagoo','在 Joyagoo 购买')}</a><button class="secondary" aria-pressed="${saved.includes(p.id)}" data-save="${p.id}">${saved.includes(p.id)?tr('Saved to your book','已收藏到手册'):tr('Save this find','收藏这件商品')}</button>${g.styles.length?`<div class="stylepanel"><h2>${tr('Styles','款式图')}</h2><div class="stylegrid" tabindex="0" role="group" aria-label="${tr('Style photos, scroll for more','款式图片，可向下滚动查看更多')}">${g.styles.map((src,i)=>`<button data-photo="${src}" data-group="styles" data-index="${i}" class="${viewer.group==='styles'&&viewer.index===i?'active':''}" aria-label="${tr('View style','查看款式')} ${i+1}"><img referrerpolicy="no-referrer" src="${src}" alt="${tr('Style','款式')} ${i+1}" loading="lazy"></button>`).join('')}</div></div>`:''}</div></div>${g.qc.length?`<section class="qcsection"><h2>${tr('QC Photos','QC 实拍图')}</h2><div class="qcgrid">${g.qc.map((src,i)=>`<button data-light="${src}" aria-label="${tr('Enlarge QC photo','放大 QC 图片')} ${i+1}"><img referrerpolicy="no-referrer" src="${src}" alt="${tr('QC photo','QC 实拍图')} ${i+1}" loading="lazy"></button>`).join('')}</div></section>`:''}</div>`}
function choosePhoto(url,group,index){viewer={...viewer,url,group,index};const img=$('#mainphoto');if(!img)return;img.closest('.imageframe')?.querySelector('.image-retry')?.remove();img.classList.remove('image-failed');img.src=url;$('.mainphoto').dataset.light=url;$$('[data-photo]').forEach(b=>{const active=b.dataset.group===group&&Number(b.dataset.index)===index;b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active))});const selected=$('[data-photo].active');if(selected?.closest('.photothumbs')){const strip=selected.parentElement,box=selected.getBoundingClientRect(),edge=strip.getBoundingClientRect();const offset=box.left<edge.left?box.left-edge.left:box.right>edge.right?box.right-edge.right:0;if(offset)strip.scrollTo({left:strip.scrollLeft+offset,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'})}}
function loadGallery(id){
 galleryPending.add(id);galleryErrors.delete(id);
 const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),20000);
 fetch('/galleries/'+encodeURIComponent(id)+'.json',{signal:controller.signal}).then(r=>{if(!r.ok)throw Error('Gallery unavailable');return r.json()}).then(data=>{
  if(data.id!==id||!['carousel','styles','qc'].every(k=>Array.isArray(data[k])))throw Error('Invalid gallery');
  galleries[id]=data;
 }).catch(()=>galleryErrors.add(id)).finally(()=>{clearTimeout(timeout);galleryPending.delete(id);if(location.hash==='#product/'+id)render(true)});
}
function sizeStyleGrid(){
 const detail=$('.typedgallery'),grid=$('.stylegrid');if(!detail)return;
 let row,gutter=0;
 if(grid){gutter=grid.offsetWidth-grid.clientWidth;const css=getComputedStyle(grid),columns=css.gridTemplateColumns.split(' ').filter(Boolean).length,gap=parseFloat(css.columnGap)||0,padding=(parseFloat(css.paddingLeft)||0)+(parseFloat(css.paddingRight)||0);row=(grid.clientWidth-padding-gap*(columns-1))/columns;if(row>0)grid.style.setProperty('--style-row',row+'px')}
 else {const columns=matchMedia('(min-width:821px) and (max-width:1100px)').matches?4:5,gap=parseFloat(getComputedStyle(detail).getPropertyValue('--photo-gap'))||8,scrollbar=Math.max(0,innerWidth-document.documentElement.clientWidth);gutter=scrollbar;row=($('.detailcopy').getBoundingClientRect().width-4-scrollbar-gap*(columns-1))/columns}
 if(row>0)detail.style.setProperty('--detail-thumb',row+'px');detail.style.setProperty('--detail-scrollbar',Math.max(0,gutter)+'px');
}
function alignDetailColumns(){
 const left=$('.galleryleft'),right=$('.typedgallery .detailcopy'),frame=$('.typedgallery .mainphoto');if(!left||!right||!frame)return;
 frame.style.removeProperty('width');
 if(matchMedia('(max-width:820px)').matches){frame.style.removeProperty('height');right.style.removeProperty('--gallery-height');return}
 const width=left.getBoundingClientRect().width;
 frame.style.height=width+'px';
 const baseHeight=left.getBoundingClientRect().height;
 right.style.setProperty('--gallery-height',baseHeight+'px');
 const height=right.getBoundingClientRect().height;
 frame.style.height=(width+Math.max(0,height-baseHeight))+'px';
}
function updateDetailLayout(){sizeStyleGrid();alignDetailColumns()}
function attachImageRecovery(){
 $$('#app img,#lightbox img').forEach(img=>{
  if(!img.dataset.recoveryBound){img.dataset.recoveryBound='true';img.addEventListener('click',e=>{if(!img.classList.contains('image-failed'))return;e.preventDefault();e.stopPropagation();const url=img.src;img.classList.remove('image-failed');img.parentElement.querySelector('.image-status')?.remove();img.removeAttribute('src');img.src=url},true)}
  img.onerror=()=>{img.classList.add('image-failed');const frame=img.parentElement;frame.classList.add('imageframe');if(!frame.querySelector('.image-status')){const message=document.createElement('span');message.className='image-status';message.textContent=tr('Photo unavailable · tap to retry','图片未加载 · 点击重试');frame.append(message)}};
  img.onload=()=>{img.classList.remove('image-failed');img.parentElement.classList.remove('imageframe');img.parentElement.querySelector('.image-status')?.remove()};
  if(img.complete&&img.currentSrc&&!img.naturalWidth)img.onerror();
 });
}
function cyclePhoto(direction){const g=galleries[viewer.id];if(!g?.carousel.length)return;const idx=(viewer.group==='carousel'?viewer.index:(direction>0?-1:0));const next=(idx+direction+g.carousel.length)%g.carousel.length;choosePhoto(g.carousel[next],'carousel',next)}

const guide=[['Find the right listing','Browse categories or search for an English name or Weidian item ID. Open the detail page and compare the available source photos.','找到准确商品','浏览分类，或使用英文名称、微店 ID 搜索。打开详情页，对比主站提供的商品图片。'],['Create or sign in to your Joyagoo account','Use Join Joyagoo to open registration, or sign in on the official website. Keep your account details on the official platform.','注册或登录 Joyagoo','点击 Join Joyagoo 打开注册页面，或在官方网站登录。账户资料仅在官方平台填写。'],['Open the product on Joyagoo','Use Buy on Joyagoo. The link carries the corresponding Weidian product ID. Check that the live listing matches your intended item.','在 Joyagoo 打开商品','点击“在 Joyagoo 购买”。链接包含对应微店商品 ID，请核对实时页面与目标商品一致。'],['Choose the exact variation','Compare the size chart with your own measurements. Select color, size and quantity, and check whether the chosen option is in stock.','选择准确款式','根据自身尺寸对照尺码表，选择颜色、尺码及数量，并确认所选款式有货。'],['Review costs and place your order','Check the product total, domestic delivery and any service or payment fees displayed by the platform. Read current terms before submitting payment.','核对费用并下单','查看商品合计、国内运输及平台显示的服务费或支付费用，付款前阅读当前交易条款。'],['Follow the order to the warehouse','Check your order status in your account. Seller dispatch and warehouse processing vary; ask official support about unexpected delays.','跟进商品入库','在账户内查看订单状态。卖家发货及仓库处理时间可能不同，出现异常延误时联系官方客服。'],['Review the photos for your order','When warehouse photos are available, inspect the selected variation, visible condition and accessories. Request clarification before shipping if something looks wrong.','查看订单实拍图','仓库照片可用后，检查款式、外观及配件。发现问题时，在国际发货前申请确认。'],['Prepare your parcel','Select eligible stored items and review destination details. Check restrictions and available packing options for the specific goods.','准备运输包裹','选择可寄送的在库商品并核对目的地信息，检查具体商品限制及可用包装选项。'],['Compare shipping options','Review the chargeable weight, route availability, estimated delivery range, tracking and coverage terms. Pay only after checking the final quote.','对比运输选项','核对计费重、线路可用性、预计时效、追踪及保障条款，检查最终报价后再支付。'],['Track delivery and check your parcel','Use the platform and carrier tracking. Follow any legitimate customs instructions for your destination, and check the items after delivery.','追踪收货并检查包裹','使用平台及承运商追踪信息，按目的地要求处理正规的清关事项，收到包裹后核对商品。']];
function guidepage(){return `<div class="wrap"><div class="pagehead"><div class="eyebrow">${tr('THE BUYING COMPANION','购物实用手册')}</div><h1>${tr('Your first Joyagoo find.','你的第一件 Joyagoo 好物。')}</h1><p>${tr('A practical checklist for the journey from browsing to delivery. Platform screens and available services can change; use the live account interface as your reference.','从浏览到收货的实用清单。平台界面与服务可能变化，请以账户中的实时页面为准。')}</p></div><div class="guidefull"><aside>${guide.map((x,i)=>`<a href="#guide/step-${i}">${i+1}. ${esc(locale.guide[i][0])}</a>`).join('')}</aside><article>${guide.map((x,i)=>`<div class="guidecard" id="step-${i}"><div class="eyebrow">${tr('STEP','步骤')} ${i+1}</div><h2>${esc(locale.guide[i][0])}</h2><p>${esc(locale.guide[i][1])}</p></div>`).join('')}<div class="showmore"><a class="primary" href="https://joyagoo.com/register?ref=301109190" target="_blank" rel="sponsored noopener">Join Joyagoo</a></div></article></div></div>`}
function render(keep=false){
 const y=scrollY,route=location.hash.slice(1)||'home';
 const active=document.activeElement;const focusId=active?.id;const focusSave=active?.dataset?.save;
 const same=currentRoute===route;const openFaq=same&&keep?$$('details').map((d,i)=>d.open?i:-1).filter(i=>i>=0):[];
 if(currentRoute&&!same)routeScroll.set(currentRoute,y);
 styleObserver?.disconnect();
 const isGuide=route==='guide'||/^guide\/step-\d+$/.test(route)||/^step-\d+$/.test(route);
 $('#app').innerHTML=route==='home'?home():route.startsWith('product/')?detail(route.split('/')[1]):route==='faq'?`<div class="wrap"><div class="pagehead"><div class="eyebrow">${tr('HELP, ALL IN ONE CHAPTER','一册解答你的疑问')}</div><h1>${tr('Frequently asked questions.','常见问题解答。')}</h1><p>${tr(faq.length+' useful answers about finding products, ordering through Joyagoo and using this website.','关于商品发现、Joyagoo 购物与网站使用的 '+faq.length+' 条实用问答。')}</p></div><div class="faqfull">${faqs(faq)}</div></div>`:isGuide?guidepage():route==='catalog'?catalog():`<div class="wrap pagehead empty-page"><h1>${tr('Page not found','未找到页面')}</h1><a class="secondary" href="#home">${tr('Return home','返回首页')}</a></div>`;
 $$('[data-i]').forEach(el=>el.textContent=tr(...(dict[el.dataset.i]||['FAQ','常见问题'])));
 document.documentElement.lang=lang;document.documentElement.dir=locale.dir;$('.skip-link').textContent=tr('Skip to content','跳到主要内容');$('#lightbox').setAttribute('aria-label',tr('Product photo viewer','商品图片查看器'));$('.lightclose').setAttribute('aria-label',tr('Close image','关闭图片'));
 const navRoute=route.startsWith('product/')?'catalog':isGuide?'guide':route;
 $$('.desktopnav a,#mobilemenu>a').forEach(a=>{const selected=a.hash==='#'+navRoute;a.classList.toggle('active',selected);if(selected)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});
 if($('#sort'))$('#sort').value=sort;
 bind();attachImageRecovery();updateDetailLayout();if($('.typedgallery')){styleObserver=new ResizeObserver(updateDetailLayout);[$('.galleryleft'),$('.typedgallery .detailcopy'),$('.stylegrid')].filter(Boolean).forEach(el=>styleObserver.observe(el))}
 $$('details').forEach((d,i)=>d.open=openFaq.includes(i));
 currentRoute=route;
 if(keep&&same){if(focusId)document.getElementById(focusId)?.focus({preventScroll:true});else if(focusSave)$(`[data-save="${focusSave}"]`)?.focus({preventScroll:true});}
 scrollTo({top:keep?y:routeScroll.get(route)||0,behavior:'instant'});
 const step=isGuide?route.match(/step-(\d+)$/):null;if(step)document.getElementById('step-'+step[1])?.scrollIntoView({behavior:'instant',block:'start'});
 document.title=(route==='faq'?tr('FAQ','常见问题'):isGuide?tr('Buying Guide','购买指南'):route.startsWith('product/')?products.find(p=>p.id===route.split('/')[1])?.title||tr('Item not found','未找到商品'):route==='home'?tr('Joyagoo Spreadsheet'):route==='catalog'?tr('Joyagoo Spreadsheet'):tr('Page not found','未找到页面'))+' | Joyagoo Finds Book';
}
function persist(){return storage.set('jfb-saved',JSON.stringify(saved))}
function showToast(message){const el=$('#toast');el.textContent=message;el.style.display='block';clearTimeout(showToast.timer);showToast.timer=setTimeout(()=>el.style.display='none',3500)}
function closeMenu(){const m=$('#mobilemenu');m.hidden=true;$('.menu').setAttribute('aria-expanded','false');$('.menu').setAttribute('aria-label',tr('Open menu','打开菜单'))}
function bind(){
 $$('[data-photo]').forEach(b=>b.setAttribute('aria-pressed',String(b.classList.contains('active'))));
 const retry=$('[data-gallery-retry]');if(retry)retry.onclick=()=>{galleryErrors.delete(retry.dataset.galleryRetry);render(true)};
 $$('[data-photo]').forEach(b=>b.onclick=()=>choosePhoto(b.dataset.photo,b.dataset.group,Number(b.dataset.index)));$$('[data-cycle]').forEach(b=>b.onclick=()=>cyclePhoto(Number(b.dataset.cycle)));const frame=$('.mainphoto');if(frame){let touchX=null;frame.addEventListener('touchstart',e=>{touchX=e.changedTouches[0].clientX},{passive:true});frame.addEventListener('touchend',e=>{if(touchX==null)return;const delta=e.changedTouches[0].clientX-touchX;if(Math.abs(delta)>45){cyclePhoto(delta<0?1:-1);frame.dataset.swiped=String(Date.now())}touchX=null},{passive:true})}
 $$('[data-page]').forEach(b=>b.onclick=()=>{page=Number(b.dataset.page);render();document.querySelector('.catalogcategories')?.scrollIntoView()});if($('#pagepick'))$('#pagepick').onchange=e=>{page=Number(e.target.value);render();document.querySelector('.catalogcategories')?.scrollIntoView()};$$('[data-homeall]').forEach(b=>b.onclick=()=>{category='All';tab='all';query='';page=1;location.hash='catalog'}); $$('[data-save]').forEach(b=>b.onclick=()=>{const id=b.dataset.save;saved=saved.includes(id)?saved.filter(x=>x!==id):[...saved,id];if(!persist())showToast(tr('Saved for this visit. Browser storage is unavailable.','已在本次访问中收藏，浏览器存储暂不可用。'));render(true)});$$('[data-cat]').forEach(b=>b.onclick=()=>{category=b.dataset.cat;query='';tab='all';page=1;location.hash='catalog';if(location.hash==='#catalog')render()});$$('[data-product]').forEach(b=>b.onclick=()=>location.hash='product/'+b.dataset.product);$$('[data-filter]').forEach(b=>b.onclick=()=>{category=b.dataset.filter;limit=48;page=1;render(true)});$$('[data-tab]').forEach(b=>b.onclick=()=>{tab=b.dataset.tab;page=1;render(true)});$$('.searchbox').forEach(f=>f.onsubmit=e=>{e.preventDefault();query=f.elements.search.value.trim();category='All';tab='all';limit=48;page=1;if(location.hash==='#catalog')render();else location.hash='catalog'});if($('#sort'))$('#sort').onchange=e=>{sort=e.target.value;page=1;render(true)};$$('[data-thumb]').forEach(b=>b.onclick=()=>{$('#mainphoto').src=b.dataset.thumb;$('.mainphoto').dataset.light=b.dataset.thumb;$$('[data-thumb]').forEach(x=>x.classList.toggle('active',x===b))});$$('[data-light]').forEach(b=>b.onclick=()=>{if(Date.now()-Number(b.dataset.swiped||0)<600){delete b.dataset.swiped;return}$('#lightbox img').src=b.dataset.light;$('#lightbox').showModal();document.body.classList.add('viewer-open');attachImageRecovery()});$$('.guidefull aside a').forEach(a=>a.onclick=e=>{e.preventDefault();const id=a.hash.split('/').pop();document.getElementById(id)?.scrollIntoView({behavior:'smooth'});history.replaceState(null,'',a.hash);currentRoute=a.hash.slice(1)});}
let mobilePicker=null;
function closeMobilePicker(restoreFocus=false){
 const opener=mobilePicker?$(mobilePicker==='language'?'#mlanguage':'#mcurrency'):null;
 $('#mobile-options').hidden=true;mobilePicker=null;
 ['#mlanguage','#mcurrency'].forEach(id=>$(id).setAttribute('aria-expanded','false'));
 if(restoreFocus)opener?.focus({preventScroll:true});
}
function positionMobilePicker(){
 if(!mobilePicker)return;
 if(matchMedia('(min-width:1001px)').matches){const target=mobilePicker==='language'?'#language':'#currency';closeMobilePicker();$(target).focus({preventScroll:true});return}
 const panel=$('#mobile-options'),opener=$(mobilePicker==='language'?'#mlanguage':'#mcurrency'),rect=opener.getBoundingClientRect();
 const viewport=document.documentElement.clientWidth,width=Math.min(216,viewport-24),top=rect.bottom+6;
 const preferred=document.documentElement.dir==='rtl'?rect.left:rect.right-width;
 panel.style.width=width+'px';panel.style.left=Math.max(12,Math.min(preferred,viewport-width-12))+'px';panel.style.top=top+'px';panel.style.setProperty('--picker-top',top+'px');
}
function focusPickerOption(option){
 if(!option)return;
 const panel=$('#mobile-options');panel.querySelectorAll('[role="option"]').forEach(el=>el.tabIndex=el===option?0:-1);
 option.focus({preventScroll:true});
 const top=option.offsetTop,bottom=top+option.offsetHeight;
 if(top<panel.scrollTop)panel.scrollTop=top;else if(bottom>panel.scrollTop+panel.clientHeight)panel.scrollTop=bottom-panel.clientHeight;
}
function changeCurrency(code){
 if(!Object.hasOwn(rates,code))return;
 currency=code;storage.set('jfb-currency',currency);initnav();render(true);
}
function openMobilePicker(kind,last=false){
 if(mobilePicker===kind){closeMobilePicker(true);return}
 closeMenu();closeMobilePicker();mobilePicker=kind;
 const panel=$('#mobile-options'),opener=$(kind==='language'?'#mlanguage':'#mcurrency');
 const items=kind==='language'?languages.map(x=>({value:x.code,label:x.name,locale:x.code})):Object.keys(rates).map(code=>({value:code,label:code,locale:'en'}));
 const current=kind==='language'?lang:currency;
 panel.innerHTML=items.map(item=>`<button type="button" role="option" data-value="${esc(item.value)}" aria-selected="${item.value===current}" tabindex="-1"><span lang="${item.locale}" dir="auto">${esc(item.label)}</span><span class="picker-check" aria-hidden="true">${item.value===current?'✓':''}</span></button>`).join('');
 panel.setAttribute('aria-labelledby',opener.id);panel.hidden=false;opener.setAttribute('aria-expanded','true');positionMobilePicker();
 panel.querySelectorAll('[role="option"]').forEach(option=>option.onclick=()=>{const value=option.dataset.value;closeMobilePicker(true);if(kind==='language')changeLanguage(value);else changeCurrency(value)});
 focusPickerOption(last?panel.lastElementChild:panel.querySelector('[aria-selected="true"]')||panel.firstElementChild);
}
function initnav(){
 closeMobilePicker();
 $('#language').innerHTML=languages.map(x=>`<option value="${x.code}" lang="${x.code}">${esc(x.name)}</option>`).join('');
 $('#language').value=lang;$('#currency').value=currency;
 const language=languages.find(x=>x.code===lang);
 $('#mlanguage').textContent=language.short;$('#mlanguage').value=lang;$('#mcurrency').textContent=currency;$('#mcurrency').value=currency;
 $('#language').setAttribute('aria-label',tr('Language','语言'));$('#currency').setAttribute('aria-label',tr('Currency','货币'));
 $('#mlanguage').setAttribute('aria-label',tr('Language','语言')+': '+language.name);$('#mcurrency').setAttribute('aria-label',tr('Currency','货币')+': '+currency);
 $('#mobilemenu').innerHTML=`<a href="#home">${tr('Home','首页')}</a><a href="#catalog">${tr('Spreadsheet','电子表格')}</a><a href="#guide">${tr('Buying guide','购买指南')}</a><a href="#faq">${esc(tr('FAQ'))}</a><div class="navtools"><a class="join" href="https://joyagoo.com/register?ref=301109190" target="_blank" rel="sponsored noopener">Join Joyagoo</a></div>`;
 $('#mobilemenu').querySelectorAll('a').forEach(a=>a.addEventListener('click',closeMenu));$('.menu').setAttribute('aria-label',tr($('#mobilemenu').hidden?'Open menu':'Close menu',$('#mobilemenu').hidden?'打开菜单':'关闭菜单'));
 $('#language').onchange=e=>changeLanguage(e.target.value);$('#currency').onchange=e=>changeCurrency(e.target.value);
 $('#mlanguage').onclick=()=>openMobilePicker('language');$('#mcurrency').onclick=()=>openMobilePicker('currency');
}
['#mlanguage','#mcurrency'].forEach(id=>$(id).addEventListener('keydown',e=>{if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();openMobilePicker(id==='#mlanguage'?'language':'currency',e.key==='ArrowUp')}}));
$('#mobile-options').addEventListener('keydown',e=>{
 if(e.key==='Escape'){e.preventDefault();closeMobilePicker(true);return}
 const options=[...$('#mobile-options').querySelectorAll('[role="option"]')],index=options.indexOf(document.activeElement);
 let next;if(e.key==='ArrowDown')next=(index+1)%options.length;else if(e.key==='ArrowUp')next=(index-1+options.length)%options.length;else if(e.key==='Home')next=0;else if(e.key==='End')next=options.length-1;
 if(next!==undefined){e.preventDefault();focusPickerOption(options[next])}
});
document.addEventListener('pointerdown',e=>{if(mobilePicker&&!e.target.closest('.mobile-navtools'))closeMobilePicker()});
document.addEventListener('focusin',e=>{if(mobilePicker&&!e.target.closest('.mobile-navtools'))closeMobilePicker()});
window.addEventListener('resize',positionMobilePicker);window.visualViewport?.addEventListener('resize',positionMobilePicker);
$('.menu').onclick=()=>{closeMobilePicker();const m=$('#mobilemenu');m.hidden=!m.hidden;$('.menu').setAttribute('aria-expanded',String(!m.hidden));$('.menu').setAttribute('aria-label',tr(m.hidden?'Open menu':'Close menu',m.hidden?'打开菜单':'关闭菜单'))};$('#lightbox .lightclose').onclick=()=>$('#lightbox').close();$('#lightbox').onclick=e=>{if(e.target===$('#lightbox'))$('#lightbox').close()};window.onhashchange=()=>{closeMobilePicker();closeMenu();if($('#lightbox').open)$('#lightbox').close();render()};
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&mobilePicker){e.preventDefault();closeMobilePicker(true)}if(e.key==='Escape'&&!$('#mobilemenu').hidden){closeMenu();$('.menu').focus()}});
$('#lightbox').addEventListener('close',()=>{document.body.classList.remove('viewer-open');$('#lightbox img').removeAttribute('src');$('#lightbox .image-status')?.remove()});
function loadCatalog(){
 $('#app').innerHTML=`<div class="loading" role="status">${tr('Opening the book…','正在打开商品手册…')}</div>`;
 fetch('/products.json').then(r=>{if(!r.ok)throw Error();return r.json()}).then(d=>{if(!Array.isArray(d)||!d.every(p=>typeof p.id==='string'&&Array.isArray(p.images)))throw Error();products=d;saved=saved.filter(id=>products.some(p=>p.id===id));render()}).catch(()=>{
  $('#app').innerHTML=`<div class="loading" role="alert"><p>${tr('The collection could not load. Please try again.','商品目录暂时无法加载，请重试。')}</p><button class="secondary" id="retry-catalog">${tr('Try again','重新加载')}</button></div>`;$('#retry-catalog').onclick=loadCatalog;
 });
}
$('.skip-link').onclick=e=>{e.preventDefault();$('#app').focus();$('#app').scrollIntoView()};
initnav();
(async()=>{const request=languageRequest,code=lang;try{const initial=await loadLocale(code);if(request===languageRequest)locale=initial}catch{if(request===languageRequest){lang='en';locale=localeCache.get('en');showToast(tr('Language')+' — '+tr('Try again'))}}initnav();loadCatalog()})();
