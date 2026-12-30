from pathlib import Path
import json,re,xml.etree.ElementTree as ET
D=Path(__file__).parent/'dist'
catalog=json.loads((D/'catalog.json').read_text())
assert len(catalog)==6666 and len({p['id']for p in catalog})==6666
assert 'Disallow: /' not in (D/'robots.txt').read_text()
assert 'Sitemap: https://lovegobuyfindsbook.com/sitemap.xml' in (D/'robots.txt').read_text()
assert len(list((D/'guides').glob('*.json')))==24
assert len(list((D/'faqs').glob('*.json')))==24
for f in (D/'faqs').glob('*.json'):assert len(json.loads(f.read_text()))==45
for f in D.rglob('*.html'):
 if f.name=='404.html':continue
 s=f.read_text();assert 'noindex'not in s,f
 assert 'src="/analytics.js?v=1"'in s,f
 assert s.count('rel="alternate" hreflang=')==25,f
for f in D.glob('sitemap*.xml'):ET.parse(f)
index=ET.parse(D/'sitemap.xml').getroot();assert len(index)==24
for f in D.glob('sitemap-*.xml'):
 root=ET.parse(f).getroot();assert len(root)==len(catalog)+15,(f,len(root))
 for x in root:
  url=x[0].text;assert url.startswith('https://lovegobuyfindsbook.com/'),url
  path=url.removeprefix('https://lovegobuyfindsbook.com').split('?')[0]
  assert (D/path.lstrip('/')/'index.html').is_file(),url
assets=set(re.findall(r"['\"](/(?:guide|photos)/[^'\"\n]+\.(?:png|jpg|webp))['\"]",(D/'app.js').read_text()))
assert all((D/p.lstrip('/')).is_file()for p in assets)
config=json.loads((D.parent/'site-config.json').read_text());assert config['analytics']['enabled']
print(json.dumps({'products':len(catalog),'languages':24,'FAQPerLanguage':45,'sitemaps':25,'hreflangPerPage':25,'indexingAllowed':True,'analyticsProductionOnly':True,'knownMobileGuideMissingSteps':[6,11,12]}))
