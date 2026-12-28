from pathlib import Path
import io,json,tarfile,shutil
ROOT=Path(__file__).resolve().parent;OUT=ROOT/'dist';SRC=ROOT/'source';ORIGIN='https://joyagoofindsbook.com'
if OUT.exists():shutil.rmtree(OUT)
shutil.copytree(SRC,OUT)
raw=b''.join(p.read_bytes() for p in sorted((ROOT/'data').glob('catalog.part*')))
with tarfile.open(fileobj=io.BytesIO(raw),mode='r:gz') as archive:archive.extractall(OUT,filter='data')
products=json.loads((OUT/'products.json').read_text());languages=json.loads((OUT/'locales/languages.json').read_text());count=len(products)
for product in products:
 p=OUT/'galleries'/(product['id']+'.json');g=json.loads(p.read_text());g['product']=product;p.write_text(json.dumps(g,ensure_ascii=False,separators=(',',':')))
(OUT/'seo').mkdir();cats=['Shoes','T-Shirts','Clothing','Hoodies','Pants','Belts','Bags','Perfume','Electronics','Accessories'];picks=[next(p for p in products if p['category']==c) for c in cats];featured=(picks+[p for p in products if p not in picks])[:12]
(OUT/'seo/base.json').write_text(json.dumps({'count':count,'home':featured,'catalog':products[:48]},ensure_ascii=False))
app=(SRC/'app.js').read_text();prefix=app[:app.index('let mobilePicker=null;')];prefix=prefix.replace('products.length','('+str(count)+')').replace('list.length','('+str(count)+')')
renderer='function renderMain(pack,requestedRoute,items,gallery,total){const window={JFB_LANGUAGES:LANGUAGES,JFB_SEED:{en:pack,"zh-CN":pack},JFB_CATEGORY_ALIASES:{}};const localStorage={getItem(){return null},setItem(){}};\n'+prefix+'\nlocale=pack;lang=pack.code;products=items;if(gallery)galleries[gallery.id]=gallery;\nreturn requestedRoute==="home"?home():requestedRoute==="catalog"?catalog():requestedRoute.startsWith("product/")?detail(requestedRoute.split("/")[1]):requestedRoute.startsWith("guide")?guidepage():requestedRoute==="faq"?`<div class="wrap"><div class="pagehead"><div class="eyebrow">${esc(tr("HELP, ALL IN ONE CHAPTER"))}</div><h1>${esc(tr("Frequently asked questions."))}</h1><p>${esc(tr("40 useful answers about finding products, ordering through Joyagoo and using this website."))}</p></div><div class="faqfull">${faqs(faq)}</div></div>`:`<div class="wrap pagehead"><h1>${esc(tr("Page not found"))}</h1><a href="#home">${esc(tr("Return home"))}</a></div>`;\n}\n'
(OUT/'_worker.js').write_text('const LANGUAGES='+json.dumps(languages,ensure_ascii=False)+';\n'+renderer+(ROOT/'worker-template.js').read_text())
client=(ROOT/'production-client.js').read_text()+app
client=client.replace("lang=storage.get('jfb-language','en')", "lang=window.JFB_INITIAL?.lang||storage.get('jfb-language','en')")
client=client.replace("route=location.hash.slice(1)||'home'", "route=readRoute()")
client=client.replace("if(location.hash==='#product/'+id)","if(readRoute()==='product/'+id)").replace("location.hash==='#catalog'","readRoute()==='catalog'")
client=client.replace("const selected=a.hash==='#'+navRoute", "const selected=(a.dataset.route||a.hash.slice(1))===navRoute")
client=client.replace("const id=a.hash.split('/').pop();", "const stepRoute=a.dataset.route||a.hash.slice(1),id=stepRoute.split('/').pop();").replace("history.replaceState(null,'',a.hash);currentRoute=a.hash.slice(1)","history.replaceState(null,'',production?routePath(lang,stepRoute):a.hash);currentRoute=stepRoute")
needle=" const y=scrollY,route=readRoute();";client=client.replace(needle,needle+"if(production){const target=routePath(lang,route)+location.search;if(location.pathname+location.search+location.hash!==target)history.replaceState(null,'',target)}")
client=client.replace(" bind();attachImageRecovery();", " productionLinks();bind();attachImageRecovery();")
client=client.replace(" $('#app').innerHTML=`<div class=\"loading\" role=\"status\">"," if(!production||!$('#app').children.length)$('#app').innerHTML=`<div class=\"loading\" role=\"status\">")
(OUT/'app.js').write_text(client)
(OUT/'sitemaps').mkdir()
def path(code,route):return '/'+('' if code=='en' else code+'/')+('' if route=='home' else route+'/')
for item in languages:
 code=item['code'];routes=['home','catalog','faq','guide']+['product/'+p['id'] for p in products]
 xml='<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+''.join('<url><loc>'+ORIGIN+path(code,r)+'</loc></url>' for r in routes)+'</urlset>'
 (OUT/'sitemaps'/(code+'.xml')).write_text(xml)
(OUT/'sitemap.xml').write_text('<?xml version="1.0" encoding="UTF-8"?><sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+''.join('<sitemap><loc>'+ORIGIN+'/sitemaps/'+x['code']+'.xml</loc></sitemap>' for x in languages)+'</sitemapindex>')
(OUT/'robots.txt').write_text('User-agent: *\nAllow: /\nSitemap: '+ORIGIN+'/sitemap.xml\n')
(OUT/'_routes.json').write_text(json.dumps({'version':1,'include':['/*'],'exclude':['/*.js','/*.css','/galleries/*','/locales/*','/seo/*','/sitemaps/*','/sitemap.xml','/robots.txt','/favicon*','/apple-touch-icon.png']}))
(OUT/'_headers').write_text('/galleries/*\n  Cache-Control: public, max-age=3600\n/locales/*\n  Cache-Control: public, max-age=3600\n')
assert "enabled=['joyagoofindsbook.com','www.joyagoofindsbook.com']" in (OUT/'index.html').read_text()
print(json.dumps({'products':count,'language_sitemaps':len(languages),'sitemap_urls':len(languages)*(count+4),'files':len(list(OUT.rglob('*')))}))
