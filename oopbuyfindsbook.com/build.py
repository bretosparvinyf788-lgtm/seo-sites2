"""Generate crawlable static pages for the bundled product catalog."""
from html import escape
from hashlib import sha256
import gzip
import json
from pathlib import Path
import re
from xml.sax.saxutils import escape as xml_escape

import subprocess
subprocess.run(['node','../repair-standalone.mjs','dist','oop'],check=True)
DIST = Path('dist')
style_version = sha256((DIST / 'style.css').read_bytes()).hexdigest()[:12]
script_version = sha256((DIST / 'app.js').read_bytes()).hexdigest()[:12]
data_version = sha256(b''.join(
    (DIST / filename).read_bytes() for filename in ('catalog.json', 'featured.json', 'translations.json')
)).hexdigest()[:12]
ORIGIN = 'https://oopbuyfindsbook.com'
BRAND = 'Oopbuy Finds Book'
JOIN = 'https://oopbuy.com/register?inviteCode=VH4XVEESR'
OFFICIAL_WORDMARK = 'https://oopbuy.com/static/png/qZLRHVBH.logo.1796896391344.png'
PURCHASE = 'https://oopbuy.com/product/weidian/{id}?inviteCode=M8WW8HUO2'
DESCRIPTION = 'Browse the Oopbuy Spreadsheet by category, compare Weidian product photos and open products directly on Oopbuy.'
catalog = json.loads((DIST / 'catalog.json').read_text())
featured = json.loads((DIST / 'featured.json').read_text())
dictionaries = json.loads((DIST / 'translations.json').read_text())
languages = ['en', *dictionaries]
GUIDE_SCREENSHOTS = (
    ('01-register',), ('02-coupons',), ('03-search',), ('04-options',),
    ('05-product-payment',), ('06-order',), ('07-warehouse',),
    ('08-parcel-address', '08-parcel-route'), ('08-parcel-packing',),
    ('10-shipment',), ('11-tracking',),
)


def read_help_copy(lang):
    copy = json.loads((Path('help-locales') / f'{lang}.json').read_text())
    groups = copy['faq']
    guide = copy['guide']
    if [len(items) for _, items in groups] != [4, 4, 4]:
        raise ValueError(f'{lang}: expected three FAQ groups with four questions each')
    if [len(captions) for _, _, captions in guide['steps']] != [len(step) for step in GUIDE_SCREENSHOTS]:
        raise ValueError(f'{lang}: guide steps or screenshot captions are incomplete')
    if guide['enlarge'].count('{label}') != 1:
        raise ValueError(f'{lang}: screenshot label template needs one {{label}} placeholder')
    texts = [copy['faqTitle'], *(guide[key] for key in (
        'title', 'intro', 'source', 'photo', 'enlargedPhoto', 'fullImage', 'close', 'enlarge'
    ))]
    for heading, items in groups:
        texts.append(heading)
        for question, answer in items:
            texts.extend((question, answer))
    for title, body, captions in guide['steps']:
        texts.extend((title, body, *captions))
    if any(not isinstance(text, str) or not text.strip() for text in texts):
        raise ValueError(f'{lang}: empty FAQ or guide translation')
    return copy


help_copy = {lang: read_help_copy(lang) for lang in languages}
products = {p['id']: p for p in catalog}
recent_products = sorted(catalog, key=lambda p: int(p.get('aid') or 0), reverse=True)
media_path = Path('product-media.json.gz')
with gzip.open(media_path, 'rt', encoding='utf-8') as media_file:
    product_media = json.load(media_file)
categories = re.findall(r"^  \['([a-z-]+)','([^']+)','([^']+)','([Mm][^']+)'\]", (DIST / 'app.js').read_text(), re.M)[:10]
nav_items = [('Home', '/'), ('Spreadsheet', '/spreadsheet/'), ('Categories', '/categories/'), ('How to order', '/guide/')]
search_icon = '<svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="10" cy="10" r="6"/><path d="m14 14 7 7"/></svg>'

def tr(lang, key):
    return dictionaries.get(lang, {}).get(key, key)

def lang_home(lang):
    return '/' if lang == 'en' else f'/lang/{lang}/'


def lang_guide(lang):
    return lang_home(lang) + 'guide/'


def localized_link(path, lang):
    return path if lang == 'en' else f'{path}?lang={lang}'


def image(src, alt, attrs=''):
    return f'<img src="{escape(src)}" alt="{escape(alt)}" referrerpolicy="no-referrer" {attrs}>'

