import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
export function applyProductLayout(out='dist'){
 const asset='product-layout-v1.js';
 fs.copyFileSync(fileURLToPath(new URL('./'+asset,import.meta.url)),path.join(out,asset));
 let count=0;
 function visit(dir){for(const e of fs.readdirSync(dir,{withFileTypes:true})){const p=path.join(dir,e.name);if(e.isDirectory()){visit(p);continue}if(!e.name.endsWith('.html'))continue;
  if(!/(?:^|[\\/])(?:product|products)[\\/]\d+(?:[\\/]|\.html$)/i.test(p)&&e.name!=='index.html')continue;
  let h=fs.readFileSync(p,'utf8');if(h.includes('/'+asset)){const updated=h.replace(/(product-layout-v1\.js)(?:\?v=[^"'\s>]+)?/g,'$1?v=20261221q');if(updated!==h){fs.writeFileSync(p,updated);count++;}continue;}
  if(!/<\/head>/i.test(h))continue;
  h=h.replace(/<\/head>/i,'<script defer src="/'+asset+'?v=20261221k"></script></head>');fs.writeFileSync(p,h);count++;
 }}
 visit(out);console.log('Unified product layout: '+count+' product documents');
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url))applyProductLayout(process.argv[2]||'dist');
