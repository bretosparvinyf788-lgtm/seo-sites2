from pathlib import Path
import json,html
R=Path('dist'); data=json.loads((R/'catalog.json').read_text());template=(R/'index.html').read_text(); domain='https://hipobuysheetguide.com'
routes={'/':'HipoBuy Spreadsheet | Sheet Guide','/spreadsheet/':'HipoBuy Spreadsheet','/categories/':'Browse categories','/guide/':'HipoBuy Buying Guide'}
cats=['Shoes / Slippers','T-shirts','Fashion Clothing','Hoodies','Pants / Trousers','Leather Belts','Fashion Bags','Perfume','Electronics','Other Stuff']
routes.update({f'/category/{i}/':x for i,x in enumerate(cats)})
routes.update({f'/product/{p["id"]}/':p['name'] for p in data})
for route,title in routes.items():
 if route=='/':continue
 file=R/route.strip('/')/'index.html';file.parent.mkdir(parents=True,exist_ok=True)
 text=template.replace('<title>HipoBuy Spreadsheet | Sheet Guide</title>',f'<title>{html.escape(title)} | HipoBuy Sheet Guide</title>').replace('href="https://hipobuysheetguide.com/"','href="'+domain+route+'"').replace('<h1>HipoBuy Spreadsheet</h1>',f'<h1>{html.escape(title)}</h1>')
 file.write_text(text)
# Provide a real error shell for malformed root routes and static hosting 404s.
# These pages are deliberately excluded from the language sitemaps.
error=template.replace('<title>HipoBuy Spreadsheet | Sheet Guide</title>','<title>Page not found | HipoBuy Sheet Guide</title>').replace('<link rel="canonical" href="https://hipobuysheetguide.com/">','')
for target in ['category/index.html','product/index.html','404.html']:
 file=R/target;file.parent.mkdir(parents=True,exist_ok=True);file.write_text(error)
languages=['en','de','fr','es','it','pt','nl','pl','sv','da','no','fi','cs','ro','hu','el','tr','ru','uk','ar','ja','ko','zh-CN','th']
for l in languages:
 (R/f'sitemap-{l}.xml').write_text('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' + ''.join(f'<url><loc>{domain}{r}'+('' if l=='en' else f'?lang={l}')+'</loc></url>' for r in routes)+'</urlset>')
(R/'sitemap.xml').write_text('<?xml version="1.0" encoding="UTF-8"?><sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+''.join(f'<sitemap><loc>{domain}/sitemap-{l}.xml</loc></sitemap>' for l in languages)+'</sitemapindex>')
(R/'robots.txt').write_text(f'User-agent: *\nAllow: /\nSitemap: {domain}/sitemap.xml\n')
print(len(routes),'routes',len(languages),'language maps')
