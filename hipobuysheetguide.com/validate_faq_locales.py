"""Reviewed locale files are canonical; legacy generators must not overwrite them."""
from pathlib import Path
import json,hashlib
R=Path('dist/data/faq');manifest=json.loads(Path('faq-locale-review-lock.json').read_text());codes=manifest['reviewed_locales'];assert len(codes)==24
english=json.loads((R/'en.json').read_text());ids={r['id'] for r in english['rows']};assert len(ids)==25
for code in codes:
 p=R/(code+'.json');data=json.loads(p.read_text());assert hashlib.sha256(p.read_bytes()).hexdigest()==manifest['locale_sha256'][code],('Unreviewed FAQ edits',code)
 assert len(data['groups'])==5 and all(isinstance(x,str) and x.strip() for x in data['groups'])
 assert len(data['rows'])==25 and {r['id'] for r in data['rows']}==ids
 assert len({r['q'] for r in data['rows']})==25
 for row in data['rows']:
  assert row['q'].strip() and row['a'] and all(isinstance(x,str) and x.strip() for x in row['a'])
  if code!='en':
   source=next(r for r in english['rows'] if r['id']==row['id']);assert row['q']!=source['q'] and row['a']!=source['a'],('Untranslated fallback',code,row['id'])
assert len(list(R.glob('*.json')))==24
print('PASS: all600 reviewed FAQ translations,24 locales,120 group labels; no whole-entry English fallback')
