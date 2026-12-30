# lovegobuyfindsbook.com

Complete static LoveGoBuy Finds Book website: 6,666 products, 24 languages, 45 detailed FAQ entries per language, desktop and mobile buying guides.

Cloudflare Pages uses this directory as its root, runs `bash build.sh`, and publishes `dist`. The production branch is `main`. All deployable assets are checked in; the build needs Python 3 and Node, with no dependency installation.

GA4 `G-8R1MQ11LCN` runs only on the custom domain. Open any page with `?qa=1` to exclude the current tab's tests from analytics; the setting persists through navigation in the tab. `?qa=0` clears it. Preview domains never send analytics.

`dist/guide/verified/sources.json` records verified tutorial image sources. Mobile guide steps 6, 11 and 12 still lack verified matching official screenshots and retain a translated notice rather than a substitute image.

Run `bash build.sh`, `node verify_site_functions.cjs`, and `node verify_catalog_cache.cjs` to validate the production output and core link/search behavior.

The build prerenders the existing page layouts into all 6,681 public HTML pages, including product names, prices, photographs, FAQ content and navigation. Language and currency controls continue to initialize in the browser. This also gives crawlers meaningful content and an H1 before JavaScript runs.

`python3 submit-indexnow.py` validates and counts all 24 language sitemaps without transmitting anything. To notify IndexNow of the new or updated public URLs, run it with `--submit --state /private/path/receipt.json` after deployment. It batches at 8,000 URLs, resumes accepted batches and stops on errors. Keep submission receipts outside this repository. Submission does not guarantee indexing.
