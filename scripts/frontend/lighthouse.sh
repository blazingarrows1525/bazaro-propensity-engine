#!/usr/bin/env bash
# Lighthouse lab runs for the Signal Studio audit (Loop 6). Runs inside the web-e2e image on the
# compose network, against the production containers. Same Lighthouse version and presets as the
# 2026-11-26 audit (docs/frontend/audit/PERFORMANCE_AUDIT.md). Lab data only; raw JSON is gitignored.
#
#   docker run --rm --network propelinternmain_default \
#     -v "$PWD/scripts/frontend:/scripts" -v "$PWD/reports/frontend:/out" \
#     bazaro-web-e2e:1.0 bash /scripts/lighthouse.sh
set -u
export CHROME_PATH="$(ls -d /ms-playwright/chromium-*/chrome-linux*/chrome | head -1)"
LH="npx -y lighthouse@13.6.0"
RUNS="${RUNS:-3}"
FLAGS="--headless=new --no-sandbox"
run() { # name url form
  local name="$1" url="$2" form="$3" preset=""
  [ "$form" = desktop ] && preset="--preset=desktop"
  for i in $(seq 1 "$RUNS"); do
    $LH "$url" $preset --quiet --chrome-flags="$FLAGS" --output=json \
      --output-path="/out/lighthouse-$name-$form-$i.json" || echo "FAILED $name $form $i"
  done
}
L=http://web:3000
P=http://web-public:3000
run landing "$L/" desktop
for page in "landing:/" "overview:/app/overview" "target-a:/app/target-a" "planner:/app/campaign-planner" "target-b:/app/target-b" "scoring:/app/scoring"; do
  run "${page%%:*}" "$L${page#*:}" mobile
done
run public-landing "$P/" mobile
run public-overview "$P/app/overview" mobile
echo done
