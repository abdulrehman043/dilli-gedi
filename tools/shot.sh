#!/bin/bash
# Take screenshots of the running game with headless Google Chrome (no install needed).
#
#   tools/shot.sh <name> [params] [desktop|phone|phone-land|all]
#
#   name     output file prefix: shots/<name>-<view>.png
#   params   extra URL params for js/99-dev.js, e.g. "x=120&z=-40&h=1.57&tod=18&hud=0"
#   view     desktop (1280x800), phone (390x844 portrait), phone-land (844x390), or all (default)
#
# Examples:
#   tools/shot.sh start                          # spawn point, all three views
#   tools/shot.sh cp-noon "x=0&z=-150&tod=12&hud=0" desktop
#
# Then LOOK at the PNGs with the Read tool. Screenshots use software rendering, so they are slower and
# a little plainer than a real GPU, but layout, colours, geometry and HUD are accurate.
set -euo pipefail
cd "$(dirname "$0")/.."
NAME="${1:-shot}"; PARAMS="${2:-}"; VIEW="${3:-all}"
CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
[ -x "$CHROME" ] || CHROME="$(command -v google-chrome || command -v chromium || true)"
[ -n "$CHROME" ] || { echo "Google Chrome not found"; exit 1; }
mkdir -p shots
URL_BASE="file://$(pwd)/index.html?shot=1${PARAMS:+&$PARAMS}"

take() {   # view width height extra-params
  local out="shots/${NAME}-$1.png"
  "$CHROME" --headless=new --disable-gpu-sandbox --use-angle=swiftshader --enable-unsafe-swiftshader \
    --hide-scrollbars --mute-audio --allow-file-access-from-files --autoplay-policy=no-user-gesture-required \
    --window-size="$2,$3" --virtual-time-budget=9000 --screenshot="$(pwd)/$out" "${URL_BASE}$4" >/dev/null 2>&1 || true
  if [ -s "$out" ]; then echo "saved $out"; else echo "FAILED $out"; fi
}
case "$VIEW" in
  desktop)    take desktop 1280 800 "" ;;
  phone)      take phone 390 844 "&touch=1" ;;
  phone-land) take phone-land 844 390 "&touch=1" ;;
  all)        take desktop 1280 800 ""; take phone 390 844 "&touch=1"; take phone-land 844 390 "&touch=1" ;;
  *) echo "unknown view: $VIEW"; exit 1 ;;
esac
