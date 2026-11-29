#!/usr/bin/env bash
# The official verification run (the brief's LOOP 8: "All official running and verification must use
# Docker"). It builds every image from the commit under test, refuses any image that was not built from
# it, starts the stack and runs every suite with its real exit code:
#
#   web-tests (lint, strict types, Vitest)  tests (pytest)  web-e2e (Playwright + axe, retries off)
#   resilience (four API fault scenarios)   audit (no data, models or secrets in any image)
#   lighthouse (lab, only with --lighthouse)
#
#   bash scripts/docker/verify.sh                # full run; logs in reports/verification/<UTC time>/
#   bash scripts/docker/verify.sh --lighthouse   # also the Lighthouse lab runs (3 per page)
#   bash scripts/docker/verify.sh --check-only   # only: was every image built from this commit?
#
# Every image carries the commit it was built from (label org.opencontainers.image.revision, set
# from BAZARO_REVISION by docker-compose.yml). Uncommitted or untracked changes in a build context
# mark the revision "-dirty"; an official run should come from a clean tree. Set BAZARO_PORT,
# BAZARO_WEB_PORT, BAZARO_WEB_PUBLIC_PORT and BAZARO_DASHBOARD_PORT if 8000, 3000, 3001 or 8501
# are taken.
set -u
cd "$(dirname "$0")/../.."
export MSYS_NO_PATHCONV=1 # Git Bash on Windows: pass container paths through untouched

CHECK_ONLY=0 LIGHTHOUSE=0
for a in "$@"; do
  case "$a" in
    --check-only) CHECK_ONLY=1 ;;
    --lighthouse) LIGHTHOUSE=1 ;;
    *) echo "verify: unknown option $a" >&2; exit 2 ;;
  esac
done

DC=(docker compose --profile tools --profile public-preview)
BUILD=(api dashboard pipeline web web-public web-tests web-e2e) # `tests` shares the pipeline image
IMAGES=(bazaro-api:1.0 bazaro-dashboard:1.0 bazaro-pipeline:1.0 bazaro-web:1.0 bazaro-web-public:1.0 bazaro-web-test:1.0 bazaro-web-e2e:1.0)
LABEL=org.opencontainers.image.revision
# What a run depends on: what the images are built from (the web app; from the repository root
# everything the Dockerfiles copy; the build definitions), plus the tests the tools image runs from
# the mounted checkout and the scripts that drive the run.
TREE=(apps/web src .streamlit reports/evaluation reports/synthetic requirements-api.txt requirements-dashboard.txt
  requirements-pipeline.txt Dockerfile Dockerfile.dashboard Dockerfile.pipeline Dockerfile.web .dockerignore docker-compose.yml
  tests scripts docker)

head_rev="$(git rev-parse HEAD)" || { echo "verify: not a git checkout" >&2; exit 2; }
if [ -n "${BAZARO_REVISION:-}" ] && [ "$BAZARO_REVISION" != "$head_rev" ]; then
  echo "verify: WARNING checking against BAZARO_REVISION=$BAZARO_REVISION, not HEAD ($head_rev)"
else
  BAZARO_REVISION="$head_rev"
  if [ -n "$(git status --porcelain --untracked-files=all -- "${TREE[@]}")" ]; then
    # one id per dirty state, so images built from another set of uncommitted changes are refused
    dirty_id="$({
      git diff HEAD --binary -- "${TREE[@]}"
      git ls-files -o --exclude-standard -z -- "${TREE[@]}" | xargs -0 -r -I{} sh -c 'printf "%s\n" "$1"; cat "$1"' _ {}
    } | git hash-object --stdin | cut -c1-12)"
    BAZARO_REVISION="$head_rev-dirty-$dirty_id"
    echo "verify: WARNING uncommitted changes; images are labelled $BAZARO_REVISION (an official run comes from a clean tree)"
  fi
fi
export BAZARO_REVISION

# Is every image built from BAZARO_REVISION?
check_images() {
  local bad=0 img got
  for img in "${IMAGES[@]}"; do
    got="$(docker image inspect "$img" --format "{{ index .Config.Labels \"$LABEL\" }}" 2>/dev/null)" || got="(image missing)"
    case "$got" in "" | "<no value>") got="(no revision label)" ;; esac
    if [ "$got" = "$BAZARO_REVISION" ]; then
      echo "  $img: built from $got"
    else
      echo "  $img: NOT built from $BAZARO_REVISION (it says: $got)"
      bad=1
    fi
  done
  return $bad
}

if [ $CHECK_ONLY -eq 1 ]; then
  echo "verify: images against $BAZARO_REVISION"
  check_images && echo "verify: every image is built from $BAZARO_REVISION" && exit 0
  echo "verify: FAIL, rebuild with scripts/docker/verify.sh"
  exit 1
fi

