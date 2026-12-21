import {repairStandalone} from '../repair-standalone.mjs';
import fs from 'node:fs';
import crypto from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {prepareLanguageSitemaps} from './language-sitemaps.mjs';
const manifest=JSON.parse(fs.readFileSync('release-manifest.json','utf8'));
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
const parts=manifest.parts.map(p=>{const b=fs.readFileSync(p.path);if(hash(b)!==p.sha256)throw Error('Release part checksum mismatch: '+p.path);return b});
const archive=Buffer.concat(parts);if(hash(archive)!==manifest.archive_sha256)throw Error('Release archive checksum mismatch');
fs.writeFileSync('site-source.tar.xz',archive);execFileSync('tar',['-xJf','site-source.tar.xz','--no-same-owner']);
// Reviewed-photo updates overlay the checksum-verified complete source snapshot.
if(manifest.review_parts){const b=Buffer.concat(manifest.review_parts.map(p=>{const v=fs.readFileSync(p.path);if(hash(v)!==p.sha256)throw Error('Review part checksum mismatch');return v}));if(hash(b)!==manifest.review_archive_sha256)throw Error('Review archive checksum mismatch');fs.writeFileSync('review-patch.tar.xz',b);execFileSync('tar',['-xJf','review-patch.tar.xz','--no-same-owner'])}
// Apply later reviewed-photo layers in order, verifying every byte.
for(const [i,layer] of (manifest.review_layers||[]).entries()){const bytes=Buffer.concat(layer.parts.map(p=>{const b=fs.readFileSync(p.path);if(hash(b)!==p.sha256)throw Error('Review layer part checksum mismatch');return b}));if(hash(bytes)!==layer.archive_sha256)throw Error('Review layer archive checksum mismatch');const name='review-layer-'+i+'.tar.xz';fs.writeFileSync(name,bytes);execFileSync('tar',['-xJf',name,'--no-same-owner'])}
const c=JSON.parse(fs.readFileSync('dist/catalog.json','utf8'));
const gi=JSON.parse(fs.readFileSync('dist/gallery-index.json','utf8'));
if(c.length!==manifest.products||Object.keys(gi).length!==manifest.galleries||c.some(p=>!['available','no_images'].includes(gi[p.id]?.status)))throw Error('Incomplete catalogue or gallery data');
// Refuse deployment if an import would re-expose unreviewed product photos.
const reviews=JSON.parse(fs.readFileSync('image-audit/reviews.json','utf8'));
const approved=new Set(['/assets/photo-review.svg']);
const excludedByProduct=new Map();
for(const v of Object.values(reviews)){if(v.status!=='approved')continue;if(!v.public_path?.startsWith('/assets/reviewed/')||hash(fs.readFileSync('dist'+v.public_path))!==v.sha256)throw Error('Invalid approved photo');approved.add(v.public_path);for(const id of v.excluded_product_ids||[]){if(!excludedByProduct.has(id))excludedByProduct.set(id,new Set());excludedByProduct.get(id).add(v.public_path)}}
// BEGIN PHOTO REMOVAL GUARD
for(const path of (manifest.review_layers||[]).flatMap(layer=>layer.removed_public_assets||[])){
 if(!/^dist\/assets\/reviewed\/[a-f0-9]{64}\.jpg$/.test(path))throw Error('Unsafe reviewed-photo removal path');
 if(approved.has('/'+path.slice(5)))throw Error('Cannot remove an approved product photo');
 fs.rmSync(path,{force:true});
}
// END PHOTO REMOVAL GUARD
const imagePolicy=JSON.parse(fs.readFileSync('image-audit/policy.json','utf8'));
if(!['approved_only','originals_visible_pending_review'].includes(imagePolicy.mode))throw Error('Unknown product image policy');
const originals=new Map(JSON.parse(fs.readFileSync('image-audit/source-data/catalog.json','utf8')).map(p=>[p.id,p]));
function displayUrl(url,id,role){
 const key=hash(url),decision=reviews[key];
 if(id==='7916152524'&&decision?.edit?.method==='background-only Gaussian blur')throw Error('Polo seller photos must not restore whole-background blur');
 if(decision)return decision.status==='approved'&&!(decision.excluded_product_ids||[]).includes(id)?decision.public_path:null;
 const u=new URL(url);
 if(u.protocol!=='https:'||u.username||u.password||(u.port&&u.port!=='443'))return null;
 if(imagePolicy.mode==='originals_visible_pending_review'&&['carousel','style'].includes(role)&&u.hostname==='si.geilicdn.com')return url;
 return imagePolicy.qc_mode==='originals_visible_pending_review'&&role==='qc'&&((u.hostname==='kakobuymake.com'&&u.pathname.startsWith('/uploads/'))||(u.hostname==='kakobuy-publish-images-20261027.bretosparvinyf788.workers.dev'&&u.pathname.startsWith('/b20261027/')))?url:null;
}
for(const p of c){
 const g=JSON.parse(fs.readFileSync('dist/data/galleries/'+p.id+'.json','utf8')),source=JSON.parse(fs.readFileSync('image-audit/source-data/galleries/'+p.id+'.json','utf8')),raw=originals.get(p.id);
 if(!raw||source.id!==p.id||g.id!==p.id||!p.photoAuditApplied||!g.photoAuditApplied)throw Error('Missing exact product source: '+p.id);
 const carousel=source.carousel.map(u=>displayUrl(u,p.id,'carousel')).filter(Boolean),styles=source.styles.map(v=>({...v,image:displayUrl(v.image,p.id,'style')})).filter(v=>v.image),qc=raw.qc.map(u=>displayUrl(u,p.id,'qc')).filter(Boolean),sourceCover=displayUrl(raw.image,p.id,'cover');
 const referenceOnly=new Set(Object.values(reviews).filter(v=>['size_chart','reference_chart'].includes(v.content_kind)).map(v=>v.public_path));
 const cover=[...carousel,...styles.map(v=>v.image),...(!qc.includes(sourceCover)&&sourceCover?[sourceCover]:[])].find(u=>!referenceOnly.has(u))||'/assets/photo-review.svg';
 if(JSON.stringify(g.carousel)!==JSON.stringify(carousel)||JSON.stringify(g.styles)!==JSON.stringify(styles)||JSON.stringify(p.qc)!==JSON.stringify(qc)||p.image!==cover||[p.image,...p.qc,...g.carousel,...g.styles.map(v=>v.image)].some(u=>excludedByProduct.get(p.id)?.has(u)))throw Error('Product photo source/role/policy mismatch: '+p.id);
}

