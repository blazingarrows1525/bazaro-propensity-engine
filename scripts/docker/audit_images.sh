#!/usr/bin/env bash
# Image audit (Loop 7, brief LOOP 8 and §13): no licensed rows, raw data, model bundles or secrets in
# any Bazaro image, and nothing private in what the web images send to a browser.
#
# For each image it reads the final filesystem (as root, with no network), the image config and the
# build history. It prints one line per finding, "image: rule: where", and exits 1 if there is any.
# An image that does not exist is a finding too: the audit never skips silently.
#
#   bash scripts/docker/audit_images.sh                  # all seven images
#   bash scripts/docker/audit_images.sh bazaro-web:1.0   # just the ones named
set -u
export MSYS_NO_PATHCONV=1 # Git Bash on Windows: pass container paths through untouched

IMAGES=("$@")
[ ${#IMAGES[@]} -eq 0 ] && IMAGES=(bazaro-api:1.0 bazaro-dashboard:1.0 bazaro-pipeline:1.0 bazaro-web:1.0 bazaro-web-public:1.0 bazaro-web-test:1.0 bazaro-web-e2e:1.0)

# Runs inside each image and prints "rule<TAB>where" per finding. OS and package directories are
# skipped (/usr, /etc, /var, /lib*, /bin, /sbin, /boot, /ms-playwright, /root/.npm, /root/.cache,
# and every node_modules, site-packages, dist-packages and __pycache__ folder); everything else on
# the image's root filesystem is read. A tool the scan needs that the image lacks is a finding.
read -r -d '' INSIDE <<'SH'
for t in find grep sed head xargs; do
  command -v "$t" >/dev/null 2>&1 || printf 'audit-error\tthe image has no %s, so it cannot be scanned\n' "$t"
done
walk() {
  find / -xdev \( -path /proc -o -path /sys -o -path /dev -o -path /usr -o -path /lib -o -path /lib32 \
    -o -path /lib64 -o -path /libx32 -o -path /bin -o -path /sbin -o -path /etc -o -path /var -o -path /boot \
    -o -path /ms-playwright -o -path /root/.npm -o -path /root/.cache -o -name node_modules \
    -o -name site-packages -o -name dist-packages -o -name __pycache__ \) -prune -o "$@" 2>/dev/null
}
tag() { while IFS= read -r l; do printf '%s\t%s\n' "$1" "$l"; done; } # printf, not sed: markers hold backslashes

walk -type f \( -name '*.joblib' -o -name '*.pkl' -o -name '*.pickle' -o -name '*.onnx' \) -print | tag model-file
walk -type f -path '*/artifacts/models/*' ! -name .gitkeep -print | tag model-dir-not-empty
walk -type f \( -name '*.parquet' -o -iregex '.*/\(transaction_data\|hh_demographic\|campaign_table\|campaign_desc\|causal_data\|coupon\|coupon_redempt\|product\)\.\(csv\|csv\.gz\|zip\|parquet\|feather\)' \) -print | tag raw-data
walk -type f \( \( -name .env -o -name '.env.*' \) ! -name .env.example -o -name '*.pem' -o -name '*.key' -o -name '*.p12' \
  -o -name kaggle.json -o -name 'id_rsa*' -o -name .git-credentials \) -print | tag secret-file
walk -type f -name .npmrc -exec grep -l _authToken {} + | tag secret-npmrc
walk -type d -name .git -print | tag git-history
# Compressed files, spreadsheets and databases: their rows cannot be read by a first-line check.
walk -type f \( -iname '*.zip' -o -iname '*.gz' -o -iname '*.tgz' -o -iname '*.tar' -o -iname '*.tar.*' -o -iname '*.bz2' \
  -o -iname '*.xz' -o -iname '*.7z' -o -iname '*.xlsx' -o -iname '*.xls' -o -iname '*.db' -o -iname '*.sqlite' \
  -o -iname '*.sqlite3' -o -iname '*.feather' -o -iname '*.h5' -o -iname '*.hdf5' -o -iname '*.npz' \) -print | tag archive-or-database
# Row-level customer data under any name and any size: the first line of the first 4 KiB, without a
# byte-order mark, is a delimited header naming a row key (dunnhumby household_key, X5 client_id,
# UCI CustomerID / customer_id), or a JSON record holding one.
TAB="$(printf '\t')"
BOM="$(printf '\357\273\277')"
KEY='(household_key|customer[ _]?id|client_id)'
HEADER="(^|[,;${TAB}|])\"?${KEY}\"?([,;${TAB}|]|\$)"
JSONROW="\"${KEY}\"[[:space:]]*:[[:space:]]*\"?[0-9A-Za-z]"
command -v head >/dev/null 2>&1 && walk -type f -print | while IFS= read -r f; do # no head: reported above
  l="$(head -c 4096 "$f" 2>/dev/null | head -n 1 | tr -d '\r')"
  l="${l#"$BOM"}"
  case "$l" in *[Hh][Oo][Uu][Ss][Ee][Hh][Oo][Ll][Dd]_[Kk][Ee][Yy]* | *[Cc][Uu][Ss][Tt][Oo][Mm][Ee][Rr]* | *[Cc][Ll][Ii][Ee][Nn][Tt]_[Ii][Dd]*) ;; *) continue ;; esac
  printf '%s\n' "$l" | grep -qiE -e "$HEADER" -e "$JSONROW" && printf 'household-rows\t%s\n' "$f"
