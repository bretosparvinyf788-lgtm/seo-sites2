# LitBuy Finds Book

The site is built and hosted on Cloudflare Pages from the `main` branch. The
build root is this directory and the output is `dist`.

Run `node build.mjs` with Node.js and tar with XZ support. It verifies the archive,
restores the site and product catalogue, and applies production-domain settings.
The release contains the catalogue generator, photo index builder, and gallery
data alongside the generated site. The submitted sitemap is `/sitemap.xml`.

Production URL: https://litbuyfindsbook.com/
