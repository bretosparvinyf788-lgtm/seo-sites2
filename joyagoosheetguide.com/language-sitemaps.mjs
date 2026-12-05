import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
export const LANGUAGES=['en','de','fr','es','it','pt','nl','pl','sv','da','no','fi','cs','ro','hu','el','tr','ru','uk','ar','ja','ko','zh-CN','th'];
const origin='https://joyagoosheetguide.com';
export function localizedUrl(value,lang){
 if(!LANGUAGES.includes(lang))throw Error('Unsupported sitemap language: '+lang);
 const u=new URL(value);if(u.origin!==origin||u.hash||!u.pathname.startsWith('/'))throw Error('Unexpected sitemap URL: '+value);
 u.searchParams.delete('lang');if(lang!=='en')u.searchParams.set('lang',lang);return u.href;
}
const escapeXml=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&apos;');
const unescapeXml=s=>s.replaceAll('&amp;','&').replaceAll('&lt;','<').replaceAll('&gt;','>').replaceAll('&quot;','"').replaceAll('&apos;',"'");
export function languageMap(xml,lang){
 if(!/<urlset\b/.test(xml)||/<sitemapindex\b/.test(xml))throw Error('Expected the existing canonical URL set');
 let count=0;const output=xml.replace(/<loc>([^<]+)<\/loc>/g,(_,s)=>{count++;return '<loc>'+escapeXml(localizedUrl(unescapeXml(s),lang))+'</loc>'});
 if(!count)throw Error('Empty source sitemap');return {xml:output,count};
}
// Keep locale addresses crawlable without changing product/photo data or the translation dictionaries.
const runtime=`
const productionSiteOrigin="https://joyagoosheetguide.com";
function syncLanguageUrl(){
 writePreference('localStorage','lang',lang);
 const page=new URL(location.href);if(lang==='en')page.searchParams.delete('lang');else page.searchParams.set('lang',lang);
 if(page.href!==location.href)history.replaceState(history.state,'',page.pathname+page.search+page.hash);
 const canonical=new URL(page.pathname,productionSiteOrigin);if(lang!=='en')canonical.searchParams.set('lang',lang);
 let tag=document.querySelector('link[rel="canonical"]');if(!tag){tag=document.createElement('link');tag.rel='canonical';document.head.append(tag)}tag.href=canonical.href;
 document.querySelectorAll('link[rel="alternate"][hreflang]').forEach(n=>n.remove());
 for(const code of [...languages.map(v=>v[0]),'x-default']){const u=new URL(canonical.href);u.searchParams.delete('lang');if(code!=='en'&&code!=='x-default')u.searchParams.set('lang',code);const a=document.createElement('link');a.rel='alternate';a.hreflang=code;a.href=u.href;document.head.append(a)}
 for(const a of document.querySelectorAll('a[href]')){const u=new URL(a.href,location.href);if(u.origin!==location.origin||!/^\\/(?:$|spreadsheet\\/|categories\\/|category\\/|product\\/|guide\\/|image-search\\/)/.test(u.pathname))continue;u.searchParams.delete('lang');if(lang!=='en')u.searchParams.set('lang',lang);a.href=u.href}
 for(const form of document.querySelectorAll('form')){if((form.getAttribute('method')||'get').toLowerCase()!=='get')continue;const u=new URL(form.action||location.href,location.href);if(u.origin!==location.origin)continue;let input=form.querySelector('input[name="lang"]');if(lang==='en'){input?.remove();continue}if(!input){input=document.createElement('input');input.type='hidden';input.name='lang';form.append(input)}input.value=lang}
}
`;
export function patchApp(source){
 if(source.includes('function syncLanguageUrl(){'))return source;
 const initial="let lang=readPreference('localStorage','lang','en'),";
 const links="if(!qaMode)return href;const u=new URL(href,location.origin);if(u.origin!==location.origin)return href;u.searchParams.set('analytics','off');";
 const localizedLinks="const u=new URL(href,location.origin);if(u.origin!==location.origin)return href;if(lang!=='en')u.searchParams.set('lang',lang);if(qaMode)u.searchParams.set('analytics','off');";
 const hook='updatePickerSelection()}';
 if(source.split(initial).length!==2||source.split(hook).length!==2||source.split(links).length!==2)throw Error('Locale app changed; review the language patch before building');
 return runtime+source.replace(initial,"let lang=(new URLSearchParams(location.search).has('lang') ? (languages.some(([code])=>code===new URLSearchParams(location.search).get('lang')) && new URLSearchParams(location.search).get('lang')) : false)||readPreference('localStorage','lang','en'),").replace(hook,'updatePickerSelection();syncLanguageUrl()}').replace(links,localizedLinks);
}
export function prepareLanguageSitemaps(dist='dist'){
 const entry=fs.readFileSync(path.join(dist,'index.html'),'utf8');
 const appPath=entry.match(/<script\b[^>]*src=["'](\/app\.js(?:\?[^"\']*)?)["']/)?.[1];
 if(!appPath)throw Error('Missing versioned locale application');
 const source=fs.readFileSync(path.join(dist,appPath.split('?')[0]),'utf8');
 const declaration=source.match(/const languages=(\[.*?\]);/)?.[1]||'';
 const supported=[...declaration.matchAll(/\['([a-z]{2}(?:-[A-Z]{2})?)',/g)].map(v=>v[1]);
 if(JSON.stringify(supported)!==JSON.stringify(LANGUAGES))throw Error('Language list and source application differ');
 const app=patchApp(source),next='/assets/app-'+crypto.createHash('sha256').update(app).digest('hex').slice(0,12)+'.js';
 fs.writeFileSync(path.join(dist,next),app);
 const appSource = /(\bsrc=["'])(?:\/app\.js)(?:\?[^"']*)?(["'])/g;
 const walk=dir=>{
  for(const f of fs.readdirSync(dir,{withFileTypes:true})){
   const p=path.join(dir,f.name);
   if(f.isDirectory())walk(p);
   else if(f.name.endsWith('.html')){
    const original=fs.readFileSync(p,'utf8');
    const rewritten=original.replace(appSource,(_match,opening,closing)=>opening+next+closing);
    if(rewritten!==original)fs.writeFileSync(p,rewritten);
   }
  }
 };
 walk(dist);
 const xml=fs.readFileSync(path.join(dist,'sitemap.xml'),'utf8');let count;
 for(const lang of LANGUAGES){const map=languageMap(xml,lang);count=map.count;fs.writeFileSync(path.join(dist,'sitemap-'+lang+'.xml'),map.xml)}
 const index='<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+LANGUAGES.map(l=>'<sitemap><loc>'+origin+'/sitemap-'+l+'.xml</loc></sitemap>').join('')+'</sitemapindex>\n';
 fs.writeFileSync(path.join(dist,'sitemap-languages.xml'),index);
 const robot=path.join(dist,'robots.txt');let robots=fs.readFileSync(robot,'utf8');if(!robots.includes(origin+'/sitemap-languages.xml'))robots=robots.trimEnd()+'\nSitemap: '+origin+'/sitemap-languages.xml\n';fs.writeFileSync(robot,robots);
 console.log('Prepared '+LANGUAGES.length+' language sitemaps with '+count+' URLs each; retained the existing English sitemap.xml.');
 return {languages:LANGUAGES.length,urlsPerLanguage:count,app:next};
}

