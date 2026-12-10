const supported = new Set(/* LANGUAGES */ []);
const origin = 'https://litbuyfindsbook.com';

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const language = url.searchParams.get('lang');
    if (!supported.has(language) || !['GET', 'HEAD'].includes(request.method)) {
      return env.ASSETS.fetch(request);
    }

    const page = new URL(url.pathname, url.origin);
    const metadata = new URL('/data/seo/' + language + '.json', url.origin);
    const [response, seoResponse] = await Promise.all([
      env.ASSETS.fetch(new Request(page)),
      env.ASSETS.fetch(new Request(metadata)),
    ]);
    if (!response.ok || !response.headers.get('content-type')?.includes('text/html') || !seoResponse.ok) {
      return response;
    }

    const seo = await seoResponse.json();
    const productId = url.pathname.match(/^\/product\/(\d{9,12})\/$/)?.[1];
    const route = seo.routes[url.pathname];
    const name = productId ? seo.productNames[productId] : route?.[0];
    if (!name) return response;

    const description = productId ? name + ' · ' + seo.productDescription : route[1];
    const title = url.pathname === '/' ? name : name + ' | LitBuy Finds Book';
    const canonical = new URL(url.pathname, origin);
    canonical.searchParams.set('lang', language);
    const headers = new Headers(response.headers);
    for (const name of ['etag', 'content-length', 'last-modified', 'content-encoding']) headers.delete(name);
    headers.set('content-language', language);
    if (request.method === 'HEAD') return new Response(null, {status: response.status, headers});

    return new HTMLRewriter()
      .on('html', {element: e => {
        e.setAttribute('lang', language);
        e.setAttribute('dir', language === 'ar' ? 'rtl' : 'ltr');
      }})
      .on('title', {element: e => e.setInnerContent(title)})
      .on('meta[name="description"]', {element: e => e.setAttribute('content', description)})
      .on('link[rel="canonical"]', {element: e => e.setAttribute('href', canonical.href)})
      .on('main h1', {element: e => e.setInnerContent(name)})
      .on('main p', {element: e => e.setInnerContent(description)})
      .transform(new Response(response.body, {status: response.status, headers}));
  },
};
