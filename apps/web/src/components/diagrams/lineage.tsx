/**
 * Data lineage as an inline SVG with real text (screen readers read the <title>/<desc> and the
 * list below it). Three separate domains: real dunnhumby → Target A; real households + synthetic
 * membership process → Target B; X5 RetailHero as an unconnected external study.
 * The drawing's smallest text is 12 units of 960, inside 26 px of padding and border, so it stays at
 * 11 px or more only in a container of at least 906 px; below 57rem (912 px) the same parts are shown
 * as stacked cards instead (V-10), as the landing's architecture diagram does.
 */
const INK = "#14213d";
const A = "#2a6f97";
const B = "#7a4f8c";
const EXT = "#4a5568";

function Box({ x, y, w, h, label, sub, stroke, fill }: { x: number; y: number; w: number; h: number; label: string; sub: string; stroke: string; fill: string }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={6} fill={fill} stroke={stroke} strokeWidth={1.5} />
      <text x={x + 12} y={y + 22} fontSize={14} fontWeight={600} fill={INK}>{label}</text>
      <text x={x + 12} y={y + 41} fontSize={12} fill="#4a5568">{sub}</text>
    </g>
  );
}

const Arrow = ({ x1, y1, x2, y2, color = INK }: { x1: number; y1: number; x2: number; y2: number; color?: string }) => (
  <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={color} strokeWidth={1.5} markerEnd="url(#arrow)" />
);

/** The same parts and words as the drawing, as stacked cards: one group per domain. */
const STACK: { name: string; color: string; dashed?: boolean; steps: { label: string; sub: string; join?: boolean }[] }[] = [
  {
    name: "Target A (REAL)",
    color: A,
    steps: [
      { label: "dunnhumby raw files", sub: "REAL · US grocer, 711 days" },
      { label: "Canonical layer", sub: "12 tables, 23 checks" },
      { label: "Target A labels", sub: "REAL · [C, C+30)" },
      { label: "Target A features", sub: "REAL · day < C only" },
    ],
  },
  {
    name: "Target B (SYNTHETIC)",
    color: B,
    steps: [
      { label: "Real households + behaviour", sub: "REAL · 2,500 households" },
      { label: "Membership process", sub: "SYNTHETIC · seeded generator", join: true },
      { label: "Target B labels", sub: "SYNTHETIC · join in [s, s+90)" },
    ],
  },
  {
    name: "Separate study",
    color: EXT,
    dashed: true,
    steps: [{ label: "X5 RetailHero", sub: "EXTERNAL STUDY · another retailer, randomised SMS test; never joined to dunnhumby" }],
  },
];

export function LineageDiagram() {
  return (
    <div className="@container space-y-3">
      <ol aria-label="Data lineage" className="space-y-5 @min-[57rem]:hidden">
        {STACK.map((g) => (
          <li key={g.name} className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{g.name}</p>
            <ol className="space-y-1.5">
              {g.steps.map((s, i) => (
                <li key={s.label} className="space-y-1.5">
                  {i > 0 ? (
                    <span aria-hidden className="block text-center text-muted-foreground">
                      {s.join ? "+" : "↓"}
                    </span>
                  ) : null}
                  <div
                    className="rounded-card border border-l-4 border-border-subtle bg-surface p-3"
                    style={{ borderLeftColor: g.color, borderStyle: g.dashed ? "dashed" : undefined, borderColor: g.dashed ? g.color : undefined }}
                  >
                    <p className="font-semibold">{s.label}</p>
                    <p className="text-sm text-muted-foreground">{s.sub}</p>
                  </div>
                  {s.join ? (
                    <span aria-hidden className="block text-center text-muted-foreground">
                      ↓
                    </span>
                  ) : null}
                </li>
              ))}
            </ol>
          </li>
        ))}
      </ol>
      <div className="hidden overflow-x-auto rounded-card border border-border-subtle bg-surface p-3 @min-[57rem]:block" role="region" aria-label="Data lineage diagram" tabIndex={0}>
        <svg viewBox="0 0 960 340" className="h-auto w-full min-w-[640px]" role="img" aria-labelledby="lineage-title lineage-desc">
          <title id="lineage-title">Data lineage</title>
          <desc id="lineage-desc">
            Real dunnhumby data flows into the canonical layer and then into REAL Target A labels and features. The same real
            households and behaviour, combined with a synthetic membership process, produce SYNTHETIC Target B labels. X5
            RetailHero is a separate external uplift study with no connection to the dunnhumby data.
          </desc>
          <defs>
            <marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
              <path d="M0,0 L10,5 L0,10 z" fill={INK} />
            </marker>
          </defs>
          <Box x={10} y={30} w={210} h={56} label="dunnhumby raw files" sub="REAL · US grocer, 711 days" stroke={A} fill="#e3eef5" />
          <Box x={270} y={30} w={210} h={56} label="Canonical layer" sub="12 tables, 23 checks" stroke={INK} fill="#ffffff" />
          <Box x={530} y={30} w={200} h={56} label="Target A labels" sub="REAL · [C, C+30)" stroke={A} fill="#e3eef5" />
          <Box x={760} y={30} w={190} h={56} label="Target A features" sub="REAL · day < C only" stroke={A} fill="#e3eef5" />
          <Arrow x1={220} y1={58} x2={268} y2={58} />
          <Arrow x1={480} y1={58} x2={528} y2={58} />
          <Arrow x1={730} y1={58} x2={758} y2={58} />

          {/* 244 wide: the bold "Real households + behaviour" ran past a 210-wide box (V-09) */}
          <Box x={270} y={150} w={244} h={56} label="Real households + behaviour" sub="REAL · 2,500 households" stroke={A} fill="#e3eef5" />
          <Box x={270} y={226} w={244} h={56} label="Membership process" sub="SYNTHETIC · seeded generator" stroke={B} fill="#f0e8f4" />
          <Box x={600} y={186} w={250} h={56} label="Target B labels" sub="SYNTHETIC · join in [s, s+90)" stroke={B} fill="#f0e8f4" />
          <Arrow x1={375} y1={86} x2={375} y2={148} />
          <Arrow x1={514} y1={178} x2={598} y2={206} color={B} />
          <Arrow x1={514} y1={254} x2={598} y2={224} color={B} />

          <rect x={10} y={150} width={210} height={132} rx={6} fill="none" stroke={EXT} strokeWidth={1.5} strokeDasharray="6 4" />
          <text x={22} y={174} fontSize={14} fontWeight={600} fill={INK}>X5 RetailHero</text>
          <text x={22} y={194} fontSize={12} fill="#4a5568">EXTERNAL STUDY</text>
          <text x={22} y={212} fontSize={12} fill="#4a5568">another retailer, randomised</text>
          <text x={22} y={230} fontSize={12} fill="#4a5568">SMS test; never joined to</text>
          <text x={22} y={248} fontSize={12} fill="#4a5568">dunnhumby (no arrows)</text>
          <text x={10} y={320} fontSize={12} fill="#4a5568">Solid boxes: data in this project · dashed: separate study · blue: REAL · plum: SYNTHETIC</text>
        </svg>
      </div>
      <ul className="list-disc space-y-1 pl-5 text-sm text-muted-foreground">
        <li>Real dunnhumby data → canonical layer → Target A labels and features (REAL).</li>
        <li>Real dunnhumby households and behaviour + a seeded synthetic membership process → Target B labels (SYNTHETIC).</li>
        <li>X5 RetailHero → a separate external uplift study; never joined to dunnhumby.</li>
      </ul>
    </div>
  );
}
