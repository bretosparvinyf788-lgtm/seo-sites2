"""Apply validated exact-ID catalogue patch after unarchiving the current release."""
import json,pathlib,gzip,html,re
root=pathlib.Path(__file__).resolve().parent
public=root/'public'
delta=json.loads(gzip.decompress((root/'catalog-sync-20261219.json.gz').read_bytes()))
rows=json.loads((public/'catalog.json').read_text())
bywid={str(x['id']):x for x in rows}
byaid={str(x['aid']):x for x in rows}
media={i:json.loads((public/f'media-{i}.json').read_text()) for i in range(10)}
template=(public/'products/7935284678/index.html').read_text()
add=[]
for patch in delta['new']:
 aid,wid=str(patch['aid']),str(patch['id'])
 if aid in byaid:
  if str(byaid[aid]['id'])!=wid:raise ValueError(f'AID collision {aid}')
  continue
 if wid in bywid:
  same=bywid[wid];same['sourceAids']=sorted(set(map(str,same.get('sourceAids',[])))|{aid,str(same['aid'])},key=int);byaid[aid]=same;continue
 assert re.fullmatch(r'\d{8,15}',wid)
 row={k:patch[k] for k in ('id','aid','name','price','cat','image','qc')}
 assert 0<=row['cat']<10 and isinstance(row['price'],(int,float))
 for k in ('carousel','style','qc'):assert isinstance(patch['media'][k],list)
 rows.append(row);bywid[wid]=row;byaid[aid]=row
 media[row['cat']][wid]=patch['media']
 target=public/'products'/wid/'index.html'
 target.parent.mkdir(parents=True,exist_ok=True)
 page=template.replace('7935284678',wid)
 page=re.sub(r'<title>[^<]*</title>',lambda _:f'<title>{html.escape(row["name"])} | OrientDig SheetGuide</title>',page,count=1)
 page=re.sub(r'<h1>[^<]*</h1>',lambda _:f'<h1>{html.escape(row["name"])}</h1>',page,count=1)
 target.write_text(page)
 add.append(wid)
for patch in delta['roles']:
 wid=str(patch['id'])
 if wid not in bywid or str(bywid[wid]['aid'])!=str(patch['aid']):raise ValueError('Role ID mismatch '+wid)
 row=bywid[wid];m=media[row['cat']][wid]
 for k in ('carousel','style','qc'):
  if not m.get(k) and patch['media'].get(k):m[k]=patch['media'][k]
 row['qc']=len(m.get('qc',[]))
rows.sort(key=lambda x:int(x['aid']),reverse=True)
assert len({str(x['id']) for x in rows})==len(rows)
def write(path,value):path.write_text(json.dumps(value,ensure_ascii=False,separators=(',',':')))
write(public/'catalog.json',rows)
for i,m in media.items():write(public/f'media-{i}.json',m)
for p in (public/'sitemaps').glob('*.xml'):
 s=p.read_text()
 # Match the existing per-language URL format, including query strings.
 m=re.search(r'<loc>https://orientdigsheetguide.com/products/\d+/([^<]*)</loc>',s)
 if not m:raise ValueError('No product URL in sitemap '+str(p))
 suffix=m[1]
 x=''.join(f'<url><loc>https://orientdigsheetguide.com/products/{w}/{suffix}</loc></url>' for w in add)
 p.write_text(s.replace('</urlset>',x+'</urlset>'))
print('OrientDig source sync:',len(rows),'records;',len(add),'added;',sum(all(media[p['cat']][p['id']].get(k) for k in ('carousel','style','qc')) for p in rows),'complete photo arrays')
