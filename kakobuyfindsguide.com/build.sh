#!/bin/sh
set -eu
cat source/site.tar.gz.part-* > /tmp/kakobuyfindsguide.tar.gz
printf '%s  %s\n' '5b04b39c9c45fbf70356c638180d056cb73c76ff73cfc0fb8e73c29532cf3003' /tmp/kakobuyfindsguide.tar.gz | sha256sum -c -
tar -xzf /tmp/kakobuyfindsguide.tar.gz
test -f dist/index.html
python3 optimize_mobile.py

python3 apply_media_repairs.py
