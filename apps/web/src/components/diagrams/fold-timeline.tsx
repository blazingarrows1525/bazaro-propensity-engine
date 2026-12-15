import { cn } from "@/lib/utils";

export interface Fold {
  name: string;
  /** first and last scoring or exposure day */
  from: number;
  to: number;
  /** the day the last outcome window closes */
  until: number;
}

/**
 * When each fold happens, on the data's own day numbers: the full bar is the days offers were made or
 * people were scored, the pale tail the days their outcomes were still being counted. Gaps between the
 * tails and the next fold are the point: nothing a model learned from overlaps what it is tested on.
 */
export function FoldTimeline({ days, rows }: { days: number; rows: { name: string; tone: "a" | "b"; folds: Fold[] }[] }) {
  const at = (d: number) => `${((d / days) * 100).toFixed(2)}%`;
  const summary = rows.map((r) => `${r.name}: ${r.folds.map((f) => `${f.name} days ${f.from} to ${f.to}`).join(", ")}`).join(". ");
  return (
    <figure className="space-y-3 rounded-card border border-border-subtle bg-surface p-4 sm:p-5">
      <figcaption className="text-sm font-medium">When each fold happens (relative days)</figcaption>
      <div role="img" aria-label={`${summary}.`} className="space-y-5">
        {rows.map((r) => (
          <div key={r.name} className="space-y-1.5">
            <p className="text-sm text-muted-foreground">{r.name}</p>
            <div className="relative h-5 border-b border-border-control">
              {r.folds.map((f) => (
                <span key={f.name}>
                  <span
                    className={cn("absolute inset-y-0.5 rounded-[2px]", r.tone === "a" ? "bg-target-a-tint" : "bg-target-b-tint")}
                    style={{ left: at(f.from), width: at(f.until - f.from) }}
                  />
                  <span
                    className={cn("absolute inset-y-0.5 rounded-[2px]", r.tone === "a" ? "bg-target-a" : "border border-dashed border-target-b bg-target-b/55")}
                    style={{ left: at(f.from), width: `max(3px, ${at(f.to - f.from)})` }}
                  />
                </span>
              ))}
            </div>
            <ul className="flex flex-wrap gap-x-5 gap-y-0.5 text-xs text-muted-foreground">
              {r.folds.map((f) => (
                <li key={f.name}>
                  <span className="font-medium text-foreground">{f.name}</span> <span className="tabular">{f.from}–{f.to}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
        <p className="flex justify-between text-xs text-muted-foreground tabular">
          <span>day 1</span>
          <span>day {days}</span>
        </p>
      </div>
      <p className="text-xs text-muted-foreground">Full bars are exposure or scoring days; pale tails are outcome windows still open.</p>
    </figure>
  );
}
