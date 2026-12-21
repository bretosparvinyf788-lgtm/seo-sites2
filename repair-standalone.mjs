import fs from 'node:fs';
import path from 'node:path';
import {gzipSync,gunzipSync} from 'node:zlib';
import {readCatalogue} from './catalog-repair.mjs';

const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const write=(p,v)=>{fs.mkdirSync(path.dirname(p),{recursive:true});fs.writeFileSync(p,v)};
const json=v=>JSON.stringify(v).replaceAll('<','\\u003c');
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
const sampleId='7896594713';
// Verified 110-page snapshot, followed by 17 preserved old routes in the common data.
const masterRows=()=>readCatalogue().items.slice(0,5479);
const byWd=()=>{const m=new Map();for(const p of masterRows()){if(!m.has(p.weidian))m.set(p.weidian,[]);m.get(p.weidian).push(p)}if(m.size!==5473)throw Error('Unexpected current main-site ID count');return m};
function appendMaps(out,ids,base='product'){
 const update=p=>{const text=fs.readFileSync(p,'utf8');if(!text.includes('</urlset>'))return;
  const loc=[...text.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1]);
  const template=loc.find(u=>new RegExp('/'+base+'/'+sampleId+'(?:/|\\?|$)').test(u));
  if(!template)return;
  const urls=ids.map(id=>template.replace(sampleId,id)).filter(u=>!loc.includes(u));
  if(urls.length)write(p,text.replace('</urlset>',urls.map(u=>'<url><loc>'+u+'</loc></url>').join('\n')+'\n</urlset>'));
 };
 for(const n of fs.readdirSync(out)){if(/^sitemap.*\.xml$/.test(n))update(path.join(out,n));}
 const folder=path.join(out,'sitemaps');
 if(fs.existsSync(folder))for(const n of fs.readdirSync(folder))if(n.endsWith('.xml'))update(path.join(folder,n));
}
export function repairStandalone(out='dist',mode='embedded',catalog){
 const catfile=path.join(out,'catalog.json'),rows=catalog||read(catfile),master=byWd(),oldIds=new Set(rows.map(p=>String(p.id)));
 const existing=new Set(rows.map(p=>String(p.weidianId||p.id))), added=[];
 const countFiles=dir=>fs.readdirSync(dir,{withFileTypes:true}).reduce((n,e)=>n+(e.isDirectory()?countFiles(path.join(dir,e.name)):1),0);
 const missingCount=[...master.keys()].filter(id=>!existing.has(id)).length;
 const embeddedOnly=mode==='embedded'&&countFiles(out)+missingCount*3+120>20000;
 const route=mode==='sugar'?'products':'product';
 const template=mode==='oop'?null:fs.readFileSync(path.join(out,route,sampleId,'index.html'),'utf8');
 const sugarMedia=mode==='sugar'?read(path.join(out,'media.json')):null;
 const oopMedia=mode==='oop'?JSON.parse(gunzipSync(fs.readFileSync('product-media.json.gz'))):null;
 for(const [id,ps] of master){
  const p=ps[0];if(existing.has(id))continue;
  const name=p.english||p.title,cover=p.gallery?.[0]||p.image;
  if(!/^https:\/\//.test(cover)||p.qc?.includes(cover))throw Error('No valid seller cover '+id);
  let row={aid:p.id,id,name,price:p.price,cat:p.cat-2,image:cover,qc:p.qc||[],sourceName:p.title,sourceAids:ps.map(x=>x.id),sourceCategories:ps.map(x=>x.cat-2),catalogUpdated:'2026-12-21',photoAuditApplied:false,photoReviewPending:true,qcReviewPending:true};
  const gallery={id,source:'https://weidian.com/item.html?itemID='+id,captured:'2026-12-19',status:p.gallery?.length?'available':'missing',carousel:p.gallery||[],styles:(p.styles||[]).map((image,i)=>({image,label:String(i+1),sourceLabel:String(i+1)})),photoAuditApplied:false,reviewPending:true,displayPolicy:'originals_visible_pending_review',originalCarouselCount:p.gallery?.length||0,originalStyleCount:p.styles?.length||0};
  if(mode==='oop'){row={aid:p.id,id,name,price:p.price,cat:p.cat-2,image:cover,refs:p.qc||[]};oopMedia[id]={gallery:p.gallery||[],variants:p.styles||[],qc:p.qc||[]};}
  else if(mode==='sugar'){row={aid:p.id,id,name,price:p.price,cat:p.cat-2,image:cover,qc:p.qc||[]};sugarMedia[id]={cover};}
  else if(mode==='simple'){
   write(path.join(out,'data/galleries',id+'.json'),json({...gallery,styles:p.styles||[],qc:p.qc||[]}));
  }else if(mode==='embedded'||mode==='usfans'){
   if(!embeddedOnly){
    write(path.join(out,'data/products',id+'.json'),json(row));
    if(mode==='embedded')write(path.join(out,'data/galleries',id+'.json.gz'),gzipSync(json(gallery)));
    else write(path.join(out,'data/galleries',id+'.json'),json(gallery));
   }
  }else throw Error('Unknown site mode '+mode);
  if(template&&mode==='sugar'){
   let h=template.replaceAll(sampleId,id).replace(/<title>[^<]*?(\s\|\s[^<]+)<\/title>/,(_,suffix)=>'<title>'+esc(name)+suffix+'</title>');
   const buy=h.match(/<a class="button detail-buy" href="([^"]+)"/)[1];
   const cats=['shoes','t-shirts','clothing','hoodies','pants','belts','bags','perfume','electronics','other'];
   const cat=cats[row.cat]||'other',price=Number(row.price).toFixed(2),photos={style:p.styles||[],carousel:p.gallery||[]};
   const strip=(id,label)=>'<div class="detail-strip" id="gallery-'+id+'" hidden><h2><span data-t>'+label+'</span></h2><div class="thumbs" role="group" aria-label="'+label+'"></div></div>';
   const qc=(p.qc||[]).map((url,i)=>'<button class="image-button photo qc-photo" type="button" data-zoom="'+esc(url)+'" aria-label="Enlarge QC photo '+(i+1)+'"><img loading="lazy" src="'+esc(url)+'" alt="'+esc(name)+' QC photo '+(i+1)+'" referrerpolicy="no-referrer"></button>').join('');
   const body='<main id="main" tabindex="-1"><div class="shell" data-product-id="'+id+'"><div class="detail"><div class="detail-gallery"><button type="button" class="image-button detail-primary" data-zoom="'+esc(cover)+'" aria-label="Enlarge product photo"><img fetchpriority="high" src="'+esc(cover)+'" alt="'+esc(name)+'" referrerpolicy="no-referrer"></button><script type="application/json" id="product-gallery-data">'+json(photos)+'</script>'+strip('carousel','Seller carousel')+'</div><div class="info"><a class="text-link intro-link" href="/categories/'+cat+'/">'+esc(cat)+'</a><h1>'+esc(name)+'</h1><span class="price" data-price="'+price+'">$'+price+'</span><div class="actions"><a class="button detail-buy" href="'+buy+'" target="_blank" rel="sponsored noopener" data-event="affiliate_product_click"><span data-t>Buy on Sugargoo</span></a><a class="button light detail-source" href="https://weidian.com/item.html?itemID='+id+'" target="_blank" rel="noopener">View on Weidian</a></div>'+strip('style','Style photos')+'</div></div><section class="section detail-qc"><div class="section-top"><h2 data-t>QC photos</h2></div><div class="cards">'+qc+'</div></section></div></main>';
   h=h.replace(/<main\b[^>]*>[\s\S]*?<\/main>/,()=>body).replace(/<meta name="description" content="[^"]*">/,'<meta name="description" content="'+esc(name)+' | Sugargoo Finds Book">');
   write(path.join(out,route,id,'index.html'),h);
  }else if(template){
   // Never clone the template's item media, price or purchase links; preserve only its site chrome.
   let h=template.replaceAll(sampleId,id).replace(/<title>[^<]*?(\s\|\s[^<]+)<\/title>/,(_,suffix)=>'<title>'+esc(name)+suffix+'</title>');
   const body='<main id="app"><section class="detail"><div class="product-gallery"><img class="cover" src="'+esc(cover)+'" alt="'+esc(name)+'"></div><div class="detail-copy"><h1>'+esc(name)+'</h1><p>$'+Number(p.price).toFixed(2)+'</p></div></section>';
   const payload=mode==='embedded'?'<script type="application/json" id="product-data">'+json(row)+'</script><script type="application/json" id="gallery-data">'+json(gallery)+'</script>':'';
   if(!/<main\b[^>]*id="app"[^>]*>[\s\S]*?<\/main>/.test(h))throw Error('Template product body missing');
   h=h.replace(/<main\b[^>]*id="app"[^>]*>[\s\S]*?<\/main>/,()=>body+payload+'</main>');
   if(mode==='simple')h=h.replace(/<meta name="description" content="[^"]*">/,'<meta name="description" content="'+esc('View '+name+' in the product spreadsheet.')+'">');
   write(path.join(out,route,id,'index.html'),h);
  }
  added.push(row);existing.add(id);
 }
 if(mode==='oop'){
  // The old source-* keys already have a correct Weidian alias. Normalize the primary key and copy only its own media.
  for(const p of rows){const id=String(p.weidianId||p.id);if(!/^\d{8,12}$/.test(id)||p.id===id)continue;
   const src=master.get(id)?.find(q=>String(q.id)===String(p.aid));if(!src)continue;
   if(oldIds.has(id))continue;
   oopMedia[id]=oopMedia[p.id]||{gallery:src.gallery||[],variants:src.styles||[],qc:src.qc||[]};
   p.id=id;delete p.weidianId;
  }
  write('product-media.json.gz',gzipSync(json(oopMedia)));
 }
 if(mode==='sugar'){
  for(let i=rows.length-1;i>=0;i--){const row=rows[i];if(!/^\d{8,12}$/.test(String(row.id))&&master.has(String(row.weidian_id)))rows.splice(i,1);}
  write(path.join(out,'media.json'),json(sugarMedia));
 }
 rows.unshift(...added);write(catfile,json(rows));
 for(const id of master.keys())if(!existing.has(id))throw Error('Missing verified product '+id);
 if(template)appendMaps(out,added.map(p=>p.id),route);
 console.log('Verified standalone catalog',mode,'added',added.length,'total',rows.length);
 return rows;
}
if(process.argv[1]?.endsWith('repair-standalone.mjs'))repairStandalone(process.argv[2]||'dist',process.argv[3]||'embedded');
