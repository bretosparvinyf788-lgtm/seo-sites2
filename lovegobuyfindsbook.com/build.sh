#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
python3 prepare-production.py
node prerender.cjs
node --check dist/app.js
node --check dist/analytics.js
python3 verify-production.py
