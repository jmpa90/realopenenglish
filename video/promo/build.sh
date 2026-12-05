#!/usr/bin/env bash
# Builds the promo videos from nothing (README.md): records the live site, renders the voice, composes the people,
# draws every frame and mixes the sound. Needs node 22, python 3.13 (3.12 works), ffmpeg with libx264, and the
# network for the site, npm, PyPI and the Kokoro files.
#   video/promo/build.sh [video ...]          (default: all five)
# Environment: PROMO_URL (address on the end cards), PROMO_SITE (site to record), WORK, OUT, PROMO_PYTHON (a Python
# that already has tools/audio/requirements.txt; otherwise a venv is made in WORK).
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
REPO="$(cd "$HERE/../.." && pwd)"
WORK="$(mkdir -p "${WORK:-$HERE/work}" && cd "${WORK:-$HERE/work}" && pwd)"
OUT="$(mkdir -p "${OUT:-$HERE/out}" && cd "${OUT:-$HERE/out}" && pwd)"
SITE="${PROMO_SITE:-$(python3 -c "import json,sys; print(json.load(open(sys.argv[1]))['site'])" "$HERE/config.json")}"
VIDEOS="${*:-reel explainer spot-familia spot-futbol spot-trabajo}"

cd "$HERE"
[ -d node_modules/playwright ] || npm ci --no-audit --no-fund
npx playwright install chromium >/dev/null

if [ -z "${PROMO_PYTHON:-}" ]; then
  if [ ! -x "$WORK/venv/bin/python" ]; then
    python3 -m venv "$WORK/venv"
    "$WORK/venv/bin/pip" install --quiet --no-deps -r "$REPO/tools/audio/requirements.txt"
  fi
  PROMO_PYTHON="$WORK/venv/bin/python"
fi
export PROMO_PYTHON

# The Kokoro files of tools/audio/pins.json (voice.py checks their SHA-256).
mkdir -p "$WORK/model"
for kind in model voices; do
  file="$(python3 -c "import json,sys; print(json.load(open(sys.argv[1]))[sys.argv[2]]['file'])" "$REPO/tools/audio/pins.json" "$kind")"
  url="$(python3 -c "import json,sys; print(json.load(open(sys.argv[1]))[sys.argv[2]]['url'])" "$REPO/tools/audio/pins.json" "$kind")"
  [ -f "$WORK/model/$file" ] || curl -sSL --fail --retry 5 -o "$WORK/model/$file" "$url"
done

echo "== the real app, from $SITE"
node capture.js "$SITE" "$WORK/app"
echo "== the people"
node peeps.js "$WORK/peeps"
if python3 -c "import json,sys; sys.exit(0 if json.load(open('config.json')).get('voiceover') else 1)"; then
  echo "== the voice"
  "$PROMO_PYTHON" voice.py --model-dir "$WORK/model" --out "$WORK/voice"
fi
for v in $VIDEOS; do
  echo "== $v"
  node render.js "$v" --work "$WORK" --out "$OUT"
done
ls -la "$OUT"
