/**
 * Score with an exported LightGBM model the way the Python API does (src/bazaro/api/scoring.py), so the
 * website can serve /api/score itself when no API is connected (embedded.ts).
 *
 * - Input is read like ScoringModel.frame: unknown features and non-numeric values are errors with the
 *   API's messages; categories become strings, and an unseen one is scored as unknown with a warning.
 * - Trees are walked with LightGBM's own rules (tree.h NumericalDecision / CategoricalDecision).
 * - The probability is the isotonic calibration of sigmoid(raw log-odds), linear between the table's points.
 * - Reasons are TreeSHAP contributions in raw log-odds, a port of LightGBM's tree.cpp (TreeSHAP, ExtendPath,
 *   UnwindPath, UnwoundPathSum) with data counts as cover, so they equal predict(pred_contrib=True).
 *
 * The export (scripts/export_web_model.py) and this port are held to the API's answers by
 * embedded-scorer.test.ts on models trained on made-up data, and checked on the real models with real rows
 * before release (docs/frontend/PUBLICATION_PERMISSION_REVIEW.md).
 */

export type TreeNode = {
  feature: number;
  categorical: boolean;
  threshold: number | number[];
  default_left: boolean;
  missing: "None" | "Zero" | "NaN";
  count: number;
  left: number; // >= 0 internal node, < 0 leaf ~left
  right: number;
};
export type ExportedTree = { nodes: TreeNode[]; leaves: { value: number; count: number }[] };
export type ExportedModel = {
  features: string[];
  cat_cols: string[];
  categories: Record<string, string[]>;
  trees: ExportedTree[];
  calibrator: { x: number[]; y: number[]; clip: boolean };
  meta: Record<string, unknown>;
};
export type Reason = { feature: string; value: number | string | null; contribution_log_odds: number; direction: "raises" | "lowers" };
export type ScoreResult = {
  probability: number;
  raw_log_odds: number;
  base_log_odds: number;
  reasons: Reason[];
  missing_features: string[];
  warnings: string[];
};

/** Input the model cannot score; the API answers these with HTTP 422 and the same message. */
export class ScoringError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ScoringError";
  }
}

const K_ZERO_THRESHOLD = 1e-35;

/** Python's repr() of a string, as the API's messages show it. */
function pyRepr(s: string): string {
  const q = s.includes("'") && !s.includes('"') ? '"' : "'";
  return q + s.replace(/\\/g, "\\\\").replace(new RegExp(q, "g"), `\\${q}`) + q;
}

/** The API's str() of a categorical value: integers without ".0", booleans as True/False. */
function categoryString(v: unknown): string {
  if (typeof v === "boolean") return v ? "True" : "False";
  if (typeof v === "number" && Number.isInteger(v)) return String(v);
  return String(v);
}

function numericalDecision(node: TreeNode, value: number): number {
  let v = value;
  if (Number.isNaN(v) && node.missing !== "NaN") v = 0;
  if ((node.missing === "Zero" && v >= -K_ZERO_THRESHOLD && v <= K_ZERO_THRESHOLD) || (node.missing === "NaN" && Number.isNaN(v))) {
    return node.default_left ? node.left : node.right;
  }
  return v <= (node.threshold as number) ? node.left : node.right;
}

function categoricalDecision(node: TreeNode, value: number): number {
  if (Number.isNaN(value)) return node.right;
  const code = Math.trunc(value);
  if (code < 0) return node.right;
  return (node.threshold as number[]).includes(code) ? node.left : node.right;
}

const decision = (node: TreeNode, value: number) => (node.categorical ? categoricalDecision(node, value) : numericalDecision(node, value));

function leafValue(tree: ExportedTree, x: number[]): number {
  if (tree.nodes.length === 0) return tree.leaves[0]!.value;
  let n = 0;
  while (n >= 0) {
    const node = tree.nodes[n]!;
    n = decision(node, x[node.feature]!);
  }
  return tree.leaves[~n]!.value;
}