def card(p, lang='en'):
    item_id = p['id']
    path_id = p.get('weidianId', item_id)
    thumb = f'/assets/{item_id}.webp' if item_id in featured else p['image']
    cost = p['price'] if 'price' in p else p['cny'] / 7.25
    category = escape(tr(lang, categories[p['cat']][1]))
    name = escape(p['name'])
    attrs = 'loading="lazy"'
    picture = image(thumb, '', attrs) if thumb and not thumb.endswith('/not_adv.jpg') else '<span class="media-empty">No images available</span>'
    href = localized_link(f'/product/{path_id}/', lang)
    return f'<a class="card" href="{href}"><div class="card-photo">{picture}</div><div class="card-copy"><small>{category}</small><h3>{name}</h3><strong data-price-usd="{cost}">${cost:.2f}</strong></div></a>'

def listing(items, lang='en'):
    content = ''.join(card(p, lang) for p in items)
    return f'<div class="grid results-grid">{content}</div>'

def category_tiles(lang, expanded=False):
    tiles = []
    for slug, name, description, shape in categories:
        icon = f'<i><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="{shape}"/></svg></i>'
        details = f'<small>{escape(description)}</small>' if expanded else ''
        href = localized_link(f'/category/{slug}/', lang)
        tiles.append(f'<a class="category" href="{href}" title="{escape(description)}">{icon}<span>{escape(tr(lang, name))}</span>{details}</a>')
    return f'<div class="{"category-list" if expanded else "categories"}">' + ''.join(tiles) + '</div>'

def faq_section(lang):
    groups = []
    for heading, items in help_copy[lang]['faq']:
        questions = ''.join(
            f'<details><summary>{escape(question)}</summary><p>{escape(answer)}</p></details>'
            for question, answer in items
        )
        groups.append(f'<section class="shop-faq-group"><h3>{escape(heading)}</h3>{questions}</section>')
    title = escape(help_copy[lang]['faqTitle'])
    return (f'<section class="shop-faq" aria-labelledby="shop-faq-title"><h2 id="shop-faq-title">{title}</h2>'
            f'<div class="shop-faq-grid">{"".join(groups)}</div></section>')


def home(lang):
    selected = [products[key] for key in featured]
    description = '浏览微店精选，比较款式和价格，再通过 Oopbuy 下单。' if lang == 'zh-CN' else 'Browse Weidian finds, compare styles and prices, and shop through Oopbuy.'
    locale = f'<input type="hidden" name="lang" value="{lang}">' if lang != 'en' else ''
    search = f'<form class="search" action="/spreadsheet/" role="search">{search_icon}<input aria-label="{escape(tr(lang, "Search"))}" name="q" type="search" enterkeyhint="search" placeholder="{escape(tr(lang, "Search sneakers, hoodies, bags…"))}">{locale}<button class="btn" type="submit">{escape(tr(lang, "Search"))}</button></form>'
    title = 'Featured finds' if lang == 'en' else tr(lang, 'On the desk today')
    href = localized_link('/spreadsheet/', lang)
    return f'<section class="shop-masthead"><div class="shop-heading"><h1>Oopbuy <span>{escape(tr(lang, "Spreadsheet"))}</span></h1><p>{description}</p></div>{search}</section><div class="shop-aisles">{category_tiles(lang)}</div><section class="shop-section featured-section"><div class="section-head"><h2>{escape(title)}</h2><a class="text-link" href="{href}">{escape(tr(lang, "View spreadsheet"))}</a></div>{listing(selected, lang)}</section>{faq_section(lang)}'


