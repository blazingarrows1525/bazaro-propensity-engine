import { existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

/**
 * Global teardown of the visual capture: two workers each write their share of the measurements to
 * probe-parts/; this joins them into the set's probe.json once the run is over. A focus walk is
 * attached to the page entry it belongs to.
 */
type Entry = { name: string; build: string; width: number; variant?: string | null; focusWalk?: unknown };
type Part = { pages?: Entry[]; focus?: Entry[]; hero?: unknown[]; disabled?: unknown[]; transitions?: unknown[] };

export default function mergeProbe() {
  const out = process.env.VISUAL_OUT;
  if (!out) return;
  const dir = join(out, "probe-parts");
  if (!existsSync(dir)) return;
  const parts = readdirSync(dir)
    .filter((f) => f.endsWith(".json"))
    .sort()
    .map((f) => JSON.parse(readFileSync(join(dir, f), "utf8")) as Part);
  const pages = parts.flatMap((p) => p.pages ?? []);
  for (const f of parts.flatMap((p) => p.focus ?? [])) {
    const page = pages.find((e) => e.name === f.name && e.build === f.build && e.width === f.width && !e.variant);
    if (page) page.focusWalk = f.focusWalk;
    else pages.push(f);
  }
  const probe = {
    revision: process.env.VISUAL_REVISION ?? "unknown",
    capturedAt: new Date().toISOString(),
    pages,
    hero: parts.flatMap((p) => p.hero ?? []),
    transitions: parts.flatMap((p) => p.transitions ?? []),
    disabled: parts.flatMap((p) => p.disabled ?? []),
  };
  writeFileSync(join(out, "probe.json"), JSON.stringify(probe, null, 1));
  rmSync(dir, { recursive: true, force: true });
}
