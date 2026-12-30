/* Record only public-domain visits. QA and preview visits stay excluded. */
(() => {
  'use strict';
  if (!['lovegobuyfindsbook.com', 'www.lovegobuyfindsbook.com'].includes(location.hostname)) return;
  const params = new URLSearchParams(location.search);
  let testing = params.get('qa') === '1';
  try {
    if (params.get('qa') === '1') sessionStorage.setItem('lgb-qa', '1');
    if (params.get('qa') === '0') sessionStorage.removeItem('lgb-qa');
    testing = testing || sessionStorage.getItem('lgb-qa') === '1';
  } catch {}
  if (testing) return;
  const measurementId = 'G-8R1MQ11LCN';
  window.dataLayer = window.dataLayer || [];
  window.gtag = function () { window.dataLayer.push(arguments); };
  window.gtag('js', new Date());
  window.gtag('config', measurementId);
  const tag = document.createElement('script');
  tag.async = true;
  tag.src = 'https://www.googletagmanager.com/gtag/js?id=' + measurementId;
  document.head.append(tag);
  document.addEventListener('click', e => {
    const link = e.target.closest('a[href]');
    if (!link) return;
    let url;
    try { url = new URL(link.href); } catch { return; }
    if (url.hostname !== 'www.lovegobuy.com' && url.hostname !== 'lovegobuy.com') return;
    const product = url.pathname === '/product';
    window.gtag('event', product ? 'purchase_link_click' : 'registration_link_click', {
      item_id: product ? url.searchParams.get('id') : undefined,
      link_url: url.href,
      transport_type: 'beacon'
    });
  });
})();