const visual=JSON.parse(fs.readFileSync('dist/visual/index.json','utf8'));const locales=JSON.parse(fs.readFileSync('localization-coverage.json','utf8'));if(visual.count!==c.length||visual.items.length!==c.length||new Set(visual.items.map(p=>p.id)).size!==c.length||visual.items.some(p=>!c.some(x=>x.id===p.id))||fs.statSync('dist/visual/embeddings.i8').size!==c.length*512||!locales.complete_string_coverage||locales.languages!==24)throw Error('Incomplete image search or localization');
repairStandalone('dist','usfans',c);
prepareLanguageSitemaps('dist');
fs.writeFileSync('dist/production-analytics.js',`(()=>{if(!['usfanssheetdesk.com','www.usfanssheetdesk.com'].includes(location.hostname)||new URLSearchParams(location.search).get('analytics')==='off')return;window.dataLayer=window.dataLayer||[];window.gtag=function(){dataLayer.push(arguments)};gtag('js',new Date());gtag('config','G-4K90H51CBJ');const s=document.createElement('script');s.async=true;s.src='https://www.googletagmanager.com/gtag/js?id=G-4K90H51CBJ';document.head.appendChild(s)})();`);
const analyticsFile='production-analytics-'+hash(fs.readFileSync('dist/production-analytics.js')).slice(0,12)+'.js';
fs.copyFileSync('dist/production-analytics.js','dist/'+analyticsFile);
function walk(dir){for(const p of fs.readdirSync(dir,{withFileTypes:true})){const full=dir+'/'+p.name;if(p.isDirectory())walk(full);else if(p.name.endsWith('.html')){let html=fs.readFileSync(full,'utf8');html=html.replace('</head>','<script defer src="/'+analyticsFile+'"></script></head>');fs.writeFileSync(full,html)}}}
walk('dist');
fs.writeFileSync('dist/404.html','<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Page not found | USFans</title><body><main style="max-width:640px;margin:15vh auto;padding:24px;font:18px system-ui"><img src="/assets/usfans-logo.webp" alt="USFans" width="120"><h1>Page not found</h1><p>This page is unavailable. Browse the current catalogue to find your item.</p><a href="/spreadsheet/">Browse Spreadsheet</a></main></body></html>');
// Canonical www redirects are managed by the zone's HTTP redirect rule.
if(fs.existsSync('dist/_redirects'))fs.unlinkSync('dist/_redirects');
fs.writeFileSync('dist/_headers','/*\n  Referrer-Policy: no-referrer\n  X-Content-Type-Options: nosniff\n/production-analytics.js\n  Cache-Control: no-store\n/product/*\n  Cache-Control: no-store\n/data/products/*\n  Cache-Control: no-store\n/data/locales/*\n  Cache-Control: no-store\n/site-version.json\n  Cache-Control: no-store\n/catalog.json\n  Cache-Control: no-store\n/gallery-index.json\n  Cache-Control: no-store\n/data/galleries/*\n  Cache-Control: no-store\n');
if(process.env.CF_PAGES_BRANCH&&process.env.CF_PAGES_BRANCH!=='main'){fs.appendFileSync('dist/_headers','/*\n  X-Robots-Tag: noindex, nofollow\n');fs.writeFileSync('dist/robots.txt','User-agent: *\nDisallow: /\n')}
if(fs.existsSync('verification'))fs.cpSync('verification','dist',{recursive:true});
console.log(`Prepared ${c.length} products, ${manifest.galleries} verified galleries and production-only analytics.`);


import {applyProductLayout} from '../product-layout-build.mjs';
applyProductLayout('dist');

console.log("Product detail layout revision: 20261221u-refit-on-photo-load");
