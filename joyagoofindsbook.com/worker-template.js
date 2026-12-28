const ORIGIN='https://joyagoofindsbook.com';
const escapeHtml=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pagePath=(code,route='home')=>'/'+(code==='en'?'':code+'/')+(route==='home'?'':route+'/');
async function asset(env,url,path,json=false){const response=await env.ASSETS.fetch(new Request(new URL(path,url)));if(!response.ok)throw new Error('Missing deployment asset '+path);return json?response.json():response.text()}
export default {async fetch(request,env,ctx){
 const url=new URL(request.url);
 if(url.hostname==='www.joyagoofindsbook.com')return Response.redirect(ORIGIN+url.pathname+url.search,301);
 if(request.method!=='GET'&&request.method!=='HEAD')return new Response('Method not allowed',{status:405,headers:{Allow:'GET, HEAD'}});
 if(url.pathname==='/index.html')return Response.redirect(new URL('/',url).href,301);
 if(/\.[a-z0-9]+$/i.test(url.pathname)||/^\/(galleries|locales|seo|sitemaps)\//.test(url.pathname))return env.ASSETS.fetch(request);
 const segments=url.pathname.split('/').filter(Boolean),explicit=LANGUAGES.find(x=>x.code===segments[0]);if(explicit)segments.shift();const code=explicit?.code||'en',route=segments.join('/')||'home';
 const valid=/^(home|catalog|faq|guide(?:\/step-[0-9])?|product\/\d+)$/.test(route),canonicalPath=pagePath(code,route);
 if(valid&&url.pathname!==canonicalPath)return Response.redirect(new URL(canonicalPath+url.search,url).href,301);
 try{
 const [template,pack,base]=await Promise.all([asset(env,url,'/'),asset(env,url,'/locales/'+code+'.json',true),asset(env,url,'/seo/base.json',true)]);
 let gallery=null,product=null,status=valid?200:404;
 if(route.startsWith('product/')){const response=await env.ASSETS.fetch(new Request(new URL('/galleries/'+route.split('/')[1]+'.json',url)));if(response.ok){gallery=await response.json();product=gallery.product||null}if(!product)status=404}
 const ui=pack.ui,title=(product?.title||(route==='faq'?ui.FAQ:route.startsWith('guide')?ui['Buying Guide']:status===404?ui['Page not found']:ui['Joyagoo Spreadsheet']))+' | Joyagoo Finds Book';
 const description=product?product.title+' · '+ui['Listed item prices only. Currency conversions are illustrative estimates; check the final quote on Joyagoo.']:route==='faq'?ui['{count} useful answers about finding products, ordering through Joyagoo and using this website.'].replace('{count}','40'):route.startsWith('guide')?ui['A practical checklist for the journey from browsing to delivery. Platform screens and available services can change; use the live account interface as your reference.']:ui['Browse the book by category, save your favorites and take a closer look at every find.'];
 const main=renderMain(pack,status===404?'missing':route,product?[product]:route==='home'?base.home:base.catalog,gallery,base.count);
 const alternate=LANGUAGES.map(x=>`<link rel="alternate" hreflang="${x.code}" href="${ORIGIN+pagePath(x.code,route)}">`).join('')+`<link rel="alternate" hreflang="x-default" href="${ORIGIN+pagePath('en',route)}">`;
 const canonical=ORIGIN+canonicalPath;
 const schema=product?{'@context':'https://schema.org','@type':'Product',name:product.title,image:[...new Set([...(gallery.styles||[]).slice(0,1),...(gallery.carousel||[]).slice(0,1),...product.images.slice(0,1)])],url:canonical}:route==='faq'?{'@context':'https://schema.org','@type':'FAQPage',mainEntity:pack.faq.map(([name,text])=>({'@type':'Question',name,acceptedAnswer:{'@type':'Answer',text}}))}:{'@context':'https://schema.org','@type':'WebSite',name:'Joyagoo Finds Book',url:ORIGIN,inLanguage:code};
 const seo=`<link rel="canonical" href="${canonical}">${alternate}<meta name="robots" content="${status===404?'noindex,follow':'index,follow'}"><meta property="og:title" content="${escapeHtml(title)}"><meta property="og:description" content="${escapeHtml(description)}"><meta property="og:url" content="${canonical}"><script type="application/ld+json">${JSON.stringify(schema).replace(/</g,'\\u003c')}</script><script>window.JFB_PRODUCTION=true;window.JFB_INITIAL=${JSON.stringify({lang:code,route})};</script>`;
 let html=template.replace('<html lang="en">',`<html lang="${code}" dir="${pack.dir}">`).replace(/<title>[^<]*<\/title>/,`<title>${escapeHtml(title)}</title>`).replace(/<meta name="description" content="[^"]*">/,`<meta name="description" content="${escapeHtml(description)}">`).replace('</head>',seo+'</head>').replace('<main id="app" tabindex="-1"></main>',`<main id="app" tabindex="-1">${main}</main>`);
 const keys={home:'Home',spreadsheet:'Spreadsheet',guide:'Buying guide',faq:'FAQ',footer:'An independent book of finds. Discover here, shop on Joyagoo.',disclaimer:'Not affiliated with Joyagoo. Some links are referral links. Product prices exclude service fees and international shipping; confirm final details on Joyagoo.',edition:'THE FINDS BOOK · ONLINE EDITION'};
 html=html.replace(/(data-i="([^"]+)"[^>]*>)[^<]*/g,(all,prefix,key)=>prefix+escapeHtml(ui[keys[key]]||''));
 html=html.replace(/href="#(home|catalog|faq|guide(?:\/step-\d+)?|product\/\d+)"/g,(_,r)=>`href="${pagePath(code,r)}" data-route="${r}"`);
 return new Response(request.method==='HEAD'?null:html,{status,headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'public,max-age=60,s-maxage=3600','Content-Language':code,'X-Content-Type-Options':'nosniff','Referrer-Policy':'strict-origin-when-cross-origin'}});
 }catch(error){console.error(JSON.stringify({event:'page_render_failure',path:url.pathname,message:String(error.message)}));return new Response('Page temporarily unavailable. Please try again.',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8','Cache-Control':'no-store'}})}
}};
