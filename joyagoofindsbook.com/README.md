# joyagoofindsbook.com

Joyagoo Finds Book production website. Cloudflare Pages builds this directory with `python3 build.py` and publishes `dist`.

- 6,311 product records and corresponding galleries.
- 24 language packs, 10 homepage FAQs, 40 standalone FAQs and 10 guide steps per language.
- Crawlable language and product URLs, server-rendered page content, canonical/hreflang metadata and 24 language sitemaps.
- Mobile navigation includes compact, internally scrollable language and currency menus.
- GA4 G-0K7LC287R7 is enabled on the formal domain only, following the owner’s explicit launch instruction. All Pages previews, the private Site and explicit `?qa=1` functional-test visits remain excluded.

`source/` contains readable frontend code and translations. The four `data/catalog.part*` binary files form one gzip tar archive containing the complete source catalog and galleries; `build.py` restores it without network access. No account credentials are included.

Use `node test-worker.mjs` after building to verify all 24 server-rendered language variants and missing-page handling. The initial build uses only Python's standard library and the Pages Node runtime.
