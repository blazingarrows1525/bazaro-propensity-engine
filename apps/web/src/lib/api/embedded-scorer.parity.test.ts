/**
 * The release check on the real models: the website's scorer against the Python API on real rows.
 * The rows are real customer features, so they are never committed and this test is skipped unless
 * PARITY_DIR (records and the API's answers, from scripts/make_parity_cases.py) and PARITY_MODELS (the
 * plain export, scripts/export_web_model.py) are set. How to run it:
 * docs/frontend/PUBLICATION_PERMISSION_REVIEW.md, "Live scoring".
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { createScorer, type ExportedModel, type ScoreResult } from "./embedded-scorer";

const dir = process.env.PARITY_DIR;
const modelsPath = process.env.PARITY_MODELS;
const enabled = Boolean(dir && modelsPath && existsSync(modelsPath));
const close = (a: number, b: number, tol = 1e-9) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(b));

describe.skipIf(!enabled)("embedded scorer on the real models, against the Python API on real rows", () => {
  const models = enabled ? (JSON.parse(readFileSync(modelsPath!, "utf8")).models as Record<string, ExportedModel>) : {};
  for (const target of ["target_a", "target_b"]) {
    it(`${target}: every record scores, explains and warns exactly as the API does`, () => {
      const doc = JSON.parse(readFileSync(join(dir!, `${target}.json`), "utf8")) as {
        records: Record<string, unknown>[];
        expected: ScoreResult[];
        n_sampled: number;
      };
      const model = models[target]!;
      expect(doc.n_sampled).toBeGreaterThanOrEqual(100);
      const got = createScorer(model).score(doc.records, model.features.length);
      expect(got).toHaveLength(doc.expected.length);
      let worst = 0;
      got.forEach((g, r) => {
        const e = doc.expected[r]!;
        const where = `${target} record ${r}`;
        for (const [a, b, what] of [
          [g.raw_log_odds, e.raw_log_odds, "raw"],
          [g.base_log_odds, e.base_log_odds, "base"],
          [g.probability, e.probability, "probability"],
        ] as const) {
          worst = Math.max(worst, Math.abs(a - b));
          expect(close(a, b), `${where} ${what} ${a} vs ${b}`).toBe(true);
        }
        expect(g.missing_features, where).toEqual(e.missing_features);
        expect(g.warnings, where).toEqual(e.warnings);
        expect(g.reasons.map((x) => x.feature), where).toEqual(e.reasons.map((x) => x.feature));
        g.reasons.forEach((x, k) => {
          const y = e.reasons[k]!;
          expect(x.direction, `${where} ${x.feature}`).toBe(y.direction);
          if (typeof y.value === "number") expect(close(x.value as number, y.value), `${where} ${x.feature} value`).toBe(true);
          else expect(x.value, `${where} ${x.feature} value`).toBe(y.value);
          worst = Math.max(worst, Math.abs(x.contribution_log_odds - y.contribution_log_odds));
          expect(close(x.contribution_log_odds, y.contribution_log_odds), `${where} reason ${x.feature}`).toBe(true);
        });
      });
      console.info(`${target}: ${got.length} records match; largest absolute difference ${worst.toExponential(2)}`);
    });
  }
});
