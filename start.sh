#!/bin/bash
# Mac and Linux: sets everything up the first time, then starts the app.
cd "$(dirname "$0")" || exit 1
PY=""
for p in python3 python3.14 python3.13 python3.12 python3.11 python3.10 python3.9; do
  if command -v "$p" >/dev/null && "$p" -c 'import sys; sys.exit(sys.version_info < (3, 9))' 2>/dev/null; then PY=$p; break; fi
done
if [ -z "$PY" ]; then echo "Python 3.9 or newer is needed. Install it from https://www.python.org/downloads/ and run this again."; exit 1; fi
[ -x .venv/bin/python ] || "$PY" -m venv .venv || exit 1
.venv/bin/python -m pip install --quiet --disable-pip-version-check -r requirements.txt || exit 1
exec .venv/bin/python app.py
