function setLocale(searchParams) {
  if (lang === 'en') searchParams.delete('lang');
  else searchParams.set('lang', lang);
}

function updateLanguageAddress() {
  const url = new URL(location.href);
  setLocale(url.searchParams);
  setLocale(params);
  history.replaceState(history.state, '', url);
}

function localizeNavigation() {
  const selectors = '#header a[href], #app a[href], #footer a[href]';
  for (const link of document.querySelectorAll(selectors)) {
    const url = new URL(link.href);
    if (url.origin !== location.origin) continue;
    setLocale(url.searchParams);
    link.href = url.href;
  }

  const search = app.querySelector('form.search');
  if (search && lang !== 'en') {
    const input = document.createElement('input');
    input.type = 'hidden';
    input.name = 'lang';
    input.value = lang;
    search.append(input);
  }
  const canonical = document.querySelector('link[rel="canonical"]');
  if (canonical) {
    const url = new URL(canonical.href);
    setLocale(url.searchParams);
    canonical.href = url.href;
  }
}