def render(path, title, description, body, lang='en', social_image=None, canonical=None):
    is_home = path == lang_home(lang)
    is_guide = path == lang_guide(lang)
    current = '/' if is_home else '/guide/' if is_guide else '/categories/' if path.startswith('/category/') else path
    static_nav = {'/': lang_home(lang), '/guide/': lang_guide(lang)}
    nav = ''.join(f'<a href="{static_nav.get(href, localized_link(href, lang))}" data-link="{href}" data-t="{label}" {"aria-current=page" if href == current else ""}>{escape(tr(lang, label))}</a>' for label, href in nav_items)
    alternatives = ''
    if is_home or is_guide:
        locale_path = lang_home if is_home else lang_guide
        alternatives = ''.join(f'<link rel="alternate" hreflang="{locale}" href="{ORIGIN+locale_path(locale)}">' for locale in languages)
        alternatives += f'<link rel="alternate" hreflang="x-default" href="{ORIGIN+locale_path("en")}">'
    title, description = escape(title), escape(description)
    social_image = social_image or f'{ORIGIN}/assets/{featured[0]}.webp'
    if (DIST / 'assets/logo.webp').exists():
        mark = image(OFFICIAL_WORDMARK, 'Oopbuy', 'class="seasonal-wordmark" width="260" height="96" data-fallback-src="/assets/oopbuy-wordmark.webp"')
    else:
        mark = '<span aria-hidden="true" class="brand-mark">O</span>'
    favicon_tag = '<link rel="icon" href="/assets/oopbuy-favicon-1797323974733.png" type="image/png">'
    full_image_link = ''
    dialog_title, image_alt, close_label = 'Product photo', 'Enlarged product photo', 'Close'
    if is_guide:
        guide = help_copy[lang]['guide']
        full_image_link = f'<a class="text-link" data-full-image target="_blank" rel="noopener">{escape(guide["fullImage"])}</a>'
        dialog_title, image_alt, close_label = (guide[key] for key in ('photo', 'enlargedPhoto', 'close'))
        footer_navigation = f'<span class="brand">{mark}</span>'
    else:
        footer_navigation = f'''<div class="row"><a class="brand" href="{lang_home(lang)}" data-link="/">{mark}</a><div class="row"><a href="/spreadsheet/" data-link="/spreadsheet/" data-t="Spreadsheet">Spreadsheet</a><a href="/categories/" data-link="/categories/" data-t="Categories">Categories</a><a href="{lang_guide(lang)}" data-link="/guide/" data-t="How to order">{escape(tr(lang, 'How to order'))}</a></div></div>'''
    document = f'''<!doctype html>
<html lang="{lang}" dir="{'rtl' if lang == 'ar' else 'ltr'}">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{title}</title><meta name="description" content="{description}"><link rel="canonical" href="{ORIGIN+(canonical or path)}">
{alternatives}{favicon_tag}<link rel="stylesheet" href="/style.css?v={style_version}">
<meta property="og:type" content="website"><meta property="og:title" content="{title}"><meta property="og:description" content="{description}"><meta property="og:image" content="{escape(social_image)}">
<script defer src="/app.js?v={script_version}" data-site-data-version="{data_version}"></script>
</head>
<body>
<header><div class="wrap bar">
<a class="brand" data-link="/" href="{lang_home(lang)}">{mark}</a>
<button class="menu icon" aria-label="Open menu" aria-controls="navigation" aria-expanded="false" type="button">☰</button>
<nav id="navigation" class="nav" aria-label="Main">{nav}</nav>
<div class="actions">
<div class="picker"><button class="toggle" id="language-label" aria-label="Language" aria-controls="languages" aria-expanded="false" type="button">English</button><div class="options" id="languages" hidden></div></div>
<div class="picker"><button class="toggle" id="currency-label" aria-label="Currency" aria-controls="currencies" aria-expanded="false" type="button">USD</button><div class="options" id="currencies" hidden></div></div>
<a class="btn join" href="{JOIN}" target="_blank" rel="sponsored noopener">Join Oopbuy</a></div>
</div></header>
<main class="wrap" id="main">{body}</main>
<footer class="foot"><div class="wrap">{footer_navigation}<p>Independent product directory. Some links are referral links. Currency conversions are estimates.</p></div></footer>
<dialog id="image-dialog" aria-labelledby="image-dialog-title"><div class="dialog-top"><span id="image-dialog-title">{escape(dialog_title)}</span><button class="icon" type="button" data-close aria-label="{escape(close_label)}">×</button></div><img alt="{escape(image_alt)}">{full_image_link}</dialog>
</body></html>'''
    file = DIST / path.strip('/') / 'index.html'
    file.parent.mkdir(parents=True, exist_ok=True)
    file.write_text(document)

def page_head(title, about=''):
    return f'<section class="page-head"><h1>{escape(title)}</h1><p>{escape(about)}</p></section>'

