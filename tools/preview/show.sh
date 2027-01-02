#!/bin/sh
# Picture of a piece of the map: show.sh out.png x,y,wide,high,zoom WIDTHxHEIGHT (16 px per tile, times the zoom)
set -e
cd "$(dirname "$0")/../.."
case "$1" in /*) ;; *) echo "The output must be an absolute path" >&2; exit 1 ;; esac
# The dev server of this project that is already running, or else one of our own (Vite allows only one per project)
ports="5173 5199"; own=5199
# A worktree draws its own files, so it has its own server, on a port of its own
if [ "$(git rev-parse --git-dir)" != "$(git rev-parse --git-common-dir)" ]; then own=$((5200 + $(pwd | cksum | cut -d' ' -f1) % 700)); ports=$own; echo "server on port $own"; fi
find_server() {
  for port in $ports; do
    if curl -s "http://localhost:$port/tools/preview/area.html" | grep -q "Draws a piece of the map"; then return 0; fi
  done
  return 1
}
if ! find_server; then
  nohup npx vite --port $own --strictPort >/dev/null 2>&1 &
  for _ in 1 2 3 4 5 6 7 8 9 10; do if find_server; then break; fi; sleep 1; done
fi
rm -f "$1"
bin=$(ls -d "$HOME"/Library/Caches/ms-playwright/chromium_headless_shell-*/*/chrome-headless-shell | tail -1)
"$bin" --no-sandbox --window-size="$(echo "$3" | tr x ,)" --virtual-time-budget=9000 --screenshot="$1" "http://localhost:$port/tools/preview/area.html#$2" >/dev/null 2>&1 || true # it may complain even when the picture is right
ls -l "$1" | awk '{print $5, "bytes"}'
