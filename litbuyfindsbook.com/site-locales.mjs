import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { join } from 'node:path';

const origin = 'https://litbuyfindsbook.com';
const namespace = 'http://www.sitemaps.org/schemas/sitemap/0.9';
const brand = 'LitBuy Finds Book';
const indexName = 'sitemap-languages.xml';

function localeUrl(path, language) {
  const url = new URL(path, origin);
  if (language !== 'en' && language !== 'x-default') url.searchParams.set('lang', language);
  return url.href;
}

function replaceRequired(source, oldText, newText) {
  if (source.split(oldText).length !== 2) throw new Error('Review the locale patch for ' + oldText);
  return source.replace(oldText, newText);
}

function localizedApp(source) {
  const runtime = readFileSync('locale-navigation.js', 'utf8');
  const initial = "let lang = stored('litbuy-language');";
  let app = replaceRequired(source, initial, "let lang = params.get('lang');");
  app = replaceRequired(app, "    remember('litbuy-language',lang);", "    updateLanguageAddress();");
  app = replaceRequired(app, "  app.innerHTML = (views[route] || notFound)();", "  app.innerHTML = (views[route] || notFound)();\n  localizeNavigation();");
  return app + '\n' + runtime;
}

function alternateLinks(path, languages) {
  return [...languages, 'x-default'].map(language =>
    '<link rel="alternate" hreflang="' + language + '" href="' + localeUrl(path, language) + '">'
  ).join('\n');
}

function writeSitemaps(dist, pages, languages) {
  const names = [];
  for (const language of languages) {
    const name = 'sitemap-' + language + '.xml';
    names.push(name);
    const urls = pages.map(path => '<url><loc>' + localeUrl(path, language) + '</loc></url>');
    writeFileSync(join(dist, name), '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="' +
      namespace + '">\n' + urls.join('\n') + '\n</urlset>\n');
  }
  const entries = names.map(name => '<sitemap><loc>' + origin + '/' + name + '</loc></sitemap>');
  writeFileSync(join(dist, indexName), '<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="' +
    namespace + '">\n' + entries.join('\n') + '\n</sitemapindex>\n');
  const robots = join(dist, 'robots.txt');
  writeFileSync(robots, readFileSync(robots, 'utf8').trimEnd() + '\nSitemap: ' + origin + '/' + indexName + '\n');
}

export function prepareLocales(dist, products) {
  const files = path => join(dist, path);
  const translations = JSON.parse(readFileSync(files('translations.json'), 'utf8'));
  const languages = ['en', ...Object.keys(translations)];
  const originalApp = readFileSync(files('app.js'), 'utf8');
  const declaration = originalApp.match(/const languages = Object\.entries\(\{([\s\S]*?)\}\);/)?.[1] || '';
  const supported = [...declaration.matchAll(/(?:'([a-z]{2}-[A-Z]{2})'|\b([a-z]{2})):'/g)].map(m => m[1] || m[2]);
  if (JSON.stringify(languages) !== JSON.stringify(supported) || languages.length !== 24) {
    throw new Error('The sitemap languages do not match the site language selector');
  }

  const localizedJs = localizedApp(originalApp);
  const scriptFile = 'app-' + createHash('sha256').update(localizedJs).digest('hex').slice(0, 12) + '.js';
  writeFileSync(files(scriptFile), localizedJs);
  const config = {window: {}};
  runInNewContext(readFileSync(files('content.js'), 'utf8'), config);
  const {categories} = config.window.findsContent;

  const sitemap = readFileSync(files('sitemap.xml'), 'utf8');
  const pages = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => {
    const url = new URL(match[1]);
    if (url.origin !== origin || url.search || url.hash || !url.pathname.endsWith('/')) {
      throw new Error('Invalid canonical sitemap address ' + url.href);
    }
    return url.pathname;
  });
  if (new Set(pages).size !== pages.length || pages.length !== products.length + categories.length + 3) {
    throw new Error('Canonical sitemap does not cover the catalogue and category pages');
  }
  for (const path of [...pages, '/photo-search/']) {
    const file = files(path.slice(1) + 'index.html');
    const html = readFileSync(file, 'utf8')
      .replace('src="/app.js"', 'src="/' + scriptFile + '"');
    writeFileSync(file, html.replace('</head>', alternateLinks(path, languages) + '\n</head>'));
  }

  mkdirSync(files('data/seo'), {recursive: true});
  for (const language of languages.slice(1)) {
    const dictionary = translations[language];
    const t = text => dictionary[text] || text;
    const count = products.length.toLocaleString(language);
    const browse = t('Browse {count} products. Compare photos and view listings on LitBuy.').replace('{count}', count);
    const routes = {
      '/': [brand + ' ' + t('Spreadsheet'), browse],
      '/spreadsheet/': ['LitBuy ' + t('Spreadsheet'), browse],
      '/categories/': [t('Browse categories'), browse],
      '/photo-search/': [t('Image Search'), t('Find the same or similar catalog items using a photo.')],
    };
    categories.forEach(({name, summary}, i) => {
      routes['/category/' + i + '/'] = [t(name), t(summary)];
    });
    const names = JSON.parse(readFileSync(files('data/names/' + language + '.json'), 'utf8'));
    const productNames = Object.fromEntries(products.map(({id, name}) => [id, names[name] || name]));
    const productDescription = t('Product photos') + ' · ' + t('QC reference photos');
    writeFileSync(files('data/seo/' + language + '.json'), JSON.stringify({
      routes, productNames, productDescription,
    }));
  }
  const worker = readFileSync('locale-worker.mjs', 'utf8').replace('/* LANGUAGES */ []', JSON.stringify(languages.slice(1)));
  writeFileSync(files('_worker.js'), worker);
  writeFileSync(files('_routes.json'), JSON.stringify({
    version: 1,
    include: ['/', '/spreadsheet/*', '/categories/*', '/category/*', '/product/*', '/photo-search/*'],
    exclude: [],
  }));
  writeSitemaps(dist, pages, languages);
  console.log('Generated ' + languages.length + ' locale sitemaps with ' + pages.length + ' URLs each');
  return languages.length;
}
