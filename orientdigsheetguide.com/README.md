# orientdigsheetguide.com

OrientDig SheetGuide V26. Full static production release stored losslessly in archive/ segments. Run `bash build.sh` to verify SHA-256 and extract all original production files into public/.

Cloudflare Pages: repo seo-sites2, main, root orientdigsheetguide.com, framework None, build command `bash build.sh`, output `public`.

GA4: G-ML7FY9P7T4. Sitemap: https://orientdigsheetguide.com/sitemap.xml; 24 language maps.

## Product localization repair, 2026-12-29

`localize_products.py` connects existing product translations to cards, detail headings, image descriptions and search. Its compressed dictionary contains 4,115 exact English name keys in 23 locales for 5,473 catalog records. Values reuse existing dictionaries from Sugargoo, USFans, Kakobuy, Hipobuy, LoveGoBuy and LitBuy, matched by exact source name. Some source dictionary values remain English; this change does not claim to replace or editorially review those translations. Catalog IDs, photo arrays, prices, referral URLs and Analytics settings are unchanged.

Only the active language dictionary loads; later language selections are guarded against earlier request completion. Canonical URLs follow the selected language. Run `node check_product_names.mjs` after the build for all-record translation and localized/English/ID search coverage. Browser checks covered all 24 locale selections on item 7896594713 and Chinese-name search returning that item.
