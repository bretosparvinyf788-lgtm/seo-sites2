# LitBuy Finds Book

The site is built and hosted on Cloudflare Pages from the `main` branch. The
build root is this directory and the output is `dist`.

Run `node build.mjs` with Node.js and tar with XZ support. It verifies the archive,
restores the site and product catalogue, and applies production-domain settings.
The release contains the catalogue generator, photo index builder, and gallery
data alongside the generated site. The English sitemap is `/sitemap.xml`. The `/sitemap-languages.xml` index lists
24 language-specific maps. Translated pages use the `lang` query parameter.

Production URL: https://litbuyfindsbook.com/
