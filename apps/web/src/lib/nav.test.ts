import { describe, expect, it } from "vitest";
import features from "@/data/generated/features.json";
import { FAMILY_NAMES, featureName } from "./feature-names";
import { MOVED } from "./moved";
import { findNav, NAV } from "./nav";

describe("the menu", () => {
  it("has six pages, each known by its own entry, and only the simulated one says so", () => {
    expect(NAV).toHaveLength(6);
    for (const item of NAV) expect(findNav(item.href)).toBe(item);
    expect(findNav("/app/target-bee")).toBeNull();
    expect(NAV.filter((i) => i.synthetic).map((i) => i.href)).toEqual(["/app/target-b"]);
  });

  it("every page that is gone leads to a page that exists", () => {
    const here = new Set(NAV.map((i) => i.href));
    for (const m of MOVED) {
      expect(here.has(m.to), m.to).toBe(true);
      expect(here.has(m.from), m.from).toBe(false);
    }
  });
});

describe("the plain names of the model inputs", () => {
  it.each(["target_a", "target_b"] as const)("%s: every input has one, and no two share it", (target) => {
    const names = features[target].map((f) => featureName(f.feature));
    expect(names.filter((n) => n.includes("_"))).toEqual([]);
    expect(new Set(names).size).toBe(names.length);
  });

  it("every kind of input has one too", () => {
    for (const f of [...features.target_a, ...features.target_b]) expect(FAMILY_NAMES[f.feature.split("_")[0]!], f.feature).toBeTruthy();
    expect(featureName("not_a_feature")).toBe("not_a_feature");
  });
});
