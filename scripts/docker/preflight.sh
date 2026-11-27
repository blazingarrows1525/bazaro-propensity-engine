# Shared checks for scripts/docker/verify.sh and scripts/docker/resilience.sh (sourced from the
# repository root). Each prints exactly what is wrong and returns 1. They run before anything is
# built, started or stopped, so a doomed run fails in seconds instead of half-way through.

# The model bundles named in the tracked manifest (gitignored; scoring and the fault scenarios mean
# nothing without them).
preflight_bundles() {
  local manifest=artifacts/models/MANIFEST.json missing=() f
  [ -f "$manifest" ] || { echo "preflight: missing $manifest"; return 1; }
  for f in $(grep -oE '"file": *"[^"]+"' "$manifest" | sed -E 's/.*"([^"]+)"$/\1/'); do
    [ -f "artifacts/models/$f" ] || missing+=("artifacts/models/$f")
  done
  [ ${#missing[@]} -eq 0 ] && return 0
  echo "preflight: model bundles missing: ${missing[*]} (train them first: docs/frontend/DEPLOYMENT_RUNBOOK.md)"
  return 1
}

# Files the stack bind-mounts. Docker Desktop turns a missing bind source into an empty folder, even
# with create_host_path: false, so they are checked here instead.
preflight_mounts() {
  local f bad=0
  for f in reports/features/target_a_features_sample.csv; do
    [ -f "$f" ] || { echo "preflight: $f is missing or not a file (docker-compose.yml binds it read-only into the dashboard)"; bad=1; }
  done
  return $bad
}

# A service recreated from this shell must keep the host port the running stack publishes; otherwise
# it would move onto a port another app may hold, and a restore from the same shell could not bring
# it back. A service that is not running cannot clash.
preflight_ports() {
  local bad=0 spec name port want var got
  for spec in "bazaro-api 8000 ${BAZARO_PORT:-8000} BAZARO_PORT" \
    "bazaro-web 3000 ${BAZARO_WEB_PORT:-3000} BAZARO_WEB_PORT" \
    "bazaro-web-public 3000 ${BAZARO_WEB_PUBLIC_PORT:-3001} BAZARO_WEB_PUBLIC_PORT" \
    "bazaro-dashboard 8501 ${BAZARO_DASHBOARD_PORT:-8501} BAZARO_DASHBOARD_PORT"; do
    read -r name port want var <<<"$spec"
    got="$(docker port "$name" "$port/tcp" 2>/dev/null | head -1 | sed 's/.*://')"
    [ -z "$got" ] && continue
    if [ "$got" != "$want" ]; then
      echo "preflight: $name publishes host port $got, but this shell would recreate it on $want; export $var=$got first"
      bad=1
    fi
  done
  return $bad
}
