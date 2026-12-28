import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const app=fs.readFileSync('dist/app.js','utf8');
const prefix=app.slice(0,app.indexOf('function setupPickers()'));
const languages=['en','de','fr','es','it','pt','nl','pl','sv','da','no','fi','cs','ro','hu','el','tr','ru','uk','ar','ja','ko','zh-CN','th'];
const faqKeys=JSON.parse(fs.readFileSync('locale-keys.json','utf8')).filter(key=>key.endsWith('?'));
for(const code of languages){
 const text={dataset:{t:'Read the buying guide'},textContent:'Read the buying guide'};
 const placeholder={dataset:{placeholder:'Search products'}};
 const price={dataset:{price:'12.50'}};
 const link={href:'/spreadsheet/?q=hoodie&page=2#results',getAttribute(){return this.href},setAttribute(k,v){this[k]=v}};
 let field;
 const form={querySelector(){return field},append(v){field=v}};
 const elements={'[data-t]':[text],'[data-price]':[price],'a[href]':[link],'form[role="search"]':[form],'[data-placeholder]':[placeholder]};
 const canonical={};
 const doc={documentElement:{},querySelector(s){return s==='link[rel="canonical"]'?canonical:null},querySelectorAll(s){return elements[s]||[]},createElement(){return {}}};
 const ctx=vm.createContext({document:doc,location:{pathname:'/',search:'?lang='+code,href:'https://sugargoofindsbook.com/?lang='+code,origin:'https://sugargoofindsbook.com'},localStorage:{getItem(k){return k==='sfb-language'?'fr':'USD'}},URL,URLSearchParams,Intl,fetch(){throw Error('Unexpected network request')}});
 vm.runInContext(prefix,ctx);
 if(code!=='en') {ctx.dictionary=JSON.parse(fs.readFileSync('dist/locales/'+code+'.json','utf8'));for(const key of faqKeys)assert.notEqual(ctx.dictionary[key],key,code+': untranslated FAQ question '+key);vm.runInContext('translations[lang]=dictionary',ctx);}
 vm.runInContext('translatePage()',ctx);
 assert.equal(doc.documentElement.lang,code,'URL locale overrides stored preference');
 assert.equal(doc.documentElement.dir,code==='ar'?'rtl':'ltr');
 assert.equal(new URL(canonical.href).searchParams.get('lang'),code==='en'?null:code);
 assert.equal(field.value,code,'search submits the chosen language');
 const url=new URL(link.href,ctx.location.origin);
 assert.equal(url.searchParams.get('lang'),code);assert.equal(url.searchParams.get('q'),'hoodie');assert.equal(url.searchParams.get('page'),'2');assert.equal(url.hash,'#results');
 assert.ok(price.textContent.startsWith('$'),'switching language preserves USD');
 if(code!=='en')assert.equal(text.textContent,ctx.dictionary['Read the buying guide']);
}
console.log('PASS: all 24 locales, URL priority, search and navigation persistence, RTL and currency independence');
// A slow initial request must not overwrite a language selected while it was in flight.
let complete;
const raceContext=vm.createContext({lang:'fr',translations:{},json:()=>new Promise(resolve=>{complete=resolve}),translatePage(){}});
const initialLoad=app.slice(app.indexOf('const initialLocale = lang;')).split('\ntranslatePage();')[0];
assert.ok(initialLoad.startsWith('const initialLocale = lang;'));
vm.runInContext(initialLoad,raceContext);
raceContext.lang='de';
complete({Home:'Accueil'});
await new Promise(resolve=>setImmediate(resolve));
assert.equal(raceContext.translations.fr.Home,'Accueil');
assert.equal(raceContext.translations.de,undefined);
console.log('PASS: an in-flight initial locale request cannot overwrite the newer selection');
