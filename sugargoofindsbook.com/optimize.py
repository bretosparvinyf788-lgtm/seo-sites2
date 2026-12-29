"""Apply locale routing and complete interface translations to the release build."""
from pathlib import Path
from html import escape, unescape
import json
import re
import xml.etree.ElementTree as ET
from urllib.parse import urlsplit, urlunsplit, parse_qsl, urlencode

ROOT = Path(__file__).resolve().parent
DIST = ROOT / 'dist'
LANGS = ['en','de','fr','es','it','pt','nl','pl','sv','da','no','fi','cs','ro','hu','el','tr','ru','uk','ar','ja','ko','zh-CN','th']

def apply():
    app = (DIST / 'app.js').read_text()
    old = "let lang = saved('sfb-language', 'en', languages);"
    new = """const requestedLocale = new URLSearchParams(location.search).get('lang');
let lang = Object.hasOwn(languages, requestedLocale) ? requestedLocale : saved('sfb-language', 'en', languages);"""
    if old not in app and new not in app:
        raise ValueError('Unexpected locale initialization')
    app = app.replace(old, new)
    if "url.searchParams.set('lang', value)" not in app:
        app = app.replace("      lang = value;", """      lang = value;
      const url = new URL(location.href);
      url.searchParams.set('lang', value);
      history.replaceState(null, '', url);""")
    start = "  const [symbol, rate] = currencies[currency];"
    routing = """  for (const link of $$('a[href]')) {
    const raw = link.getAttribute('href');
    if (!raw || raw.startsWith('#')) continue;
    const url = new URL(raw, location.href);
    if (url.origin !== location.origin) continue;
    url.searchParams.set('lang', lang);
    link.setAttribute('href', url.pathname + url.search + url.hash);
  }
  const canonical = document.querySelector('link[rel="canonical"]');
  if (canonical) {
    const url = new URL(location.pathname, 'https://sugargoofindsbook.com');
    if (lang !== 'en') url.searchParams.set('lang', lang);
    canonical.href = url.href;
  }
  for (const form of $$('form[role="search"]')) {
    let field = form.querySelector('input[name="lang"]');
    if (!field) { field = document.createElement('input'); field.type = 'hidden'; field.name = 'lang'; form.append(field); }
    field.value = lang;
  }
  for (const element of $$('[data-placeholder]')) element.placeholder = translate(element.dataset.placeholder);
"""
    if routing not in app:
        app = app.replace(start, routing + start, 1)
    app = app.replace("try { Object.assign(translations, await json('/translations.json')); } catch {}", "try { translations[value] = await json('/locales/' + value + '.json'); } catch {}")
    initial_load = "const initialLocale = lang;\nif (initialLocale !== 'en') json('/locales/' + initialLocale + '.json').then(dict => { translations[initialLocale] = dict; translatePage(); }).catch(translatePage);"
    app = app.replace("if (lang !== 'en') json('/translations.json').then(dict => { Object.assign(translations, dict); translatePage(); }).catch(translatePage);", initial_load)
    app = app.replace("if (lang !== 'en') json('/locales/' + lang + '.json').then(dict => { translations[lang] = dict; translatePage(); }).catch(translatePage);", initial_load)
    app = app.replace("element('h3', '', product.name)", "localized('h3', product.name)")
    (DIST / 'app.js').write_text(app)
    style = DIST / 'style.css'
    style.write_text(style.read_text() + '''
/* Keep the site suffix inside its flex item beside the phone menu. */
@media(max-width:360px){
 .header-row>.brand{min-width:0}
 .header-row>.brand span{min-width:0;white-space:normal;overflow-wrap:anywhere;line-height:1.15;font-size:12px}
}
''')
    for page in DIST.rglob('*.html'):
        markup = page.read_text()
        markup = re.sub(r'href="/style\.css(?:\?[^"<>]*)?"', 'href="/style.css?v=20261229-header"', markup)
        page.write_text(markup)
    (DIST / 'locales').mkdir(exist_ok=True)
    for code in LANGS[1:]:
        dictionary = json.loads((ROOT / 'locales' / (code + '.json')).read_text())
        (DIST / 'locales' / (code + '.json')).write_text(json.dumps(dictionary, ensure_ascii=False, separators=(',', ':')))

    # Translate exact text keys without changing product IDs, prices or purchase targets.
    keys = set(json.loads((ROOT / 'locale-keys.json').read_text()))
    keys.update(p['name'] for p in json.loads((DIST / 'catalog.json').read_text()))
    for page in DIST.rglob('*.html'):
        html = page.read_text()
        def mark(m):
            tag, attrs, value = m.groups()
            if 'data-t' in attrs or unescape(value.strip()) not in keys:
                return m.group(0)
            return '<' + tag + attrs + ' data-t>' + value + '</' + tag + '>'
        html = re.sub(r'<(h[1-6]|p|summary|small|a|span|button|option)(\s[^<>]*|)>([^<>]+)</\1>', mark, html)
        html = re.sub(r'(<input\b[^>]*\bplaceholder=")([^"]+)("[^>]*>)', lambda m: m[1] + m[2] + '" data-placeholder="' + m[2] + m[3] if 'data-placeholder=' not in m[0] else m[0], html)
        html = html.replace('src="/app.js"', 'src="/app.js?v=locale-20261228"')
        page.write_text(html)

    # Keep every original route and publish one URL set per supported language.
    ns = {'s': 'http://www.sitemaps.org/schemas/sitemap/0.9'}
    sitemap = ET.parse(DIST / 'sitemap.xml').getroot()
    if sitemap.tag.endswith('sitemapindex'):
        sitemap = ET.parse(DIST / 'sitemap-en.xml').getroot()
    urls = [node.text for node in sitemap.findall('s:url/s:loc', ns)]
    if not urls:
        raise ValueError('Empty source sitemap')
    for code in LANGS:
        translated = []
        for url in urls:
            u = urlsplit(url)
            query = dict(parse_qsl(u.query)); query['lang'] = code
            translated.append(urlunsplit((u.scheme,u.netloc,u.path,urlencode(query),u.fragment)))
        (DIST / ('sitemap-' + code + '.xml')).write_text('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' + ''.join('<url><loc>' + escape(u) + '</loc></url>' for u in translated) + '</urlset>')
    (DIST / 'sitemap.xml').write_text('<?xml version="1.0" encoding="UTF-8"?><sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' + ''.join('<sitemap><loc>https://sugargoofindsbook.com/sitemap-' + c + '.xml</loc></sitemap>' for c in LANGS) + '</sitemapindex>')
    print('Locale routing, interface translations and 24 language sitemaps applied')

if __name__ == '__main__':
    apply()
