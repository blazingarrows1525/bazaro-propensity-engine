/**
 * The website's own scorer (embedded-scorer.ts) against the Python API's answers. The fixture
 * (scripts/make_scorer_fixture.py) holds two small LightGBM models trained on made-up data, between them
 * using every missing-value rule LightGBM writes and a categorical feature, and what the API's
 * ScoringModel.score returned for each record: calibrated probability, raw and base log-odds, every
 * TreeSHAP reason in order, missing features, warnings, and the messages for bad input.
 */
import { describe, expect, it } from "vitest";
import fixture from "./__fixtures__/scorer-fixture.json";
import { createScorer, ScoringError, type ExportedModel } from "./embedded-scorer";

type Expected = {
  probability: number;
  raw_log_odds: number;
  base_log_odds: number;
  reasons: { feature: string; value: number | string | null; contribution_log_odds: number; direction: string }[];
  missing_features: string[];
  warnings: string[];
};
type Case = { model: string; records: Record<string, unknown>[]; top_k: number; expected?: Expected[]; error?: string };

const models = fixture.models as unknown as Record<string, ExportedModel>;
const cases = fixture.cases as unknown as Case[];
const close = (a: number, b: number, tol = 1e-9) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(b));

describe("embedded scorer, against the Python API on the fixture models", () => {
  it("covers every missing-value rule and a categorical split", () => {
    const rules = new Set(Object.values(models).flatMap((m) => m.trees.flatMap((t) => t.nodes.map((n) => n.missing))));
    expect([...rules].sort()).toEqual(["NaN", "None", "Zero"]);
    expect(Object.values(models).some((m) => m.trees.some((t) => t.nodes.some((n) => n.categorical)))).toBe(true);
  });

  for (const [i, c] of cases.entries()) {
    if (c.error) {
      it(`case ${i} (${c.model}): rejects bad input with the API's message`, () => {
        expect(() => createScorer(models[c.model]!).score(c.records, c.top_k)).toThrow(new ScoringError(c.error!));
      });
      continue;
    }
    it(`case ${i} (${c.model}, ${c.records.length} records, top_k ${c.top_k}): same scores, reasons and notes`, () => {
      const got = createScorer(models[c.model]!).score(c.records, c.top_k);
      expect(got).toHaveLength(c.expected!.length);
      got.forEach((g, r) => {
        const e = c.expected![r]!;
        const where = `record ${r}`;
        expect(close(g.raw_log_odds, e.raw_log_odds), `${where} raw ${g.raw_log_odds} vs ${e.raw_log_odds}`).toBe(true);
        expect(close(g.base_log_odds, e.base_log_odds), `${where} base`).toBe(true);
        expect(close(g.probability, e.probability), `${where} probability ${g.probability} vs ${e.probability}`).toBe(true);
        expect(g.missing_features, where).toEqual(e.missing_features);
        expect(g.warnings, where).toEqual(e.warnings);
        expect(g.reasons.map((x) => [x.feature, x.value, x.direction]), where).toEqual(e.reasons.map((x) => [x.feature, x.value, x.direction]));
        g.reasons.forEach((x, k) =>
          expect(close(x.contribution_log_odds, e.reasons[k]!.contribution_log_odds), `${where} reason ${x.feature}`).toBe(true),
        );
      });
    });
  }
});