/* ---------------------------------------------------------------- TreeSHAP (LightGBM tree.cpp) */
type PathElement = { feature: number; zero: number; one: number; pweight: number };

function extendPath(path: PathElement[], depth: number, zero: number, one: number, feature: number): void {
  path[depth] = { feature, zero, one, pweight: depth === 0 ? 1 : 0 };
  for (let i = depth - 1; i >= 0; i--) {
    path[i + 1]!.pweight += (one * path[i]!.pweight * (i + 1)) / (depth + 1);
    path[i]!.pweight = (zero * path[i]!.pweight * (depth - i)) / (depth + 1);
  }
}

function unwindPath(path: PathElement[], depth: number, index: number): void {
  const one = path[index]!.one;
  const zero = path[index]!.zero;
  let next = path[depth]!.pweight;
  for (let i = depth - 1; i >= 0; --i) {
    if (one !== 0) {
      const tmp = path[i]!.pweight;
      path[i]!.pweight = (next * (depth + 1)) / ((i + 1) * one);
      next = tmp - (path[i]!.pweight * zero * (depth - i)) / (depth + 1);
    } else {
      path[i]!.pweight = (path[i]!.pweight * (depth + 1)) / (zero * (depth - i));
    }
  }
  for (let i = index; i < depth; ++i) {
    path[i]!.feature = path[i + 1]!.feature;
    path[i]!.zero = path[i + 1]!.zero;
    path[i]!.one = path[i + 1]!.one;
  }
}

function unwoundPathSum(path: PathElement[], depth: number, index: number): number {
  const one = path[index]!.one;
  const zero = path[index]!.zero;
  let next = path[depth]!.pweight;
  let total = 0;
  for (let i = depth - 1; i >= 0; --i) {
    if (one !== 0) {
      const tmp = (next * (depth + 1)) / ((i + 1) * one);
      total += tmp;
      next = path[i]!.pweight - tmp * zero * ((depth - i) / (depth + 1));
    } else {
      total += path[i]!.pweight / zero / ((depth - i) / (depth + 1));
    }
  }
  return total;
}

function treeShap(tree: ExportedTree, x: number[], phi: number[], node: number, depth: number, parent: PathElement[], pZero: number, pOne: number, pFeature: number): void {
  const path = parent.slice(0, depth).map((e) => ({ ...e }));
  extendPath(path, depth, pZero, pOne, pFeature);
  if (node < 0) {
    const value = tree.leaves[~node]!.value;
    for (let i = 1; i <= depth; ++i) {
      const w = unwoundPathSum(path, depth, i);
      const el = path[i]!;
      phi[el.feature]! += w * (el.one - el.zero) * value;
    }
    return;
  }
  const n = tree.nodes[node]!;
  const count = (c: number) => (c >= 0 ? tree.nodes[c]!.count : tree.leaves[~c]!.count);
  const hot = decision(n, x[n.feature]!);
  const cold = hot === n.left ? n.right : n.left;
  const w = n.count;
  const hotZero = count(hot) / w;
  const coldZero = count(cold) / w;
  let incomingZero = 1;
  let incomingOne = 1;
  let d = depth;
  let pathIndex = 0;
  for (; pathIndex <= d; ++pathIndex) if (path[pathIndex]!.feature === n.feature) break;
  if (pathIndex !== d + 1) {
    incomingZero = path[pathIndex]!.zero;
    incomingOne = path[pathIndex]!.one;
    unwindPath(path, d, pathIndex);
    d -= 1;
  }
  treeShap(tree, x, phi, hot, d + 1, path, hotZero * incomingZero, incomingOne, n.feature);
  treeShap(tree, x, phi, cold, d + 1, path, coldZero * incomingZero, 0, n.feature);
}

function expectedValue(tree: ExportedTree): number {
  if (tree.nodes.length === 0) return tree.leaves[0]!.value;
  const total = tree.nodes[0]!.count;
  return tree.leaves.reduce((s, l) => s + (l.count / total) * l.value, 0);
}

