#!/usr/bin/env bash
# Lighthouse lab runs for the Signal Studio audit (Loop 6). Runs inside the web-e2e image on the
# compose network, against the production containers. Same Lighthouse version and presets as the
# 2026-11-26 audit (docs/frontend/audit/PERFORMANCE_AUDIT.md). Lab data only; raw JSON is gitignored.
#
#   docker run --rm --network propelinternmain_default \
#     -v "$PWD/scripts/frontend:/scripts" -v "$PWD/reports/frontend:/out" \
#     bazaro-web-e2e:1.0 bash /scripts/lighthouse.sh
#
# scripts/docker/verify.sh --lighthouse runs it with an output folder of its own.
#
# A run counts as failed when Lighthouse exits non-zero or its report records a runtime error (it
# still writes a report for a page it could not load); a failed run leaves no file. Numbered reports
# from earlier runs are cleared first, so nothing stale can be summarised (the unnumbered 2026-11-26
# baseline files stay). Exits 1 if any run failed.
set -u
export CHROME_PATH="$(ls -d /ms-playwright/chromium-*/chrome-linux*/chrome | head -1)"
LH="npx -y lighthouse@13.6.0"
RUNS="${RUNS:-3}"
FLAGS="--headless=new --no-sandbox"
OUT=/out
rm -f "$OUT"/lighthouse-*-mobile-[0-9]*.json "$OUT"/lighthouse-*-desktop-[0-9]*.json
total=0
failed=0
# a usable report: no runtime error, and a performance score
usable() {
  node -e 'const r = JSON.parse(require("fs").readFileSync(process.argv[1], "utf8"));
    process.exit(!r.runtimeError && typeof r.categories?.performance?.score === "number" ? 0 : 1)' "$1" 2>/dev/null
}
run() { # name url form
  local name="$1" url="$2" form="$3" preset="" i f
  [ "$form" = desktop ] && preset="--preset=desktop"
  for i in $(seq 1 "$RUNS"); do
    f="$OUT/lighthouse-$name-$form-$i.json"
    total=$((total + 1))
    if $LH "$url" $preset --quiet --chrome-flags="$FLAGS" --output=json --output-path="$f" && usable "$f"; then
      continue
    fi
    echo "FAILED $name $form $i"
    rm -f "$f"
    failed=$((failed + 1))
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
# when the kept reports were taken
node -e 'const fs = require("fs"), d = process.argv[1];
  const t = fs.readdirSync(d).filter((f) => /^lighthouse-.+-(mobile|desktop)-\d+\.json$/.test(f))
    .map((f) => JSON.parse(fs.readFileSync(d + "/" + f, "utf8")).fetchTime).sort();
  console.log(t.length ? `lighthouse: ${t.length} report(s), fetchTime ${t[0]} .. ${t[t.length - 1]}` : "lighthouse: no reports kept");' "$OUT"
echo "lighthouse: $total run(s), $((total - failed)) usable, $failed failed"
[ "$failed" -eq 0 ]
