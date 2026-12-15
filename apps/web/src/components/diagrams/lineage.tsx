"use client";

/**
 * Data lineage as an inline SVG with real text, and the same facts as a list below it. Three separate
 * domains: real dunnhumby → Target A; real households + a synthetic membership process → Target B; X5
 * RetailHero as an unconnected external study. Pointing at, focusing or tapping a part keeps what feeds
 * it and what it feeds in full colour, and says so in words under the drawing.
 * The drawing's smallest text is 12 units of 960, inside 26 px of padding and border, so it stays at
 * 11 px or more only in a container of at least 906 px; below 57rem (912 px) the same parts are shown
 * as stacked cards instead (V-10), as the landing's architecture diagram does.
 */
import { useId, useState, type KeyboardEvent } from "react";
import { cn } from "@/lib/utils";

const INK = "#14213d";
const MUTED = "#4a5568";

type Kind = "real" | "synthetic" | "shared" | "external";
/** Line style carries provenance: dashed means simulated, and only that. */
const LOOK: Record<Kind, { stroke: string; fill: string; dashed: boolean }> = {
  real: { stroke: "#2a6f97", fill: "#e3eef5", dashed: false },
  shared: { stroke: INK, fill: "#ffffff", dashed: false },
  synthetic: { stroke: "#7a4f8c", fill: "#f0e8f4", dashed: true },
  external: { stroke: MUTED, fill: "#ffffff", dashed: false },
};

interface Part {
  id: string;
  label: string;
  /** under the label in the drawing, one entry per line */
  sub: string[];
  kind: Kind;
  box: [x: number, y: number, w: number, h: number];
  from: string[];
  about: string;
}

const PARTS: Part[] = [
  { id: "raw", label: "dunnhumby raw files", sub: ["REAL · US grocer, 711 days"], kind: "real", box: [10, 30, 210, 56], from: [], about: "Real transactions, products, campaigns and coupons from a US grocer, with relative days." },
  { id: "canonical", label: "Canonical layer", sub: ["12 tables, 23 checks"], kind: "shared", box: [270, 30, 210, 56], from: ["raw"], about: "One cleaned layer with integrity checks; nothing is altered silently." },
  { id: "a-labels", label: "Target A labels", sub: ["REAL · [C, C+30)"], kind: "real", box: [530, 30, 200, 56], from: ["canonical"], about: "Whether the household bought a private-label product in the promoted category within 30 days of exposure day C." },
  { id: "a-features", label: "Target A features", sub: ["REAL · day < C only"], kind: "real", box: [760, 30, 190, 56], from: ["a-labels"], about: "For each labelled offer, behaviour from days before C only." },
  // 244 wide: the bold "Real households + behaviour" ran past a 210-wide box (V-09)
  { id: "households", label: "Real households + behaviour", sub: ["REAL · 2,500 households"], kind: "real", box: [270, 150, 244, 56], from: ["canonical"], about: "The same real households and their real shopping." },
  { id: "process", label: "Membership process", sub: ["SYNTHETIC · seeded generator"], kind: "synthetic", box: [270, 226, 244, 56], from: [], about: "A generator with a fixed seed decides who would join; no real membership data exists." },
  { id: "b-labels", label: "Target B labels", sub: ["SYNTHETIC · join in [s, s+90)"], kind: "synthetic", box: [600, 186, 250, 56], from: ["households", "process"], about: "Whether the simulated programme records a join within 90 days of scoring day s." },
  {
    id: "x5",
    label: "X5 RetailHero",
    sub: ["EXTERNAL STUDY", "another retailer, randomised", "SMS test; never joined to", "dunnhumby (no arrows)"],
    kind: "external",
    box: [10, 150, 210, 112],
    from: [],
    about: "A separate external uplift study; never joined to dunnhumby.",
  },
];

const ARROWS: { from: string; to: string; line: [number, number, number, number] }[] = [
  { from: "raw", to: "canonical", line: [220, 58, 268, 58] },
  { from: "canonical", to: "a-labels", line: [480, 58, 528, 58] },
  { from: "a-labels", to: "a-features", line: [730, 58, 758, 58] },
  { from: "canonical", to: "households", line: [375, 86, 375, 148] },
  { from: "households", to: "b-labels", line: [514, 178, 598, 206] },
  { from: "process", to: "b-labels", line: [514, 254, 598, 224] },
];

const byId = new Map(PARTS.map((p) => [p.id, p]));
const feeds = (id: string) => PARTS.filter((p) => p.from.includes(id)).map((p) => p.id);

/** Everything upstream and downstream of a part, itself included. */
export function relatedParts(id: string): Set<string> {
  const walk = (start: string, next: (id: string) => string[], seen = new Set<string>()): Set<string> => {
    for (const n of next(start)) if (!seen.has(n)) walk(n, next, seen.add(n));
    return seen;
  };
  return new Set([id, ...walk(id, (x) => byId.get(x)?.from ?? []), ...walk(id, feeds)]);
}

const names = (ids: string[]) => ids.map((i) => byId.get(i)!.label).join(" and ");

/** The sentence under the drawing for one part: what it is, what it is made from and what it feeds. */
export function describePart(id: string): string {
  const p = byId.get(id)!;
  const to = feeds(id);
  return [p.about, p.from.length ? `Made from: ${names(p.from)}.` : "", to.length ? `Feeds: ${names(to)}.` : ""].filter(Boolean).join(" ");
}

