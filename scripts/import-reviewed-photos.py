"""Reuse already published, reviewed same-item photos; never promote raw source photos."""
import argparse, collections, datetime, hashlib, json, pathlib, re
SAFE=re.compile(r'^/assets/reviewed/[a-f0-9]{64}\.jpg$')
ORIGIN='https://usfanssheetdesk.com'
def approved(value):
    return ORIGIN+value if isinstance(value,str) and SAFE.fullmatch(value) else None

def apply_record(product,source,gallery):
    wid=str(product.get('weidian') or '')
    if not wid or str(source.get('id'))!=wid or str(gallery.get('id'))!=wid:
        raise ValueError('Weidian ID mismatch')
    if str(product['id']) not in [str(v) for v in source.get('sourceAids',[])]:
        raise ValueError('Main-source product ID is not linked to this item')
    if not gallery.get('photoAuditApplied'):
        raise ValueError('Source has no applied photo policy')
    fresh_styles=[];seen=set()
    for value in gallery.get('styles',[]):
        url=approved(value.get('image'))
        if url and url not in seen:
            seen.add(url);fresh_styles.append({'image':url,'name':str(value.get('label') or ''),'id':str(value.get('attributeId') or '')})
    carousel=list(dict.fromkeys(u for value in gallery.get('carousel',[]) if (u:=approved(value))))
    qc=list(dict.fromkeys(u for value in source.get('qc',[]) if (u:=approved(value))))
    before={k:len(product.get(k,[])) for k in ['gallery','styles','qc']}
    existing=product.get('styles',[]);seen={x['image'] for x in existing}
    product['styles']=existing+[x for x in fresh_styles if x['image']not in seen]
    if not product.get('gallery') and carousel:product['gallery']=carousel
    if not product.get('qc') and qc:product['qc']=qc
    # A reviewed genuine seller photo may replace a catalogue/QC fallback cover.
    cover=approved(source.get('image'))
    if cover and cover in carousel:product['image']=cover
    return {'id':str(product['id']),'weidian':wid,'before':before,'after':{k:len(product.get(k,[]))for k in before},'reviewed_styles':len(fresh_styles),'reviewed_seller_photos':len(carousel)}

def main():
    parser=argparse.ArgumentParser();parser.add_argument('--source',type=pathlib.Path,required=True);args=parser.parse_args()
    root=pathlib.Path(__file__).resolve().parent.parent;source_dir=args.source
    source={str(p['id']):p for p in json.loads((source_dir/'usfans-catalog.json').read_text())}
    data=json.loads((root/'common/catalogue.json').read_text());rows=[];missing=[]
    for p in data['items']:
        wid=str(p.get('weidian')or'');cache=source_dir/'galleries'/(wid+'.json')
        if wid not in source or not cache.exists():missing.append({'id':p['id'],'weidian':wid});continue
        g=json.loads(cache.read_text());rows.append(apply_record(p,source[wid],g))
        if p.get('styles'):
            cached=data['seller'].setdefault(wid,{'images':[],'styles':[]});cached['styles']=p['styles']
            if not cached.get('images'):cached['images']=p.get('gallery',[])
    stamp=datetime.datetime.now(datetime.timezone.utc).isoformat()
    data['photosUpdatedAt']=stamp
    sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
    data['reviewedPhotoSource']={'origin':ORIGIN,'capturedAt':stamp,'catalogueSha256':sha(source_dir/'usfans-catalog.json'),'galleryIndexSha256':sha(source_dir/'usfans-gallery-index.json'),'policy':'Only existing /assets/reviewed/<sha256>.jpg references; exact Weidian and main-source IDs required; carousel, SKU and QC roles preserved','productMetadataChecked':len(rows)}
    (root/'common/catalogue.json').write_text(json.dumps(data,ensure_ascii=False,separators=(',',':')))
    summary={'capturedAt':stamp,'catalogue_products':len(data['items']),'metadata_checked':len(rows),'unmatched_old_records':missing,'coverage':{k:sum(bool(p.get(k))for p in data['items']) for k in ['gallery','styles','qc']},'references':{k:sum(len(p.get(k,[]))for p in data['items'])for k in ['gallery','styles','qc']},'records':rows,'source':data['reviewedPhotoSource'],'new_content_clearance_performed':False,'raw_source_photos_imported':False}
    (source_dir/'reviewed-import.json').write_text(json.dumps(summary,ensure_ascii=False,indent=2))
    print(json.dumps({k:v for k,v in summary.items()if k not in ['records','unmatched_old_records']},ensure_ascii=False))
if __name__=='__main__':main()
