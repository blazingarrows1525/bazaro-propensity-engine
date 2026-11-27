#!/usr/bin/env bash
# The four API fault scenarios of docs/frontend/audit/RESILIENCE_TEST_REPORT.md, against the running
# local Docker stack, each checked by the Playwright suite baked into the web-e2e image
# (e2e/resilience.spec.ts):
#
#   healthy  ->  api-down  ->  model-missing  ->  checksum-mismatch
#
# The normal API is always restored at the end, including after a failure or Ctrl-C. Needs the
# stack up (api, web) and the model bundles named in artifacts/models/MANIFEST.json (gitignored).
# Exits 0 only if every scenario ran at least one test and none failed.
#
#   bash scripts/docker/resilience.sh
set -u
cd "$(dirname "$0")/../.."
export MSYS_NO_PATHCONV=1 # Git Bash on Windows: pass container paths through untouched

DC=(docker compose -f docker-compose.yml)
MANIFEST=artifacts/models/MANIFEST.json
BAD=artifacts/resilience/MANIFEST.mismatch.json
LOG="reports/qa/logs/resilience-$(date -u +%Y%m%dT%H%M%SZ)"

say() { echo "resilience: $*"; }
# The BFF caches health for 15 s; ask it for a fresh reading, from inside the web container.
fresh() {
  "${DC[@]}" exec -T web node -e "Promise.all(['health','models'].map((p) => fetch('http://127.0.0.1:3000/api/' + p + '?fresh=1'))).catch(() => {})" >/dev/null 2>&1
}

# 1. Before touching anything: the bundles (without them no scenario means anything), and the ports
#    (a shell without the stack's port variables would move the API to another host port, where a
#    restore from the same shell could not bring it back).
. scripts/docker/preflight.sh
preflight_bundles || exit 2
preflight_ports || exit 2
# Docker Desktop turns a missing bind source into a folder: a by-hand run of the checksum override
# before this runner wrote the file leaves one here, and the scenario would then test nothing.
if [ -d "$BAD" ]; then
  say "$BAD is a folder, left by a by-hand run of docker/resilience/checksum-mismatch.yml before this runner wrote the file; remove it (rm -r $BAD) and run again"
  exit 2
fi

# 2. The mismatch manifest: the real one with every sha256 zeroed, written inside the tools image.
mkdir -p artifacts/resilience "$LOG"
"${DC[@]}" --profile tools run --rm --no-deps tests python -I -c "
import json
def zero(x):
    if isinstance(x, dict):
        return {k: ('0' * 64 if k == 'sha256' else zero(v)) for k, v in x.items()}
    return [zero(v) for v in x] if isinstance(x, list) else x
with open('$MANIFEST') as f:
    m = json.load(f)
with open('$BAD', 'w') as f:
    json.dump(zero(m), f, indent=2)
" >"$LOG/manifest.log" 2>&1 || { say "could not write $BAD (see $LOG/manifest.log)"; exit 2; }

# 3. Always put the normal API back, also on failure or Ctrl-C.
restore() {
  local rc=$?
  trap - EXIT
  say "restoring the normal API"
  if "${DC[@]}" up -d --wait --force-recreate --no-deps api >"$LOG/restore.log" 2>&1; then
    fresh
    say "API restored ($("${DC[@]}" ps api --format '{{.Status}}'))"
  else
    say "WARNING: the API did not come back healthy (see $LOG/restore.log)"
    rc=1
  fi
  exit "$rc"
}
trap restore EXIT
trap 'say "interrupted"; exit 130' INT TERM

status=0
summary=()
check() { # scenario: run the baked-in spec for it and judge the result
  local s="$1"
  fresh
  "${DC[@]}" --profile tools run --rm --no-deps -e SCENARIO="$s" web-e2e \
    npx playwright test e2e/resilience.spec.ts --reporter=line --retries=0 >"$LOG/$s.log" 2>&1
  local rc=$? passed failed
  passed=$(grep -oE '[0-9]+ passed' "$LOG/$s.log" | tail -1 | grep -oE '[0-9]+')
  failed=$(grep -oE '[0-9]+ failed' "$LOG/$s.log" | tail -1 | grep -oE '[0-9]+')
  if [ $rc -eq 0 ] && [ "${passed:-0}" -ge 1 ] && [ "${failed:-0}" -eq 0 ]; then
    summary+=("$s: PASS (${passed} passed)")
  else
    summary+=("$s: FAIL (exit $rc, ${passed:-0} passed, ${failed:-0} failed; see $LOG/$s.log)")
    status=1
  fi
  say "${summary[-1]}"
}

say "healthy";           "${DC[@]}" up -d --wait --no-deps api >>"$LOG/switch.log" 2>&1 && check healthy || { summary+=("healthy: FAIL (could not start the API)"); status=1; }
say "api-down";          "${DC[@]}" stop api >>"$LOG/switch.log" 2>&1 && check api-down || { summary+=("api-down: FAIL (could not stop the API)"); status=1; }
say "model-missing";     "${DC[@]}" -f docker/resilience/model-missing.yml up -d --wait --force-recreate --no-deps api >>"$LOG/switch.log" 2>&1 && check model-missing || { summary+=("model-missing: FAIL (could not start the API)"); status=1; }
say "checksum-mismatch"; "${DC[@]}" -f docker/resilience/checksum-mismatch.yml up -d --wait --force-recreate --no-deps api >>"$LOG/switch.log" 2>&1 && check checksum-mismatch || { summary+=("checksum-mismatch: FAIL (could not start the API)"); status=1; }

echo "resilience summary (logs: $LOG):"
printf '  %s\n' "${summary[@]}"
exit "$status"
