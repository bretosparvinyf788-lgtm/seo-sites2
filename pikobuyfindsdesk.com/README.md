# PikoBuy Finds Desk

Static product-discovery website for pikobuyfindsdesk.com. Build with `python build.py`, then validate with `python validate.py`. Publish `dist/` as the static output. Site identity and private preview are managed in `.openai/hosting.json`; preserve that ID.

The current user-supplied registration code is KPNJVF; purchase links use 63YVRA. Both preserve inviteUserId=1109716 and the encoded original Weidian item URL. Analytics G-82BZ4Y0PC4 is recorded in site-config.json and remains disabled during preview and QA.

The recovered catalogue snapshot has 4,771 unique products across all ten categories. Image review remains incomplete. Approved images use a shared existing asset origin, with original carousel, SKU/style and historical QC roles kept separate. Exact current coverage and checks are recorded in validation.json and browser-validation.json. The guide includes clear missing-capture notes. A private preview is not a final custom-domain, Cloudflare Pages, GitHub, GSC or Bing release.


December2 catalogue/photo recovery:99current main catalogue pages,4908records/4902unique products,131new verified item IDs. All available original carousel,SKU andQC references now display while content review continues. Known holds and identity exclusions remain hidden. Source evidence and review decisions are compressed under source-data/; sync_catalog.py rebuilds reproducibly without network access.All131new marketplace galleries captured;0pending after the platform verification cleared automatically. QC:3source records have none,5are entirely held for known problems. Image-search vectors currently cover4771products, with131new vectors pending.