done

# Next.js runtime images: what a browser receives (static chunks, public files, prerendered HTML and RSC)
if [ -f /app/server.js ] && [ -d /app/.next/static ]; then
  browser() { # marker
    grep -rlF -e "$1" /app/.next/static /app/public 2>/dev/null
    find /app/.next/server -type f \( -name '*.html' -o -name '*.rsc' -o -name '*.body' -o -name '*.meta' \) -exec grep -lF -e "$1" {} + 2>/dev/null
  }
  for m in api:8000 BAZARO_API_ORIGIN BAZARO_API_ACCESS_TOKEN .joblib .parquet household_key; do browser "$m" | tag "browser-private($m)"; done
  for m in 'C:\Users' 'C:\\Users' '/Users/' '/home/'; do browser "$m" | tag "browser-host-path($m)"; done
  find /app/.next/static -type f -name '*.map' | tag source-map
fi
SH

SECRET_NAME='(^|[^A-Za-z0-9])(TOKEN|SECRET|PASSWORD|PASSWD|API_KEY|PRIVATE)[A-Za-z0-9_]*='
SECRET_VALUE='ghp_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}|sk-[A-Za-z0-9]{20,}|AKIA[0-9A-Z]{16}|xox[abprs]-[A-Za-z0-9-]{10,}'

total=0
for img in "${IMAGES[@]}"; do
  found=()
  if ! docker image inspect "$img" >/dev/null 2>&1; then
    found+=("missing: image not found (build it first)")
  else
    out="$(docker run --rm --network none --user 0 --entrypoint sh "$img" -c "$INSIDE")"; rc=$?
    [ $rc -ne 0 ] && found+=("audit-error: the in-image scan exited $rc")
    while IFS=$'\t' read -r rule where; do [ -n "$rule" ] && found+=("$rule: $where"); done <<<"$out"
    while IFS= read -r line; do [ -n "$line" ] && found+=("config: $line"); done < <(
      docker image inspect "$img" --format '{{range .Config.Env}}{{printf "env %s\n" .}}{{end}}{{range $k, $v := .Config.Labels}}{{printf "label %s=%s\n" $k $v}}{{end}}' |
        grep -iE "$SECRET_NAME|$SECRET_VALUE")
    while IFS= read -r line; do [ -n "$line" ] && found+=("history: ${line:0:160}"); done < <(
      docker history --no-trunc --format '{{.CreatedBy}}' "$img" | grep -iE "$SECRET_NAME|$SECRET_VALUE")
  fi
  if [ ${#found[@]} -eq 0 ]; then
    echo "$img: OK"
  else
    for f in "${found[@]}"; do echo "$img: $f"; done
    echo "$img: ${#found[@]} finding(s)"
    total=$((total + ${#found[@]}))
  fi
done

echo "audit: ${#IMAGES[@]} image(s), $total finding(s)"
[ $total -eq 0 ]
