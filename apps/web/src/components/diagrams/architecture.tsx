import { COLORS } from "@/lib/tokens";

/**
 * The system in one drawing. Ink marks the two services this project runs and grey what surrounds them:
 * blue, plum, gold and dashes keep their meanings from the rest of the site (Target A, Target B, the
 * cut-off, simulated data).
 *
 * System architecture preview: browser → Next.js (static analytics + BFF) → FastAPI → model artifacts; all in Docker.
 */
const [INK, MUTED, QUIET] = [COLORS.ink, COLORS.muted, COLORS.baseline];

interface ArchNode {
  x: number;
  y: number;
  w: number;
  h: number;
  title: string;
  sub: string[];
  accent: string;
  /** the next box in the request path (drawn as an arrow in the phone list) */
  next?: boolean;
}

/** One list of parts for both layouts: the SVG on wider screens and the stacked list on phones. */
const NODES: ArchNode[] = [
  { x: 10, y: 84, w: 160, h: 84, title: "Browser", sub: ["landing + workspace", "no API URL, no secrets"], accent: QUIET, next: true },
  {
    x: 220,
    y: 40,
    w: 250,
    h: 130,
    title: "Next.js web (apps/web)",
    sub: ["static analytics pages", "aggregate export, Zod-validated", "server-side BFF: /api/health,", "/api/models, /api/score/*"],
    accent: INK,
    next: true,
  },
  { x: 520, y: 40, w: 210, h: 112, title: "FastAPI (scoring)", sub: ["/health  /models  /score", "calibrated LightGBM", "TreeSHAP reasons"], accent: INK, next: true },
  { x: 770, y: 40, w: 180, h: 112, title: "Model artifacts", sub: ["read-only mount", "MANIFEST.json + SHA256", "never in the web image"], accent: QUIET },
  { x: 520, y: 176, w: 210, h: 56, title: "Streamlit (legacy)", sub: ["kept until parity accepted"], accent: QUIET },
];

const DESC =
  "The browser talks only to the Next.js web service. Its pages are rendered from an allowlisted aggregate export; its server-side routes forward scoring requests to the FastAPI service over the private Docker network. FastAPI loads the checksummed model bundles, which never leave the API container. All services run with Docker Compose.";

function Node({ x, y, w, h, title, sub, accent }: ArchNode) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={12} fill="#ffffff" stroke={INK} strokeWidth={2} />
      <rect x={x + 7} y={y + 12} width={5} height={h - 24} rx={2.5} fill={accent} />
      <text x={x + 18} y={y + 26} fontSize={15.5} fontWeight={800} fill={INK}>{title}</text>
      {sub.map((s, i) => (
        <text key={s} x={x + 18} y={y + 47 + i * 18} fontSize={12} fill={MUTED}>{s}</text>
      ))}
    </g>
  );
}

export function ArchitectureDiagram() {
  return (
    <>
      {/* below 1024 px (G-02, V-11): the same parts as readable stacked cards; the 980-unit drawing would
          shrink its text to about 8 px there */}
      <div className="space-y-3 lg:hidden">
        <ol aria-label="System architecture" className="space-y-2">
          {NODES.map((n) => (
            <li key={n.title} className="space-y-2">
              <div className="rounded-card border border-border-subtle border-l-4 bg-surface p-4" style={{ borderLeftColor: n.accent }}>
                <p data-node-title className="font-semibold">
                  {n.title}
                </p>
                <p className="text-sm text-muted-foreground">{/* the drawing breaks one sentence over two lines; here it is one again (N-05) */}
                  {n.sub.join(" · ").replaceAll(", · ", ", ")}</p>
              </div>
              {n.next ? (
                <span aria-hidden className="block text-center text-muted-foreground">
                  ↓
                </span>
              ) : null}
            </li>
          ))}
        </ol>
        <p className="text-sm text-muted-foreground">{DESC}</p>
      </div>

      <div className="hidden overflow-x-auto panel p-3 lg:block" role="region" aria-label="Architecture diagram" tabIndex={0}>
        <svg viewBox="0 0 980 260" className="h-auto w-full min-w-[640px]" role="img" aria-labelledby="arch-title arch-desc">
          <title id="arch-title">System architecture</title>
          <desc id="arch-desc">{DESC}</desc>
          <defs>
            <marker id="arch-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
              <path d="M0,0 L10,5 L0,10 z" fill={INK} />
            </marker>
          </defs>
          <rect x={190} y={14} width={776} height={232} rx={10} fill="none" stroke={QUIET} strokeWidth={2} />
          <text x={206} y={236} fontSize={12} fill={MUTED}>docker compose (local v1 runtime)</text>
          {NODES.map((n) => (
            <Node key={n.title} {...n} />
          ))}
          <line x1={170} y1={126} x2={218} y2={126} stroke={INK} strokeWidth={1.5} markerEnd="url(#arch-arrow)" />
          <line x1={470} y1={96} x2={518} y2={96} stroke={INK} strokeWidth={1.5} markerEnd="url(#arch-arrow)" />
          <line x1={730} y1={96} x2={768} y2={96} stroke={INK} strokeWidth={1.5} markerEnd="url(#arch-arrow)" />
          {/* G-01: two short lines centred in the 48-unit gap, below the arrow, so the label no longer runs into the FastAPI box */}
          <text x={495} y={114} fontSize={11} fill={MUTED} textAnchor="middle">private</text>
          <text x={495} y={127} fontSize={11} fill={MUTED} textAnchor="middle">network</text>
        </svg>
      </div>
    </>
  );
}
