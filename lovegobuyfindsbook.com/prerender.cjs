'use strict';
// Reuse the browser's render functions so the first HTML response contains the
// same public content and layout. No network requests run during this build.
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('node:assert/strict');
const D = path.join(__dirname, 'dist');
const catalog = JSON.parse(fs.readFileSync(path.join(D, 'catalog.json'), 'utf8'));
const source = fs.readFileSync(path.join(D, 'app.js'), 'utf8');
assert.equal(source.split('\n').filter(line => line.startsWith('Promise.all([')).length, 1);
const renderSource = source.split('\n').filter(line => !line.startsWith('Promise.all([')).join('\n').replace('const route=params.get', 'let route=params.get');
const nodes = new Map();
function node(selector) {
  if (!nodes.has(selector)) nodes.set(selector, {
    innerHTML: '', dataset: {}, style: {removeProperty() {}},
    classList: {toggle() {}, add() {}, remove() {}, contains() {return false;}},
    setAttribute() {}, querySelector: child => node(selector + ' ' + child),
    querySelectorAll: () => [], addEventListener() {}, append() {}, prepend() {},
    parentElement: {classList: {add() {}}, querySelector: () => ({})},
    scrollHeight: 0, clientHeight: 0, isConnected: false
  });
  return nodes.get(selector);
}
const context = vm.createContext({
  URL, URLSearchParams, Intl, console,
  document: {querySelector: node, querySelectorAll: () => [], getElementById: id => node('#' + id),
    addEventListener() {}, documentElement: {}, body: node('body')},
  location: {pathname: '/', search: ''}, history: {replaceState() {}},
  window: {addEventListener() {}, scrollTo() {}}, innerWidth: 1164,
  localStorage: {getItem: () => null}, requestAnimationFrame() {},
  fetch() {throw new Error('Prerender must not fetch');}
});
vm.runInContext(renderSource, context);
context.inputCatalog = catalog;
context.inputFAQ = JSON.parse(fs.readFileSync(path.join(D, 'faqs/en.json'), 'utf8'));
context.inputGuide = JSON.parse(fs.readFileSync(path.join(D, 'guides/en.json'), 'utf8'));
vm.runInContext('catalog=inputCatalog;localizedFAQ=inputFAQ;guideCopy=inputGuide;', context);
const nav = [['/', 'Home'], ['/spreadsheet/', 'Spreadsheet'], ['/categories/', 'Categories'], ['/guide/', 'How to order'], ['/faq/', 'FAQ']]
  .map(([url, label]) => `<a href="${url}">${label}</a>`).join('');
let count = 0;
function save(file, home = false) {
  const main = node('#app').innerHTML;
  assert.equal((main.match(/<h1(?:\s[^>]*)?>/g) || []).length, 1, file);
  assert(!main.includes('The catalog could not be loaded.'), file);
  const original = fs.readFileSync(file, 'utf8');
  let html = original;
  html = html.replace(/<main id="app"[^>]*>[\s\S]*?<\/main>/, () => `<main id="app" data-prerendered="en">${main}</main>`);
  html = html.replace(/<nav id="nav" aria-label="Main navigation">[\s\S]*?<\/nav>/, () => `<nav id="nav" aria-label="Main navigation">${nav}</nav>`);
  html = html.replace(/<body(?: class="book-home")?>/, home ? '<body class="book-home">' : '<body>');
  if (original !== html) fs.writeFileSync(file, html);
  count++;
}
(async () => {
  for (const product of catalog) {
    context.inputItem = product.id;
    context.inputGallery = JSON.parse(fs.readFileSync(path.join(D, 'galleries', product.id + '.json'), 'utf8'));
    assert.equal(context.inputGallery.id, product.id);
    await vm.runInContext("route='product';category=null;item=inputItem;galleryCache={[item]:inputGallery};product();", context);
    save(path.join(D, 'product', product.id, 'index.html'));
    if (count % 1000 === 0) console.log(`Prerendered ${count} product pages.`);
  }
  for (let category = 0; category < 10; category++) {
    context.inputCategory = category;
    vm.runInContext("route='finds';category=inputCategory;query='';page=1;finds();", context);
    save(path.join(D, 'category', String(category), 'index.html'));
  }
  for (const [route, fn, directory] of [['home', 'home', ''], ['finds', 'finds', 'spreadsheet'], ['categories', 'categoryPage', 'categories'], ['guide', 'guide', 'guide'], ['faq', 'faqPage', 'faq']]) {
    context.inputRoute = route;
    vm.runInContext(`route=inputRoute;category=null;query='';page=1;${fn}();`, context);
    save(path.join(D, directory, 'index.html'), route === 'home');
  }
  console.log(`Prerendered ${count} public pages, including ${catalog.length} product pages.`);
})().catch(error => {console.error(error);process.exit(1);});
