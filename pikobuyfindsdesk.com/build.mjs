import {repairStandalone} from '../repair-standalone.mjs';
import fs from 'node:fs';
import crypto from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {prepareLanguageSitemaps} from './language-sitemaps.mjs';
const manifest=JSON.parse(fs.readFileSync('release-manifest.json','utf8'));
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
const archive=Buffer.concat(manifest.parts.map(p=>{const b=fs.readFileSync(p.path);if(hash(b)!==p.sha256)throw Error('Release part checksum mismatch: '+p.path);return b}));
if(hash(archive)!==manifest.archive_sha256)throw Error('Complete source archive checksum mismatch');
fs.writeFileSync('site-source.tar.xz',archive);execFileSync('tar',['-xJf','site-source.tar.xz','--no-same-owner']);
const products=JSON.parse(fs.readFileSync('dist/catalog.json','utf8'));
if(products.length!==manifest.products)throw Error('Incomplete product catalogue');
for(const p of products)if(!fs.existsSync('dist/product/'+p.id+'/index.html')||!fs.existsSync('dist/data/galleries/'+p.id+'.json.gz'))throw Error('Missing product route/gallery '+p.id);
repairStandalone('dist','embedded',products);
const localized=prepareLanguageSitemaps('dist');
const analytics=`(()=>{if(!['pikobuyfindsdesk.com','www.pikobuyfindsdesk.com'].includes(location.hostname)||new URLSearchParams(location.search).get('analytics')==='off')return;window.dataLayer=window.dataLayer||[];window.gtag=function(){dataLayer.push(arguments)};gtag('js',new Date());gtag('config','G-4N9CM7MNSK');const s=document.createElement('script');s.async=true;s.src='https://www.googletagmanager.com/gtag/js?id=G-4N9CM7MNSK';document.head.appendChild(s)})();`;
const name='production-analytics-'+hash(analytics).slice(0,12)+'.js';fs.writeFileSync('dist/'+name,analytics);
let count=0;function walk(dir){for(const e of fs.readdirSync(dir,{withFileTypes:true})){const p=dir+'/'+e.name;if(e.isDirectory())walk(p);else{count++;if(fs.statSync(p).size>25*1024*1024)throw Error('Pages file exceeds25MiB: '+p);if(e.name.endsWith('.html'))fs.writeFileSync(p,fs.readFileSync(p,'utf8').replace('</head>','<script defer src="/'+name+'"></script></head>'))}}}walk('dist');
if(count>20000)throw Error('Pages deployment exceeds20000files');
fs.writeFileSync('dist/site-version.json',JSON.stringify({source_commit:manifest.source_commit,release:'2026-12-04',products:products.length,detail_photos:'upper viewer',language_maps:localized.languages}));
fs.writeFileSync('dist/_headers','/*\n  Referrer-Policy: no-referrer\n  X-Content-Type-Options: nosniff\n/product/*\n  Cache-Control: no-store\n/data/*\n  Cache-Control: no-store\n/catalog.json\n  Cache-Control: no-store\n/site-version.json\n  Cache-Control: no-store\n');
fs.writeFileSync('dist/_redirects','https://www.pikobuyfindsdesk.com/* https://pikobuyfindsdesk.com/:splat 301\n');
if(process.env.CF_PAGES_BRANCH&&process.env.CF_PAGES_BRANCH!=='main'){fs.appendFileSync('dist/_headers','/*\n  X-Robots-Tag: noindex, nofollow\n');fs.writeFileSync('dist/robots.txt','User-agent: *\nDisallow: /\n')}
console.log(JSON.stringify({products:products.length,files:count,detailPhotos:'upper viewer',language_maps:localized.languages,analytics:'formal hostname only'}));


import {applyProductLayout} from '../product-layout-build.mjs';
applyProductLayout('dist');

console.log("Product detail layout revision: 20261221u-refit-on-photo-load");