/** The same parts and words as the drawing, as stacked cards: one group per domain. */
const STACK: { name: string; parts: { id: string; join?: boolean }[] }[] = [
  { name: "Target A (REAL)", parts: [{ id: "raw" }, { id: "canonical" }, { id: "a-labels" }, { id: "a-features" }] },
  { name: "Target B (SYNTHETIC)", parts: [{ id: "households" }, { id: "process", join: true }, { id: "b-labels" }] },
  { name: "Separate study", parts: [{ id: "x5" }] },
];

export function LineageDiagram() {
  const uid = useId().replace(/[^\w-]/g, "");
  const [pinned, setPinned] = useState<string | null>(null);
  const [near, setNear] = useState<string | null>(null);
  const shown = near ?? pinned;
  const related = shown ? relatedParts(shown) : null;
  const toggle = (id: string) => setPinned((p) => (p === id ? null : id));
  const onKey = (e: KeyboardEvent, id: string) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      toggle(id);
    } else if (e.key === "Escape") setPinned(null);
  };

  return (
    <div className="@container space-y-4">
      <ol aria-label="Data lineage" className="space-y-6 @min-[57rem]:hidden">
        {STACK.map((g) => (
          <li key={g.name} className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{g.name}</p>
            <ol className="space-y-1.5">
              {g.parts.map(({ id, join }, i) => {
                const p = byId.get(id)!;
                const look = LOOK[p.kind];
                return (
                  <li key={id} className="space-y-1.5">
                    {i > 0 ? (
                      <span aria-hidden className="block text-center text-muted-foreground">
                        {join ? "+" : "↓"}
                      </span>
                    ) : null}
                    <div
                      data-node={id}
                      data-line={look.dashed ? "dashed" : "solid"}
                      className="rounded-card border border-border-subtle bg-surface p-3"
                      style={{ borderLeft: `4px ${look.dashed ? "dashed" : "solid"} ${look.stroke}` }}
                    >
                      <p className="font-semibold">{p.label}</p>
                      <p className="text-sm text-muted-foreground">
                        {p.kind === "external" ? "EXTERNAL STUDY · another retailer, randomised SMS test; never joined to dunnhumby" : p.sub[0]}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ol>
          </li>
        ))}
      </ol>

      <div className="hidden rounded-card border border-border-subtle bg-surface p-3 @min-[57rem]:block" role="region" aria-label="Data lineage diagram">
        <svg viewBox="0 0 960 320" className="h-auto w-full min-w-[640px]" role="group" aria-label="Data lineage. Each part is a button that shows what feeds it.">
          <defs>
            <marker id={`${uid}arrow`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
              <path d="M0,0 L10,5 L0,10 z" fill={INK} />
            </marker>
          </defs>
          {ARROWS.map(({ from, to, line: [x1, y1, x2, y2] }) => (
            <line
              key={`${from}-${to}`}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke={INK}
              strokeWidth={related?.has(from) && related.has(to) ? 2.5 : 1.5}
              markerEnd={`url(#${uid}arrow)`}
              className={cn("transition-opacity duration-[var(--motion-fast)]", related && !(related.has(from) && related.has(to)) && "opacity-20")}
            />
          ))}
          {PARTS.map((p) => {
            const [x, y, w, h] = p.box;
            const look = LOOK[p.kind];
            return (
              <g
                key={p.id}
                role="button"
                tabIndex={0}
                aria-pressed={pinned === p.id}
                aria-describedby={`${uid}${p.id}`}
                data-node={p.id}
                data-line={look.dashed ? "dashed" : "solid"}
                onClick={() => toggle(p.id)}
                onKeyDown={(e) => onKey(e, p.id)}
                onPointerEnter={(e) => e.pointerType === "mouse" && setNear(p.id)}
                onPointerLeave={() => setNear(null)}
                onFocus={() => setNear(p.id)}
                onBlur={() => setNear(null)}
                className={cn("cursor-pointer transition-opacity duration-[var(--motion-fast)]", related && !related.has(p.id) && "opacity-30")}
              >
                <rect x={x} y={y} width={w} height={h} rx={6} fill={look.fill} stroke={look.stroke} strokeWidth={shown === p.id ? 3 : 1.5} strokeDasharray={look.dashed ? "6 4" : undefined} />
                <text x={x + 12} y={y + 22} fontSize={14} fontWeight={600} fill={INK}>
                  {p.label}
                </text>
                {p.sub.map((t, i) => (
                  <text key={t} x={x + 12} y={y + 41 + i * 18} fontSize={12} fill={MUTED}>
                    {t}
                  </text>
                ))}
              </g>
            );
          })}
          <text x={10} y={306} fontSize={12} fill={MUTED}>
            Blue: REAL · plum, dashed: SYNTHETIC · grey: a separate external study
          </text>
        </svg>
        <div hidden>
          {PARTS.map((p) => (
            <p key={p.id} id={`${uid}${p.id}`}>
              {describePart(p.id)}
            </p>
          ))}
        </div>
        {/* each button is described by this sentence already, so it is not a live region */}
        <p className="mt-2 min-h-[2.75rem] border-t border-border-subtle pt-3 text-sm">
          {shown ? (
            <>
              <strong className="font-semibold">{byId.get(shown)!.label}.</strong> {describePart(shown)}
            </>
          ) : (
            <span className="text-muted-foreground">Choose a part to see what feeds it and what it feeds.</span>
          )}
        </p>
      </div>

      <ul className="list-disc space-y-1 pl-5 text-sm text-muted-foreground">
        <li>Real dunnhumby data → canonical layer → Target A labels and features (REAL).</li>
        <li>Real dunnhumby households and behaviour + a seeded synthetic membership process → Target B labels (SYNTHETIC).</li>
        <li>X5 RetailHero → a separate external uplift study; never joined to dunnhumby.</li>
      </ul>
    </div>
  );
}