/* ---------------------------------------------------------------- calibration */
function isotonic(cal: ExportedModel["calibrator"], p: number): number {
  const { x, y } = cal;
  const n = x.length;
  let v = p;
  if (cal.clip) v = Math.min(Math.max(v, x[0]!), x[n - 1]!);
  if (v <= x[0]!) return y[0]!;
  if (v >= x[n - 1]!) return y[n - 1]!;
  let lo = 0;
  let hi = n - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (x[mid]! <= v) lo = mid;
    else hi = mid;
  }
  const slope = (y[hi]! - y[lo]!) / (x[hi]! - x[lo]!);
  return y[lo]! + slope * (v - x[lo]!);
}

/* ---------------------------------------------------------------- the scorer */
export function createScorer(model: ExportedModel) {
  const { features, cat_cols: catCols, categories } = model;
  const known = new Set(features);
  const cats = new Set(catCols);
  const numCols = features.filter((f) => !cats.has(f));

  function score(records: Record<string, unknown>[], topK = 5): ScoreResult[] {
    const unknown = [...new Set(records.flatMap((r) => Object.keys(r)))].filter((k) => !known.has(k)).sort();
    if (unknown.length) throw new ScoringError(`unknown feature(s): ${unknown.join(", ")}`);
    const missing = records.map((r) => features.filter((f) => !(f in r) || r[f] === null || r[f] === undefined));
    const warnings: string[][] = records.map(() => []);
    // numeric columns: number, boolean or null, else an error naming the first bad column
    for (const c of numCols) {
      for (const r of records) {
        const v = r[c];
        if (v !== null && v !== undefined && typeof v !== "number" && typeof v !== "boolean") {
          throw new ScoringError(`feature '${c}' must be numeric or null; got ${typeof v === "string" ? pyRepr(v) : String(v)}`);
        }
      }
    }
    const frame = records.map((r) => {
      const row: Record<string, number | string | null> = {};
      for (const c of numCols) {
        const v = r[c];
        row[c] = v === null || v === undefined ? Number.NaN : typeof v === "boolean" ? Number(v) : (v as number);
      }
      for (const c of catCols) {
        const v = r[c];
        row[c] = v === null || v === undefined ? null : categoryString(v);
      }
      return row;
    });
    for (const c of catCols) {
      const allowed = new Set(categories[c] ?? []);
      frame.forEach((row, i) => {
        const v = row[c];
        if (v !== null && !allowed.has(v as string)) warnings[i]!.push(`${c}: unseen category ${pyRepr(v as string)} scored as unknown`);
      });
    }
    return frame.map((row, i) => {
      // the LightGBM input: numbers, and each category as its code (NaN when missing or unseen)
      const x = features.map((f) => {
        if (!cats.has(f)) return row[f] as number;
        const v = row[f];
        const code = v === null ? -1 : (categories[f] ?? []).indexOf(v as string);
        return code < 0 ? Number.NaN : code;
      });
      let raw = 0;
      let base = 0;
      const phi = new Array<number>(features.length).fill(0);
      for (const tree of model.trees) {
        raw += leafValue(tree, x);
        base += expectedValue(tree);
        if (tree.nodes.length > 0) treeShap(tree, x, phi, 0, 0, [], 1, 1, -1);
      }
      const probability = isotonic(model.calibrator, 1 / (1 + Math.exp(-raw)));
      const order = phi
        .map((c, j) => [Math.abs(c), j] as const)
        .sort((a, b) => b[0] - a[0] || a[1] - b[1])
        .slice(0, topK)
        .map(([, j]) => j);
      const reasons: Reason[] = order.map((j) => {
        const f = features[j]!;
        const v = row[f] ?? null;
        const value = v === null || (typeof v === "number" && Number.isNaN(v)) ? null : v;
        return { feature: f, value, contribution_log_odds: phi[j]!, direction: phi[j]! > 0 ? "raises" : "lowers" };
      });
      return { probability, raw_log_odds: raw, base_log_odds: base, reasons, missing_features: missing[i]!, warnings: warnings[i]! };
    });
  }

  return { features, catCols, categories, meta: model.meta, score };
}