# Before building anything: what the run needs, named exactly (scripts/docker/preflight.sh).
. scripts/docker/preflight.sh
pre=0
preflight_bundles || pre=1
preflight_mounts || pre=1
preflight_ports || pre=1
[ $pre -ne 0 ] && { echo "verify: FAIL (preflight; nothing was built, started or stopped)"; exit 2; }

LOG="reports/verification/$(date -u +%Y%m%dT%H%M%SZ)"
mkdir -p "$LOG"
hostpath() { (cd "$1" && { pwd -W 2>/dev/null || pwd; }); } # Docker Desktop wants C:/… on Windows
rows=()
status=0
record() { # step exit detail
  local mark=PASS
  [ "$2" -ne 0 ] && mark=FAIL && status=1
  rows+=("$(printf '%-11s %-4s %s' "$1" "$mark" "$3")")
  echo "verify: $1 $mark (exit $2) $3"
}
last() { sed 's/\x1b\[[0-9;]*m//g' "$1" 2>/dev/null | grep -aoE "$2" | tail -1; } # log pattern (colour codes stripped)

echo "verify: revision $BAZARO_REVISION, logs in $LOG"

# Build, retrying only network failures (Docker Hub and npm lookups fail now and then).
for i in 1 2 3; do
  "${DC[@]}" build "${BUILD[@]}" >"$LOG/build.log" 2>&1
  rc=$?
  [ $rc -eq 0 ] && break
  grep -qiE "no such host|i/o timeout|TLS handshake timeout|connection reset|temporary failure in name resolution|failed to do request" "$LOG/build.log" || break
  echo "verify: build hit a network error (attempt $i), retrying in 30 s"
  sleep 30
done
scan="$(last "$LOG/build.log" 'scan-public-build: OK[^"]*found')"
# A failing scan fails `npm run build:public`, so a cached public build layer is one whose scan passed.
[ -z "$scan" ] && [ $rc -eq 0 ] && scan="public build from cache (its fail-closed scan passed when that layer was built)"
record build $rc "$scan"
[ $rc -ne 0 ] && { printf '%s\n' "${rows[@]}"; echo "verify: FAIL (build, see $LOG/build.log)"; exit 1; }

check_images >"$LOG/images.log" 2>&1
rc=$?
record images $rc "$(grep -c 'built from' "$LOG/images.log") of ${#IMAGES[@]} built from $BAZARO_REVISION"
[ $rc -ne 0 ] && { cat "$LOG/images.log"; printf '%s\n' "${rows[@]}"; exit 1; }

"${DC[@]}" up -d --wait --force-recreate api dashboard web web-public >"$LOG/up.log" 2>&1
rc=$?
record stack $rc "api, dashboard, web, web-public healthy"
[ $rc -ne 0 ] && { printf '%s\n' "${rows[@]}"; echo "verify: FAIL (stack, see $LOG/up.log)"; exit 1; }

"${DC[@]}" run --rm web-tests >"$LOG/web-tests.log" 2>&1
record web-tests $? "$(last "$LOG/web-tests.log" 'Tests +[0-9]+ (passed|failed)[^)]*\)')"

"${DC[@]}" run --rm tests >"$LOG/pytest.log" 2>&1
record pytest $? "$(last "$LOG/pytest.log" '[0-9]+ (passed|failed).*in [0-9.]+s')"

"${DC[@]}" run --rm web-e2e npx playwright test --reporter=line --retries=0 >"$LOG/e2e.log" 2>&1
rc=$?
record e2e $rc "$(grep -aoE '^ +[0-9]+ (passed|failed|flaky|skipped)' "$LOG/e2e.log" | tr -s ' ' | tr '\n' ' ')"

bash scripts/docker/resilience.sh >"$LOG/resilience.log" 2>&1
record resilience $? "$(grep -aoE '^  [a-z-]+: (PASS|FAIL)' "$LOG/resilience.log" | tr -s ' ' | tr '\n' ' ')"

bash scripts/docker/audit_selftest.sh >"$LOG/audit-selftest.log" 2>&1
record audit-test $? "$(grep -c 'nothing else' "$LOG/audit-selftest.log") of 2 canary images give exactly their planted findings"

bash scripts/docker/audit_images.sh >"$LOG/audit.log" 2>&1
record audit $? "$(last "$LOG/audit.log" 'audit: .*')"

if [ $LIGHTHOUSE -eq 1 ]; then
  mkdir -p "$LOG/lighthouse"
  "${DC[@]}" run --rm --no-deps -v "$(hostpath scripts/frontend):/scripts" -v "$(hostpath "$LOG/lighthouse"):/out" \
    --entrypoint bash web-e2e /scripts/lighthouse.sh >"$LOG/lighthouse.log" 2>&1
  record lighthouse $? "$(last "$LOG/lighthouse.log" 'lighthouse: .*')"
fi

echo
echo "verify: $BAZARO_REVISION"
printf '  %s\n' "${rows[@]}"
[ $status -eq 0 ] && echo "verify: PASS" || echo "verify: FAIL (logs in $LOG)"
exit $status
