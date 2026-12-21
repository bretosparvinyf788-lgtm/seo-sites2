#!/usr/bin/env bash
set -eu

bundle=$(mktemp)
trap 'rm -f "$bundle"' EXIT

cat .release/part-* > "$bundle"
printf '%s  %s\n' 'c30c2239a6c441a3e0e6ee54bb64e2d3112244e485c13458973c2dec0fb0ce76' "$bundle" | sha256sum -c -
tar -xzf "$bundle" --strip-components=1
test -f dist/index.html

# Enable the existing GA4 stream in the Cloudflare Pages release.
sed -i 's/^  analyticsEnabled: false,$/  analyticsEnabled: true,/' dist/config.js
grep -Fq "  analyticsEnabled: true," dist/config.js


node ../repair-standalone.mjs dist simple
node ../product-layout-build.mjs dist

printf "%s\n" "Product detail layout revision: 20261221u-refit-on-photo-load"
