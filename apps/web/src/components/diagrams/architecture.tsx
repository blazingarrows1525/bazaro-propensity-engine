/** System architecture preview: browser → Next.js (static analytics + BFF) → FastAPI → model artifacts; all in Docker. */
const INK = "#14213d";

function Node({ x, y, w, h, title, sub, accent }: { x: number; y: number; w: number; h: number; title: string; sub: string[]; accent: string }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={6} fill="#ffffff" stroke={INK} strokeWidth={1.5} />
      <rect x={x} y={y} width={6} height={h} rx={2} fill={accent} />
      <text x={x + 18} y={y + 26} fontSize={15} fontWeight={600} fill={INK}>{title}</text>
      {sub.map((s, i) => (
        <text key={s} x={x + 18} y={y + 47 + i * 18} fontSize={12} fill="#4a5568">{s}</text>
      ))}
    </g>
  );
}

export function ArchitectureDiagram() {
  return (
    <div className="overflow-x-auto rounded-card border border-border-subtle bg-surface p-3" role="region" aria-label="Architecture diagram" tabIndex={0}>
      <svg viewBox="0 0 980 260" className="h-auto w-full min-w-[640px]" role="img" aria-labelledby="arch-title arch-desc">
        <title id="arch-title">System architecture</title>
        <desc id="arch-desc">
          The browser talks only to the Next.js web service. Its pages are rendered from an allowlisted aggregate export; its server-side
          routes forward scoring requests to the FastAPI service over the private Docker network. FastAPI loads the checksummed model
          bundles, which never leave the API container. All services run with Docker Compose.
        </desc>
        <defs>
          <marker id="arch-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M0,0 L10,5 L0,10 z" fill={INK} />
          </marker>
        </defs>
        <rect x={190} y={14} width={776} height={232} rx={10} fill="none" stroke="#7b8794" strokeDasharray="6 5" />
        <text x={206} y={236} fontSize={12} fill="#4a5568">docker compose (local v1 runtime)</text>
        <Node x={10} y={84} w={160} h={84} title="Browser" sub={["landing + workspace", "no API URL, no secrets"]} accent="#8a8a8a" />
        <Node x={220} y={40} w={250} h={130} title="Next.js web (apps/web)" sub={["static analytics pages", "aggregate export, Zod-validated", "server-side BFF: /api/health,", "/api/models, /api/score/*"]} accent="#2a6f97" />
        <Node x={520} y={40} w={210} h={112} title="FastAPI (scoring)" sub={["/health  /models  /score", "calibrated LightGBM", "TreeSHAP reasons"]} accent="#14213d" />
        <Node x={770} y={40} w={180} h={112} title="Model artifacts" sub={["read-only mount", "MANIFEST.json + SHA256", "never in the web image"]} accent="#c08a2a" />
        <Node x={520} y={176} w={210} h={56} title="Streamlit (legacy)" sub={["kept until parity accepted"]} accent="#8a8a8a" />
        <line x1={170} y1={126} x2={218} y2={126} stroke={INK} strokeWidth={1.5} markerEnd="url(#arch-arrow)" />
        <line x1={470} y1={96} x2={518} y2={96} stroke={INK} strokeWidth={1.5} markerEnd="url(#arch-arrow)" />
        <line x1={730} y1={96} x2={768} y2={96} stroke={INK} strokeWidth={1.5} markerEnd="url(#arch-arrow)" />
        <text x={474} y={86} fontSize={11} fill="#4a5568">private network</text>
      </svg>
    </div>
  );
}
