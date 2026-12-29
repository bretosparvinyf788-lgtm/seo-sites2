#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
archive=$(mktemp)
trap 'rm -f "$archive"' EXIT
cat release/part-* > "$archive"
printf '%s  %s\n' 'a3026f0d60036eb2b5d4726e49df9eb5d6b95002465054322fb2baefdf685f82' "$archive" | sha256sum -c -
tar --exclude=template.html -xzf "$archive"
python3 build.py
cp 404.html dist/404.html


node ../repair-standalone.mjs dist sugar
node ../product-layout-build.mjs dist

printf "%s\n" "Product detail layout revision: 20261222b-qc-title"
python3 optimize.py

python3 apply_media_repairs.py
