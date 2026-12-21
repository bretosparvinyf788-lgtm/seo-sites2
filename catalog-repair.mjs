import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
const root=path.dirname(fileURLToPath(import.meta.url));
let raw,data;
export function catalogueBytes(){
 if(raw)return raw;
 const dir=path.join(root,'common','20261221');
 const parts=fs.readdirSync(dir).filter(x=>/^catalog-\d{3}\.gzpart$/.test(x)).sort();
 if(parts.length!==26)throw Error('Incomplete catalog source');
 raw=gunzipSync(Buffer.concat(parts.map(p=>fs.readFileSync(path.join(dir,p)))));
 if(createHash('sha256').update(raw).digest('hex')!=='ceb521beca0786330c2a9a549fd250c261b21b443b9d942adb05527232368841')throw Error('Catalog source checksum mismatch');
 return raw;
}
export function readCatalogue(){return data??=JSON.parse(catalogueBytes());}
export function repairDeskSources(directory){
 const catalogFile=path.join(directory,'tools/catalog-full.json'),qcFile=path.join(directory,'tools/main-qc.json');
 const catalog=JSON.parse(fs.readFileSync(catalogFile,'utf8')),qc=JSON.parse(fs.readFileSync(qcFile,'utf8'));
 const rows=new Map(Object.values(catalog).flatMap(v=>v.items).map(p=>[String(p.aid),p]));
 for(const p of readCatalogue().items){
  if(!/^\d{8,12}$/.test(String(p.weidian)))continue;
  const id=String(p.id),old=rows.get(id)||{};
  rows.set(id,{...old,aid:id,title:old.title||p.title,nameEn:p.english,image:old.image&&!old.image.includes('not_adv.jpg')?old.image:p.image,price:p.price,cat:p.cat});
  const q=qc.items[id]||{},same=String(q.id)===String(p.weidian);
  qc.items[id]={...(same?q:{}),id:p.weidian,qc:same&&q.qc?.length?q.qc:p.qc||[],cover:same&&q.cover&&!q.cover.includes('not_adv.jpg')?q.cover:p.image,status:(same&&q.qc?.length||p.qc?.length)?'available':'missing',checkedAt:'2026-12-19'};
 }
 for(const [key,c] of Object.entries(catalog)){
  c.items=[...rows.values()].filter(p=>Number(p.cat)===Number(key)).sort((a,b)=>Number(b.aid)-Number(a.aid));
  c.total=c.items.length;c.pages=Math.max(1,Math.ceil(c.total/48));
 }
 fs.writeFileSync(catalogFile,JSON.stringify(catalog));fs.writeFileSync(qcFile,JSON.stringify(qc));
 console.log('Synchronized desk sources',rows.size);
}
