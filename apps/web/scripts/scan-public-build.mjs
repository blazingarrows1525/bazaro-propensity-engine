/**
 * Fail-closed scan of a public (withheld) build. Run after `next build`:
 *   node scripts/scan-public-build.mjs
 *
 * Collects values that exist only in the dunnhumby/X5-derived export (distinctive numbers, data
 * strings, check names) and looks for them, plus API, model-file and secret markers, in every
 * file of .next/ (except the build cache) and public/. Exits 1 on any hit, so the Vercel or Docker
 * build fails instead of publishing derived data. Skipped (exit 0) when BAZARO_DATA_PUBLICATION
 * is "full", i.e. the local Docker build.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

if (process.env.BAZARO_DATA_PUBLICATION === "full") {
  console.log("scan-public-build: full-data build, scan skipped");
  process.exit(0);
}

const ROOT = process.cwd();
const GEN = join(ROOT, "src/data/generated");

// Private markers: must never reach anything a browser receives (static chunks, HTML, RSC payloads).
// Server-only code may name the env variable, so these are checked in browser-facing output only.
const PRIVATE = ["api:8000", "BAZARO_API_ORIGIN", "BAZARO_API_ACCESS_TOKEN", ".joblib", ".parquet", "household_key"];
const tokens = new Set();

function collect(x) {
  if (Array.isArray(x)) return x.forEach(collect);
  if (x && typeof x === "object") {
    for (const [k, v] of Object.entries(x)) {
      if (k === "check" || k === "observation" || k === "data_source") tokens.add(String(v));
      collect(v);
    }
    return;
  }
  if (typeof x === "number") {
    const s = String(x);
    const digits = s.replace(/[^0-9]/g, "").replace(/^0+/, "");
    // distinctive values only (short integers collide with numbers in minified libraries):
    // integers with at least 6 digits, decimals with at least 5 significant digits, never round numbers
    const ok = Number.isInteger(x) ? digits.length >= 6 : digits.length >= 5;
    if (ok && !/0{3,}$/.test(digits)) {
      tokens.add(s);
      if (Number.isInteger(x)) tokens.add(x.toLocaleString("en-US"));
    }
  }
}

for (const f of readdirSync(GEN).filter((f) => f.endsWith(".json"))) {
  collect(JSON.parse(readFileSync(join(GEN, f), "utf-8")));
}
// formatted headline values as they would appear in rendered HTML
for (const v of ["8.40×", "6.43×", "64.3%", "1.78×", "2.21×", "146,326", "408,404"]) tokens.add(v);

const list = [...tokens].filter((t) => t.length >= 5);
// The sealed scoring models ship only in the live build (next.config.ts): no other build may carry even
// their ciphertext, so a stretch of it is a marker too.
try {
  const sealed = JSON.parse(readFileSync(join(ROOT, "src/data/model/models.enc.json"), "utf-8"));
  if (typeof sealed.data === "string" && sealed.data.length > 200) list.push(sealed.data.slice(100, 164));
} catch {
  // no sealed file in this checkout: nothing to look for
}
const hits = [];
const browserFacing = (p) => p.includes(join(".next", "static")) || /\.(html|rsc)$/.test(p) || p.includes(join("public", ""));
function walk(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (p.includes(join(".next", "cache")) || /^trace/.test(name)) continue;   // build cache and timing traces
    const st = statSync(p);
    if (st.isDirectory()) { walk(p); continue; }
    if (st.size > 20_000_000) continue;
    // a real figure (not the 68-byte stub) must never be emitted
    if (/shap_beeswarm/i.test(name) || (/\.png$/i.test(name) && p.includes(join(".next", "static", "media")) && st.size > 1024)) {
      hits.push(`${relative(ROOT, p)}: image (${st.size} bytes)`);
    }
    const text = readFileSync(p, "latin1");
    // source-map mappings and file-trace manifests are digit/comma runs: match only non-numeric tokens there
    const numericNoise = name.endsWith(".map") || name.endsWith(".nft.json");
    for (const t of list) {
      if (numericNoise && /^[0-9.,]+$/.test(t)) continue;
      if (text.includes(t)) hits.push(`${relative(ROOT, p)}: ${JSON.stringify(t)}`);
    }
    if (browserFacing(p)) for (const t of PRIVATE) if (text.includes(t)) hits.push(`${relative(ROOT, p)}: private marker ${JSON.stringify(t)}`);
  }
}
walk(join(ROOT, ".next"));
walk(join(ROOT, "public"));

if (hits.length) {
  console.error(`scan-public-build: ${hits.length} forbidden value(s) found in the public build:`);
  for (const h of hits.slice(0, 40)) console.error("  " + h);
  process.exit(1);
}
console.log(`scan-public-build: OK — ${list.length} data-derived and private markers checked, none found`);
