#!/usr/bin/env bash
set -euo pipefail
bundle=$(mktemp)
trap 'rm -f "$bundle"' EXIT
cat .release/part-* > "$bundle"
printf '%s  %s\n' 'cbddae5c4d230e65fc4d3af424a12e044d6077f4b4c104336ebc820831b7c5ac' "$bundle" | sha256sum -c -
tar -xzf "$bundle"
test -f dist/index.html
test -f dist/sitemap.xml
printf 'LoveGoBuy SheetGuide release verified\n'

python3 apply_media_repairs.py
