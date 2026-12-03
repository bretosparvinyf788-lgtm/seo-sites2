import assert from 'node:assert/strict';
import {test} from 'node:test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {LANGUAGES,localizedUrl,languageMap,patchApp,prepareLanguageSitemaps} from './language-sitemaps.mjs';
test('language URLs keep exact product IDs, preserve query values and do not duplicate English',()=>{
 assert.equal(localizedUrl('https://usfanssheetdesk.com/product/7916152524/','de'),'https://usfanssheetdesk.com/product/7916152524/?lang=de');
 assert.equal(localizedUrl('https://usfanssheetdesk.com/?lang=de&q=blue%26white','en'),'https://usfanssheetdesk.com/?q=blue%26white');
 assert.throws(()=>localizedUrl('https://example.com/product/1/','de'));
 assert.throws(()=>localizedUrl('https://usfanssheetdesk.com/','invalid'));
});
test('maps retain all source URL records, dates and XML escaping',()=>{
 const xml='<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>https://usfanssheetdesk.com/product/42/</loc><lastmod>2026-11-26</lastmod></url><url><loc>https://usfanssheetdesk.com/spreadsheet/?q=blue&amp;page=2</loc></url></urlset>';
 const out=languageMap(xml,'zh-CN');assert.equal(out.count,2);assert.ok(out.xml.includes('/product/42/?lang=zh-CN'));assert.ok(out.xml.includes('q=blue&amp;page=2&amp;lang=zh-CN'));assert.ok(out.xml.includes('<lastmod>2026-11-26</lastmod>'));assert.throws(()=>languageMap('<urlset/>','en'));
});
test('build outputs all 24 languages, keeps root sitemap and uses a new content hash for the locale app',()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'usfans-language-'));try{
 fs.mkdirSync(path.join(dir,'assets'));const source="const languages="+JSON.stringify(LANGUAGES.map(x=>[x,x])).replaceAll('"',"'")+";let lang=readPreference('localStorage','lang','en'),currency='USD';function translate(){updatePickerSelection()}";
 const html='<html><head><script type="module" src="/assets/app-abcdef123456.js"></script></head></html>',xml='<urlset><url><loc>https://usfanssheetdesk.com/</loc></url></urlset>';
 fs.writeFileSync(path.join(dir,'index.html'),html);fs.writeFileSync(path.join(dir,'assets/app-abcdef123456.js'),source);fs.writeFileSync(path.join(dir,'sitemap.xml'),xml);fs.writeFileSync(path.join(dir,'robots.txt'),'User-agent: *\nAllow: /\n');
 const result=prepareLanguageSitemaps(dir);assert.equal(result.languages,24);assert.equal(result.urlsPerLanguage,1);assert.notEqual(result.app,'/assets/app-abcdef123456.js');assert.equal(fs.readFileSync(path.join(dir,'sitemap.xml'),'utf8'),xml);assert.equal((fs.readFileSync(path.join(dir,'sitemap-languages.xml'),'utf8').match(/<sitemap>/g)||[]).length,24);for(const code of LANGUAGES)assert.ok(fs.existsSync(path.join(dir,'sitemap-'+code+'.xml')));assert.ok(fs.readFileSync(path.join(dir,'index.html'),'utf8').includes(result.app));assert.equal(patchApp(patchApp(source)),patchApp(source));
 }finally{fs.rmSync(dir,{recursive:true,force:true})}
});
