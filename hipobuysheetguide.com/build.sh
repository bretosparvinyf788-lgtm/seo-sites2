#!/bin/sh
set -eu
python3 validate_faq_locales.py
python3 build.py
python3 apply_media_repairs.py
python3 validate-production.py
