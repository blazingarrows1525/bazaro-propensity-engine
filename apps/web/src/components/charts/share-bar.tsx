import { fmtPct } from "@/lib/format";

/** Steps of one ink, dark to light, so the parts are told apart without hinting at Target A or B. */
const SHADES = ["bg-foreground", "bg-[#7b8794]", "bg-[#b9c1c9]", "bg-border-subtle"] as const;

/** How a whole divides, as one bar with its parts named in words. Values come from the export; nothing is computed here. */
export function ShareBar({ label, parts }: { label: string; parts: { name: string; share: number }[] }) {
  const shown = [...parts].sort((a, b) => b.share - a.share);
  return (
    <div className="space-y-2 text-sm">
      <p className="font-medium">{label}</p>
      <div aria-hidden className="flex h-3 gap-px overflow-hidden rounded-[2px]">
        {shown.map((p, i) => (
          <span key={p.name} className={`min-w-[2px] ${SHADES[Math.min(i, SHADES.length - 1)]}`} style={{ flexGrow: p.share, flexBasis: 0 }} />
        ))}
      </div>
      <ul className="flex flex-wrap gap-x-5 gap-y-1 text-muted-foreground">
        {shown.map((p, i) => (
          <li key={p.name} className="inline-flex items-center gap-2">
            <span aria-hidden className={`size-2.5 rounded-[2px] ${SHADES[Math.min(i, SHADES.length - 1)]}`} />
            {p.name} <span className="font-medium text-foreground tabular">{fmtPct(p.share, 1)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
