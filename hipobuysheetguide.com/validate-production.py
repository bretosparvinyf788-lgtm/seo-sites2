from pathlib import Path
import json,re,xml.etree.ElementTree as ET
D=Path('dist');rows=json.loads((D/'catalog.json').read_text());ids={r['id'] for r in rows};assert len(rows)==5574 and len(ids)==5574
assert 'analyticsEnabled:true' in (D/'config.js').read_text();assert "measurementId:'G-T89PE7RQLN'" in (D/'config.js').read_text()
assert (D/'app.js').read_text().rstrip().endswith('analytics();')
assert 'noindex' not in (D/'index.html').read_text();assert 'Disallow: /' not in (D/'robots.txt').read_text()
for p in rows:
 assert (D/'product'/p['id']/'index.html').exists()
 g=json.loads((D/'data/galleries'/(p['id']+'.json')).read_text());assert g['id']==p['id'] and g['qc']==p['qc']
for f in (D/'data/names').glob('*.json'):
 names=json.loads(f.read_text());assert all(names.get(p['name']) for p in rows)
assert len(list((D/'data/names').glob('*.json')))==24
maps=list(D.glob('sitemap-*.xml'));assert len(maps)==24
for f in maps:assert len(ET.parse(f).getroot())==5589
assert len(ET.parse(D/'sitemap.xml').getroot())==24
for p in [D/'index.html',D/'app.js',D/'config.js',D/'content.js',D/'guide.js']:
 assert '7INJEO667' not in p.read_text()
files=[p for p in D.rglob('*') if p.is_file()];assert len(files)<=20000;assert max(p.stat().st_size for p in files)<25*1024*1024
print(json.dumps({'status':'passed','products':len(rows),'languages':24,'sitemap_files':25,'urls_per_language':5589,'deploy_files':len(files),'GA':'G-T89PE7RQLN','robots_indexable':True}))


assert (D/"faq/index.html").exists()
for p in (D/"data/faq").glob("*.json"):
 f=json.loads(p.read_text());assert len(f["rows"])==25 and len(f["groups"])==5
assert len(list((D/"data/faq").glob("*.json")))==24
