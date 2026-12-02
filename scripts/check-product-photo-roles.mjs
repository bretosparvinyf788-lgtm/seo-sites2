import assert from 'node:assert/strict';
import {configureStatic,findProduct,superProduct,cssProduct,oopProduct,deskProduct,legacyProduct,staticApi} from '../static-data.mjs';
import {stylePhotos,photoKey} from '../product-photos.mjs';
const seller='https://si.geilicdn.com/genuine-seller.jpg',sku='https://usfanssheetdesk.com/assets/reviewed/'+'a'.repeat(64)+'.jpg',qc='https://kakobuymake.com/exact-record-qc.jpg';
const source={id:'42',weidian:'7896574735',title:'Verified product',english:'Verified product',cat:2,price:10,image:seller,gallery:[seller],styles:[{name:'Blue',image:sku}],qc:[qc]};
configureStatic({items:[source],aliases:{legacy:{id:'7896574735',gallery:[seller],styles:[{name:'Blue',image:sku}]}},updatedAt:'2026-12-02',source:'https://kakobuymake.com'},{USD:1});
for(const p of [superProduct('42'),cssProduct('42'),oopProduct('42'),deskProduct('42','orientdig'),deskProduct('42','vigorbuy'),legacyProduct('42'),findProduct('legacy')]){
 assert.equal(p.styles[0].image,sku,'Every template must retain exact same-item SKU photos');
 assert.deepEqual(stylePhotos(p).map(x=>x.image),[sku]);
}
assert.deepEqual(cssProduct('42').images,[qc],'The seller cover must not be appended to the separate QC section');
assert.deepEqual(superProduct('42').gallery,[seller]);assert.deepEqual(superProduct('42').qc,[qc]);
assert.equal(findProduct('7896574735').id,'42');assert.equal(findProduct('unknown'),null);
assert.deepEqual(stylePhotos({qc:[qc],gallery:[seller]}),[],'QC and seller galleries must not be fabricated into SKU photos');
assert.deepEqual(stylePhotos({styles:[{image:sku},{image:sku},{image:'javascript:alert(1)'},{image:'https://user:password@example.com/image.jpg'},{image:'not-a-url'}]}).map(x=>x.image),[sku]);
for(const [domain,path]of [['superbuyfindsdesk.com','/api/product/42'],['cssbuyfindshub.com','/api/item?id=42'],['orientdigsheetdesk.com','/api/detail?id=42'],['vigorbuysheetdesk.com','/api/detail?id=42']]){
 const response=await staticApi('https://'+domain+path,{},domain),value=await response.json();assert.equal(response.status,200);assert.equal(value.styles[0].image,sku);
}
assert.equal(photoKey(sku+'?w=600&h=600'),photoKey(sku));
console.log('PASS: all template adapters preserve exact product/SKU/QC roles; alias recovery and unsafe/duplicate image rejection');
