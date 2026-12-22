import { describe, expect, it } from "vitest";
import features from "@/data/generated/features.json";
import { FAMILY_NAMES, featureName } from "./feature-names";
import { findNav, HOW, NAV } from "./nav";

describe("the menu", () => {
  it("has seven entries, and the four pages about the method share the last one", () => {
    expect(NAV).toHaveLength(7);
    for (const h of HOW) expect(findNav(h.href)).toEqual({ item: NAV.at(-1), page: h.label });
    expect(HOW.map((h) => h.href)).toContain("/methodology");
  });

  it("knows every other page by its own entry, and no page twice", () => {
    for (const item of NAV.slice(0, -1)) expect(findNav(item.href)).toEqual({ item, page: null });
    expect(findNav("/app/target-b")!.item.provenance).toBe("synthetic");
    expect(findNav("/app/target-bee")).toBeNull();
    expect(new Set([...NAV, ...HOW].map((i) => i.href)).size).toBe(NAV.length + HOW.length - 1); // the first of the four is where the entry leads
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
