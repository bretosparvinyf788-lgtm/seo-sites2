from pathlib import Path
import json,re,xml.etree.ElementTree as ET
P=Path(__file__).parent;D=P/'dist';c=json.loads((D/'catalog.json').read_text());ids=[p['id']for p in c];assert len(ids)==len(set(ids));assert len(c)==6666
assert any(p['id']=='7939431903'for p in c)
counts={'carousel':0,'styles':0,'qc':0,'withAnySellerPhotos':0};gaps=[]
shards={f.stem[-2:]:json.loads(f.read_text())for f in D.glob('gallery-bucket-*.json')}
for p in c:
 assert (D/'product'/p['id']/'index.html').is_file()
 local=D/'galleries'/(p['id']+'.json');g=json.loads(local.read_text())if local.exists()else shards.get(p['id'][-2:],{}).get(p['id'],{});assert not g or g['id']==p['id'];g['qc']=p.get('qc',g.get('qc',[]))
 for k in ['carousel','styles','qc']:counts[k]+=bool(g.get(k))
 counts['withAnySellerPhotos']+=bool(g.get('carousel')or g.get('styles'))
 if not all(g.get(k)for k in ['carousel','styles','qc']):gaps.append({'id':p['id'],'missing':[k for k in ['carousel','styles','qc']if not g.get(k)]})
for f in D.glob('sitemap*.xml'):ET.parse(f)
assert len(list(D.glob('sitemap-*.xml')))==24
assert len(list((D/'guides').glob('*.json')))==24
missing={}
for l in ['de','fr','es','it','pt','nl','pl','sv','da','no','fi','cs','ro','hu','el','tr','ru','uk','ar','ja','ko','zh-CN','th']:
 d=json.loads((D/'names'/f'{l}.json').read_text());missing[l]=sum(p['id']not in d and p['name']not in d and p.get('sourceName')not in d for p in c)
assert not any(missing.values()),missing
assert 'googletagmanager'not in (D/'app.js').read_text()
audit=dict(products=len(c),photos=counts,incompleteGalleryProducts=len(gaps),localizedProductNameGaps=missing,guideLanguages=24,analyticsEnabled=json.loads((P/'site-config.json').read_text())['analytics']['enabled'],browserQA={'desktopHome':'verified','productAndMobile':'local preview service stopped before verification'},date='2026-12-29')
(P/'validation.json').write_text(json.dumps(audit,ensure_ascii=False,indent=2));(P/'gallery-gaps.json').write_text(json.dumps(gaps,ensure_ascii=False,indent=2));print(json.dumps(audit,ensure_ascii=False))
