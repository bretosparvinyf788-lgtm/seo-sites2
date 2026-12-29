import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const code = fs.readFileSync(new URL('./public/app-v11.js', import.meta.url), 'utf8');
const rows = JSON.parse(fs.readFileSync(new URL('./public/catalog.json', import.meta.url)));
const start = code.indexOf('function matchesProduct(');
const end = code.indexOf('\n', code.indexOf('function t(s)', start));
const dictionaries = Object.fromEntries(fs.readdirSync(new URL('./public/names/', import.meta.url)).map(file => [file.slice(0,-5), JSON.parse(fs.readFileSync(new URL('./public/names/' + file, import.meta.url)))]));
const context = vm.createContext({productNames:dictionaries,lang:'en',locales:{},translations:{}});
vm.runInContext(code.slice(start, end), context);
let count=0;
for(const [lang, names] of Object.entries(dictionaries)){
  context.lang=lang;
  for(const row of rows){
    assert.equal(context.t(row.name), names[row.name], `${lang}/${row.id}`);
    assert.ok(context.matchesProduct(row, names[row.name].toLocaleLowerCase()), `${lang}/${row.id} localized search`);
    assert.ok(context.matchesProduct(row, row.name.toLocaleLowerCase()), `${lang}/${row.id} English search`);
    assert.ok(context.matchesProduct(row, row.id), `${lang}/${row.id} ID search`);
    count++;
  }
}
context.lang='en';
for(const row of rows) assert.equal(context.t(row.name),row.name);
console.log(`PASS: ${count} translated product lookups/searches; English preserved`);
