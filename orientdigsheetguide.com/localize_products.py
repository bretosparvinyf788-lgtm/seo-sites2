"""Connect existing exact-name translations to product rendering and search."""
from pathlib import Path
import gzip
import json

ROOT = Path(__file__).resolve().parent
PUBLIC = ROOT / 'public'


def apply():
    archive = b''.join(part.read_bytes() for part in sorted((ROOT / 'names-source').glob('part-*')))
    names = json.loads(gzip.decompress(archive))
    catalog = json.loads((PUBLIC / 'catalog.json').read_text())
    required = {p['name'] for p in catalog}
    for code, dictionary in names.items():
        assert required <= dictionary.keys(), code
        target = PUBLIC / 'names' / (code + '.json')
        target.parent.mkdir(exist_ok=True)
        target.write_text(json.dumps(dictionary, ensure_ascii=False, separators=(',', ':')))

    app = PUBLIC / 'app-v11.js'
    code = app.read_text()
    def replace(old, new):
        nonlocal code
        assert old in code, old[:100]
        code = code.replace(old, new)

    replace("function t(s){", """const productNames={}, nameRequests={};
async function loadProductNames(code){
  if(code==='en'||productNames[code])return;
  nameRequests[code] ||= get('/names/'+code+'.json?v=20261229').then(data=>{productNames[code]=data}).catch(error=>{delete nameRequests[code];console.warn('Product names unavailable',code)});
  await nameRequests[code];
}
function matchesProduct(p,term){return /^[0-9]{9,12}$/.test(term)?p.id===term:p.name.toLocaleLowerCase().includes(term)||t(p.name).toLocaleLowerCase().includes(term)||p.id.includes(term)}
function t(s){""")
    replace("return locales[lang]?.strings?.[s]||", "return productNames[lang]?.[s]||locales[lang]?.strings?.[s]||")
    replace("<div class=\"cardbody\"><p>'+esc(p.name)", "<div class=\"cardbody\"><p data-t=\"'+esc(p.name)+'\">'+esc(t(p.name))")
    replace("alt=\"'+esc(p.name)+'\"", "data-alt=\"'+esc(p.name)+'\" alt=\"'+esc(t(p.name))+'\"")
    replace("<h1>'+esc(p.name)+'</h1>", "<h1 data-t=\"'+esc(p.name)+'\">'+esc(t(p.name))+'</h1>")
    replace("(/^[0-9]{9,12}$/.test(term)?p.id===term:p.name.toLowerCase().includes(term)||p.id.includes(term))", "matchesProduct(p,term)")
    replace("lang=k;save('od-lang',k);", """lang=k;save('od-lang',k);loadProductNames(k).then(()=>{
      if(lang!==k)return;
      if(path==='/spreadsheet/')listing(-1);
      else if(path.startsWith('/categories/')&&path!=='/categories/')listing(slugs.indexOf(path.split('/')[2]));
      localize();
    });""")
    replace("setup();initialized=true;", "await loadProductNames(lang);setup();initialized=true;")
    replace("function localize(){", """function localize(){
      const canonical=document.querySelector('link[rel="canonical"]');
      if(canonical){const url=new URL(path,'https://orientdigsheetguide.com');if(lang!=='en')url.searchParams.set('lang',lang);canonical.href=url.href}
""")
    app.write_text(code)
    css = PUBLIC / 'style-v7.css'
    css.write_text(css.read_text() + '''
/* Allow the search grid item to shrink on narrow translated layouts. */
.market-search{min-width:0;max-width:100%}
@media(max-width:720px){.market-home .market-masthead{grid-template-columns:minmax(0,1fr)}}
''')
    for page in PUBLIC.rglob('*.html'):
        html = page.read_text()
        html = html.replace('/app-v11.js?rev=25', '/app-v11.js?rev=20261229-names')
        html = html.replace('/style-v7.css?rev=23', '/style-v7.css?rev=20261229-narrow')
        page.write_text(html)
    print('Localized', len(catalog), 'products in', len(names) + 1, 'languages')


if __name__ == '__main__':
    apply()
