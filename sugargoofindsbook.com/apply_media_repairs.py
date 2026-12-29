"""Fill only empty seller-media roles from exact-ID, existing source records."""
from pathlib import Path
from urllib.parse import urlsplit, parse_qs
import json
import re

ROOT = Path(__file__).resolve().parent


def apply():
    config = json.loads((ROOT / 'media-repairs.json').read_text())
    output = ROOT / config['output']
    catalog = {str(row['id']): row for row in json.loads((output / 'catalog.json').read_text())}
    count = 0
    for patch in config['records']:
        wid = patch['id']
        assert wid in catalog
        assert parse_qs(urlsplit(patch['sourceItemURL']).query)['itemID'] == [wid]
        assert patch['role'] in ('styles', 'carousel')
        assert patch['images'] and all(url.startswith('https://') for url in patch['images'])
        role = patch['role']
        mode = config['mode']
        if mode == 'embedded':
            target = output / 'products' / wid / 'index.html'
            markup = target.read_text()
            match = re.search(r'(<script[^>]*id="product-gallery-data"[^>]*>)(.*?)(</script>)', markup, re.S)
            assert match, wid
            data = json.loads(match[2])
            key = 'style' if role == 'styles' else role
        else:
            target = output / ('media-' + str(catalog[wid]['cat']) + '.json' if mode == 'category' else config['gallery'] + '/' + wid + '.json')
            document = json.loads(target.read_text())
            data = document[wid] if mode == 'category' else document
            key = 'style' if mode == 'category' and role == 'styles' else role
        if data.get(key):
            assert data[key] == patch['images'], (wid, role, 'refusing to replace existing media')
            continue
        qc_before = json.dumps(data.get('qc'), sort_keys=True)
        data[key] = patch['images']
        assert json.dumps(data.get('qc'), sort_keys=True) == qc_before
        encoded = lambda value: json.dumps(value, ensure_ascii=False, separators=(',', ':'))
        if mode == 'embedded':
            target.write_text(markup[:match.start(2)] + encoded(data) + markup[match.end(2):])
        else:
            target.write_text(encoded(document))
        if mode == 'buckets':
            bucket = output / ('gallery-bucket-' + wid[-2:] + '.json')
            shard = json.loads(bucket.read_text())
            assert wid in shard
            shard[wid][key] = patch['images']
            bucket.write_text(encoded(shard))
        count += 1
    print('Applied', count, 'exact-ID seller-media role repairs; QC retained')


if __name__ == '__main__':
    apply()
