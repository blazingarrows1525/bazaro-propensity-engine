#!/usr/bin/env bash
# Loop 8 (visual QA): side-by-side pairs of two screenshot sets, matched by file name.
#
#   bash scripts/frontend/visual_compare.sh baseline loop8/final
#
# A and B are folders under docs/frontend/visual-upgrade/screenshots. Writes
# docs/frontend/visual-upgrade/screenshots/loop8/compare/<A>-vs-<B>/, named by each set's last path
# part: one image per shared file name, index.html, and unmatched.txt (names found in one set only).
# Runs in the web-e2e image; the app stack is not needed.
set -u
cd "$(dirname "$0")/../.."
export MSYS_NO_PATHCONV=1 # Git Bash on Windows: pass container paths through untouched

ROOT=docs/frontend/visual-upgrade/screenshots
A="${1:-}"
B="${2:-}"
for s in "$A" "$B"; do
  case "$s" in
    "" | /* | *..* | *[!a-zA-Z0-9/_-]*) echo "visual-compare: give two set folders under $ROOT, e.g. baseline loop8/final" >&2; exit 2 ;;
  esac
  [ -d "$ROOT/$s" ] || { echo "visual-compare: $ROOT/$s is not a folder" >&2; exit 2; }
done
NAME="$(basename "$A")-vs-$(basename "$B")"
OUT="$ROOT/loop8/compare/$NAME"
[ -e "$OUT" ] && { echo "visual-compare: $OUT already exists; remove it to compare again" >&2; exit 2; }
mkdir -p "$OUT"
hostpath() { (cd "$1" && { pwd -W 2>/dev/null || pwd; }); } # Docker Desktop wants C:/… on Windows

echo "+ playwright test -c e2e/visual/playwright.config.ts sheets.visual.ts ($A vs $B)"
docker compose --profile tools run --rm --no-deps -v "$(hostpath "$ROOT"):/e2e/visual-shots" \
  -e VISUAL_SET="/e2e/visual-shots/$A" -e VISUAL_COMPARE="/e2e/visual-shots/$B" \
  -e VISUAL_OUT="/e2e/visual-shots/loop8/compare/$NAME" -e VISUAL_REPORT="/e2e/visual-shots/loop8/compare/$NAME/run.json" \
  web-e2e npx playwright test -c e2e/visual/playwright.config.ts sheets.visual.ts
rc=$?
pairs=$(find "$OUT" -maxdepth 1 -type f \( -name '*.png' -o -name '*.jpg' \) | wc -l | tr -d ' ')
echo "visual-compare: $NAME: $pairs pairs; names in one set only:"
sed 's/^/  /' "$OUT/unmatched.txt" 2>/dev/null | grep -v "^  only in $(basename "$B"):" || true
exit $rc
