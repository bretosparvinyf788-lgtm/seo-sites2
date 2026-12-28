# sugargoofindsbook.com

Run `bash build.sh` in this directory to reconstruct source and generate the static `dist/` site. The archive is the release from Sites source commit `ffe5ffad842346d8b649d298478df965fc77af40` and contains the product catalog, image assets and site source.

The post-build locale patch honors explicit language URLs before saved preferences, preserves language across navigation and search, and loads only the active locale. All 23 translated locales include the catalog's 4,116 distinct product names and the reviewed interface, FAQ and guide text keys. Build-time translation uses the checked-in dictionaries without external requests. The root sitemap indexes 24 complete language maps. Existing currency preferences and production-only Analytics are preserved.

Validation: `node checks/locale-routing.test.mjs` after the build.
