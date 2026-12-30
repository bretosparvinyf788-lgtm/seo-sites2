"""Prepare the complete static site for the public custom domain."""
from pathlib import Path
import json,re

ROOT=Path(__file__).parent
D=ROOT/'dist'
DOMAIN='https://lovegobuyfindsbook.com'
LANGS=['en','de','fr','es','it','pt','nl','pl','sv','da','no','fi','cs','ro','hu','el','tr','ru','uk','ar','ja','ko','zh-CN','th']
for f in D.rglob('*.html'):
    if f.name=='404.html':continue
    original=f.read_text()
    s=original
    s=s.replace('content="noindex,nofollow"','content="index,follow,max-image-preview:large"')
    s=re.sub(r'<link rel="alternate" hreflang="[^"]+" href="[^"]+">','',s)
    path='/' if f.parent==D else '/'+f.parent.relative_to(D).as_posix()+'/'
    alternates=''.join('<link rel="alternate" hreflang="'+l+'" href="'+DOMAIN+path+('' if l=='en' else '?lang='+l)+'">' for l in LANGS)
    alternates+='<link rel="alternate" hreflang="x-default" href="'+DOMAIN+path+'">'
    s=s.replace('</head>',alternates+'</head>')
    if '/analytics.js' not in s:s=s.replace('</head>','<script src="/analytics.js?v=1" defer></script></head>')
    if s!=original:f.write_text(s)
(D/'robots.txt').write_text('User-agent: *\nAllow: /\n\nSitemap: '+DOMAIN+'/sitemap.xml\n')
config=json.loads((ROOT/'site-config.json').read_text())
config['analytics']['enabled']=True
config['stage']='production'
(ROOT/'site-config.json').write_text(json.dumps(config,ensure_ascii=False,indent=2)+'\n')
print('Production HTML, hreflang, robots and analytics prepared.')
