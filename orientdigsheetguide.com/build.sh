#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
cat archive/part-* > site.tar.gz
printf '%s  %s\n' '56785e92b952c4d404cbbeef1a707c9d5fb3e28e270eede89ebec0f8d50b49ff' site.tar.gz | sha256sum -c -
tar -xzf site.tar.gz
rm site.tar.gz
test -f public/index.html
test -f public/sitemap.xml
python3 orient-sync.py
python3 localize_products.py

node ../product-layout-build.mjs public

printf "%s\n" "Product clean layout revision 20261222b-qc-title"

python3 apply_media_repairs.py
