#!/usr/bin/env bash
# Self-test of scripts/docker/audit_images.sh: does every rule still fire? It builds two throwaway
# canary images on top of an existing web runtime image (default bazaro-web:1.0):
#   - one with a single planted violation per rule, including files built to slip past a naive scan
#     (a 70 MiB file, a byte-order mark, JSON lines, other datasets' row keys, compressed files);
#   - one with a planted household CSV but without the `head` the scan needs, which must be reported
#     instead of passing silently.
# The audit must report exactly the expected findings, no more and no fewer. The canaries are
# removed afterwards. Exits 0 only on an exact match.
#
#   bash scripts/docker/audit_selftest.sh [base-image]
set -u
cd "$(dirname "$0")/../.."
export MSYS_NO_PATHCONV=1 # Git Bash on Windows: pass container paths through untouched

BASE="${1:-bazaro-web:1.0}"
CANARY=bazaro-audit-canary:selftest
BLIND=bazaro-audit-canary:no-head
docker image inspect "$BASE" >/dev/null 2>&1 || { echo "audit-selftest: base image $BASE not found (build it first)"; exit 2; }
cleanup() { docker rmi -f "$CANARY" "$BLIND" >/dev/null 2>&1; }
trap cleanup EXIT

docker build -q -t "$CANARY" - >/dev/null <<EOF || { echo "audit-selftest: could not build $CANARY"; exit 2; }
FROM $BASE
USER root
RUN mkdir -p /app/artifacts/models /app/data /app/.git \\
 && touch /app/artifacts/models/m.joblib /app/data/transaction_data.csv /app/.env /app/id.pem /app/.git/HEAD \\
 && printf '//registry.npmjs.org/:_authToken=abc\\n' > /app/.npmrc \\
 && printf 'household_key,score\\n1,2\\n' > /app/notes.txt \\
 && { printf 'household_key,score\\n'; head -c 73400320 /dev/zero; } > /app/big.dat \\
 && printf '\\357\\273\\277household_key,score\\n1,2\\n' > /app/bom.csv \\
 && printf '{"household_key": 123, "spend": 4.5}\\n' > /app/rows.jsonl \\
 && printf 'client_id,first_issue_date\\nab12,2019-01-01\\n' > /app/x5.csv \\
 && printf 'InvoiceNo,StockCode,CustomerID,Country\\n1,2,17850,UK\\n' > /app/uci.csv \\
 && printf 'household_key,x\\n1,2\\n' | gzip > /app/data/sample.csv.gz \\
 && touch /app/data/raw.zip /app/data/bazaro.db /app/data/retail.xlsx \\
 && printf 'fetch("http://api:8000/x");\\n' > /app/.next/static/chunks/zz1.js \\
 && printf 'var a="C:\\\\Users\\\\x";\\n' > /app/.next/static/chunks/zz2.js \\
 && printf 'var b="C:\\\\\\\\Users\\\\\\\\x";\\n' > /app/.next/static/chunks/zz3.js \\
 && touch /app/.next/static/chunks/zz1.js.map
ENV LEAKY_TOKEN=abc
LABEL my_password=x
USER node
EOF

docker build -q -t "$BLIND" - >/dev/null <<EOF || { echo "audit-selftest: could not build $BLIND"; exit 2; }
FROM $BASE
USER root
RUN printf 'household_key,score\\n1,2\\n' > /app/notes.txt && rm -f /usr/bin/head
USER node
EOF

check() { # image, expected findings (one per line)
  local got want
  got="$(bash scripts/docker/audit_images.sh "$1" | sed -n "s|^$1: ||p" | grep -v 'finding(s)$' | sort)"
  want="$(sed 's/^ *//' <<<"$2" | sort)"
  if [ "$got" = "$want" ]; then
    echo "audit-selftest: $1: all $(wc -l <<<"$want" | tr -d ' ') expected findings, nothing else"
    return 0
  fi
  echo "audit-selftest: $1: findings differ from the expected set"
  diff <(echo "$want") <(echo "$got") | sed -n 's/^< /  missed:     /p; s/^> /  unexpected: /p'
  return 1
}

status=0
check "$CANARY" "model-file: /app/artifacts/models/m.joblib
  model-dir-not-empty: /app/artifacts/models/m.joblib
  raw-data: /app/data/transaction_data.csv
  archive-or-database: /app/data/sample.csv.gz
  archive-or-database: /app/data/raw.zip
  archive-or-database: /app/data/bazaro.db
  archive-or-database: /app/data/retail.xlsx
  secret-file: /app/.env
  secret-file: /app/id.pem
  secret-npmrc: /app/.npmrc
  git-history: /app/.git
  household-rows: /app/notes.txt
  household-rows: /app/big.dat
  household-rows: /app/bom.csv
  household-rows: /app/rows.jsonl
  household-rows: /app/x5.csv
  household-rows: /app/uci.csv
  browser-private(api:8000): /app/.next/static/chunks/zz1.js
  browser-host-path(C:\\Users): /app/.next/static/chunks/zz2.js
  browser-host-path(C:\\\\Users): /app/.next/static/chunks/zz3.js
  source-map: /app/.next/static/chunks/zz1.js.map
  config: env LEAKY_TOKEN=abc
  config: label my_password=x
  history: LABEL my_password=x
  history: ENV LEAKY_TOKEN=abc" || status=1
check "$BLIND" "audit-error: the image has no head, so it cannot be scanned" || status=1
exit $status
