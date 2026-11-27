#!/usr/bin/env bash
# Loop 8 (visual QA): a named screenshot set of the running Docker stack, comparable by file name with
# the Loop 0 baseline in docs/frontend/visual-upgrade/screenshots/baseline. It only reads pages, apart
# from one real score request on the local scoring page.
#
#   bash scripts/frontend/visual_capture.sh <set>                    # e.g. pre, final
#   bash scripts/frontend/visual_capture.sh <set> --grep "hero"      # only the captures whose title matches
#
# Writes docs/frontend/visual-upgrade/screenshots/loop8/<set>/: the screenshots, probe.json (layout,
# focus and contrast measurements), sheets/ (contact sheets) and the two Playwright run reports. A set
# is never overwritten, and every image must be built from this checkout (scripts/docker/verify.sh).
set -u
cd "$(dirname "$0")/../.."
export MSYS_NO_PATHCONV=1 # Git Bash on Windows: pass container paths through untouched

SET="${1:-}"
[ $# -gt 0 ] && shift
GREP=()
while [ $# -gt 0 ]; do
  case "$1" in
    --grep)
      [ $# -ge 2 ] || { echo "visual-capture: --grep needs a pattern" >&2; exit 2; }
      GREP=(--grep "$2")
      shift 2
      ;;
    *) echo "visual-capture: unknown option $1" >&2; exit 2 ;;
  esac
done
case "$SET" in
  "" | -* | *[!a-z0-9-]*) echo "visual-capture: name the set with lowercase letters, digits and dashes, e.g. pre" >&2; exit 2 ;;
esac
ROOT=docs/frontend/visual-upgrade/screenshots
OUT="$ROOT/loop8/$SET"
[ -e "$OUT" ] && { echo "visual-capture: $OUT already exists; sets are never overwritten, choose a new name" >&2; exit 2; }

bash scripts/docker/verify.sh --check-only || { echo "visual-capture: FAIL, build the images from this checkout first: bash scripts/docker/verify.sh" >&2; exit 1; }
. scripts/docker/preflight.sh
pre=0
preflight_bundles || pre=1
preflight_ports || pre=1
[ $pre -ne 0 ] && { echo "visual-capture: FAIL (preflight; nothing was started or captured)" >&2; exit 2; }

DC=(docker compose --profile tools --profile public-preview)
echo "+ ${DC[*]} up -d --wait api web web-public"
"${DC[@]}" up -d --wait api web web-public || { echo "visual-capture: FAIL, the stack did not become healthy" >&2; exit 1; }
REV="$(docker image inspect bazaro-web:1.0 --format '{{ index .Config.Labels "org.opencontainers.image.revision" }}')"
mkdir -p "$OUT"
hostpath() { (cd "$1" && { pwd -W 2>/dev/null || pwd; }); } # Docker Desktop wants C:/… on Windows
SHOTS="$(hostpath "$ROOT")"
IN="/e2e/visual-shots/loop8/$SET"

run() { # report name, then Playwright arguments
  local report="$1"
  shift
  echo "+ playwright test -c e2e/visual/playwright.config.ts $*"
  "${DC[@]}" run --rm --no-deps -v "$SHOTS:/e2e/visual-shots" -e VISUAL_OUT="$IN" -e VISUAL_SET="$IN" \
    -e VISUAL_REVISION="$REV" -e VISUAL_REPORT="$IN/$report.json" \
    web-e2e npx playwright test -c e2e/visual/playwright.config.ts "$@"
}
run capture-run capture "${GREP[@]}"
rc_capture=$?
run sheets-run sheets.visual.ts
rc_sheets=$?

unexpected() { grep -ao '"unexpected": *[0-9]*' "$1" 2>/dev/null | tail -1 | grep -o '[0-9]*$' || echo 1; } # 1 when the report is missing
failed=$(( $(unexpected "$OUT/capture-run.json") + $(unexpected "$OUT/sheets-run.json") ))
files=$(find "$OUT" -type f | wc -l | tr -d ' ')
echo "visual-capture: $SET: $files files, $failed failed (images built from $REV)"
[ $rc_capture -eq 0 ] && [ $rc_sheets -eq 0 ] && [ "$failed" -eq 0 ]
