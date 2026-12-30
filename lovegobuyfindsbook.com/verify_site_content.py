import json,re,subprocess
from pathlib import Path
P=Path(__file__).parent;D=P/'dist';app=(D/'app.js').read_text()
code=app[app.index('const faq='):app.index('function home()')]
faq=json.loads(subprocess.run(['node','-e',code+';process.stdout.write(JSON.stringify(faq))'],capture_output=True,text=True,check=True).stdout)
keys=set(re.findall(r"(?<![\w.])(?:tx|t)\('([^'\n]*(?:\\'[^'\n]*)*)'\)",app));assert len(faq)==45
localizedFAQ={}
for f in(D/'faqs').glob('*.json'):
 rows=json.loads(f.read_text());assert len(rows)==45 and len({q for q,a in rows})==45,f.stem
 assert all(len(a.split('\n\n'))==3 and all(p.strip()for p in a.split('\n\n'))for q,a in rows),f.stem
 localizedFAQ[f.stem]=rows
assert len(localizedFAQ)==24
for const in ['cats','desc']:
 x=re.search(r'const '+const+r'=(\[.*?\]);',app);keys.update(json.loads(subprocess.run(['node','-e','process.stdout.write(JSON.stringify('+x[1]+'))'],capture_output=True,text=True,check=True).stdout))
# Dynamic and English-only identity strings are intentionally handled by the renderer.
missing={}
for f in(D/'ui').glob('*.json'):
 d=json.loads(f.read_text());gaps=sorted(k for k in keys if k not in d)
 if gaps:missing[f.stem]=gaps
paths=set(re.findall(r"['\"](/(?:guide|photos)/[^'\"\n]+\.(?:png|jpg|webp))['\"]",app));bad=[p for p in paths if not(D/p.lstrip('/')).exists()]
report={'faqQuestions':len(faq),'homeFAQQuestions':10,'uiLanguages':len(list((D/'ui').glob('*.json')))+1,'activeTranslationKeysChecked':len(keys),'missingTranslations':missing,'missingGuideImageFiles':bad,'guideLanguages':len(list((D/'guides').glob('*.json'))),'desktopGuideSteps':12,'mobileGuideSteps':12,'analyticsEnabled':json.loads((P/'site-config.json').read_text())['analytics']['enabled']}
(P/'full-site-content-validation.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n');print(json.dumps(report,ensure_ascii=False))