def guide_page(lang):
    copy = help_copy[lang]['guide']
    steps = []
    for (title, body, captions), filenames in zip(copy['steps'], GUIDE_SCREENSHOTS, strict=True):
        figures = []
        for filename, label in zip(filenames, captions, strict=True):
            original = f'/assets/guide/{filename}.webp'
            focus = f'/assets/guide/{filename}-focus.webp'
            picture = (f'<picture><source media="(max-width: 640px)" srcset="{focus}">'
                       f'{image(original, label, "loading=lazy")}</picture>')
            enlarge = escape(copy['enlarge'].format(label=label))
            figures.append(f'<figure><button type="button" data-view="{original}" aria-label="{enlarge}">'
                           f'{picture}</button><figcaption>{escape(label)}</figcaption></figure>')
        steps.append(f'<li class="guide-step"><h2>{escape(title)}</h2>'
                     f'<p>{escape(body)}</p><div class="guide-images">{"".join(figures)}</div></li>')
    return (page_head(copy['title'], copy['intro']) +
            f'<ol class="guide-steps">{"".join(steps)}</ol>'
            f'<p class="guide-source">{escape(copy["source"])}</p>')

def sitemap(filename, paths, index=False):
    outer, inner = ('sitemapindex', 'sitemap') if index else ('urlset', 'url')
    content = ''.join(f'<{inner}><loc>{xml_escape(ORIGIN+path)}</loc></{inner}>' for path in paths)
    (DIST / filename).write_text(f'<?xml version="1.0" encoding="UTF-8"?>\n<{outer} xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">{content}</{outer}>\n')

for locale in languages:
    render(lang_home(locale), f'Oopbuy {tr(locale, "Spreadsheet")} | {BRAND}', DESCRIPTION, home(locale), locale)
    guide = help_copy[locale]['guide']
    render(lang_guide(locale), f'{guide["title"]} | {BRAND}', guide['intro'], guide_page(locale), locale)
    sitemap(f'sitemap-{locale}.xml', [lang_home(locale), lang_guide(locale)])

render('/spreadsheet/', f'Oopbuy Spreadsheet | {BRAND}', DESCRIPTION, page_head('Oopbuy Spreadsheet')+listing(recent_products[:36]))
render('/categories/', f'Browse categories | {BRAND}', DESCRIPTION, page_head('Browse categories')+category_tiles('en',True))
for i,(slug,name,about,_) in enumerate(categories):
    render(f'/category/{slug}/', f'{name} | {BRAND}', about, page_head(name,about)+listing([p for p in recent_products if p['cat']==i][:36]))
for p in catalog:
    weidian_id = p.get('weidianId', p['id'])
    path = '/product/'+weidian_id+'/'
    title = p['name']+' | '+BRAND
    media = product_media.get(p['id'], {})
    variants = media.get('variants', [])
    gallery = media.get('gallery', [])
    item_photo = (variants or gallery or [p['image']])[0]
    picture = image(item_photo,p['name']) if item_photo and not item_photo.endswith('/not_adv.jpg') else '<p class="muted">No images available</p>'
    details = {k: p[k] for k in ('id', 'weidianId', 'name', 'image', 'cat', 'price', 'cny') if k in p}
    media_payload = json.dumps({**media, 'product': details}, ensure_ascii=True, separators=(',', ':')).replace('<', r'\u003c')
    href = PURCHASE.format(id=weidian_id)
    item = f'<script type="application/json" id="product-media">{media_payload}</script><section class="detail section"><div class="detail-media">{picture}</div><div class="detail-copy"><h1>{escape(p["name"])}</h1><p>Weidian · {weidian_id}</p><div class="purchase-actions"><a class="btn" href="{href}" target="_blank" rel="sponsored noopener">Buy on Oopbuy</a><a class="btn purchase-secondary" href="https://weidian.com/item.html?itemID={weidian_id}" target="_blank" rel="noopener">View on Weidian</a></div></div></section>'
    description = 'View '+p['name']+' and open Weidian item '+weidian_id+' directly through Oopbuy.'
    render(path, title, description, item, social_image=item_photo)
    if p['id'] != weidian_id:
        legacy = '/product/'+p['id']+'/'
        render(legacy, title, description, item, social_image=item_photo, canonical=path)
sitemap('sitemap-pages.xml', ['/spreadsheet/','/categories/',*[f'/category/{c[0]}/' for c in categories]])
sitemap('sitemap-products.xml', ['/product/'+p.get('weidianId', p['id'])+'/' for p in catalog])
sitemap('sitemap.xml', ['/sitemap-pages.xml','/sitemap-products.xml',*[f'/sitemap-{lang}.xml' for lang in languages]], index=True)
(DIST / 'robots.txt').write_text(f'User-agent: *\nAllow: /\nSitemap: {ORIGIN}/sitemap.xml\n')
print(f'Built {len(catalog)} product pages and {len(languages)} language homepages.')


import subprocess
subprocess.run(['node','../product-layout-build.mjs','dist'],check=True)

print("Product detail layout revision: 20261221u-refit-on-photo-load")
