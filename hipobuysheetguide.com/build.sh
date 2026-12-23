#!/bin/sh
set -eu
python3 build.py
python3 validate-production.py
