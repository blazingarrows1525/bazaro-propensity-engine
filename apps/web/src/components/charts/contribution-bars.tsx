import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { featureName } from "@/lib/feature-names";
import { fmtSigned } from "@/lib/format";
import { toneColor } from "./chart-format";

export interface Contribution {
  feature: string;
  value: number | string | null;
  contribution: number;
  direction: "raises" | "lowers";
}

/**
 * Feature contributions either side of zero: right raises the score, left lowers it. Direction is said
 * in words and by an arrow as well as by side and colour. Lowering is slate, not amber: a lower score is
 * not a warning. Lengths are shares of the largest contribution shown. In a narrow column the bar moves
 * under its name.
 */
export function ContributionBars({
  caption,
  rows,
  tone,
  inputLabel,
}: {
  caption: string;
  rows: Contribution[];
  tone: "a" | "b";
  /** what the value after "=" is, when it needs saying */
  inputLabel?: string;
}) {
  const max = Math.max(...rows.map((r) => Math.abs(r.contribution)), 0) || 1;
  const grid = "grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1.5 @min-[38rem]:grid-cols-[minmax(0,15rem)_minmax(0,1fr)_8.5rem] @min-[56rem]:grid-cols-[minmax(0,23rem)_minmax(0,1fr)_8.5rem]";
  const bar = "col-span-2 row-start-2 @min-[38rem]:col-span-1 @min-[38rem]:col-start-2 @min-[38rem]:row-start-1";
  return (
    <div className="@container space-y-1">
      <p className="text-sm font-medium">{caption}</p>
      <div aria-hidden className={`${grid} border-b border-foreground pb-1.5 text-sm text-muted-foreground`}>
        <span>Feature{inputLabel ? ` = ${inputLabel}` : ""}</span>
        <span className={`${bar} flex justify-between`}>
          <span>← lowers</span>
          <span>raises →</span>
        </span>
        <span className="text-right">Log-odds</span>
      </div>
      <ul>
        {rows.map((r) => {
          const up = r.direction === "raises";
          return (
            <li key={r.feature} data-contribution={r.direction} className={`${grid} border-b border-border-subtle py-2 text-sm`}>
              <span className="min-w-0">
                <span className="block text-base font-semibold leading-snug">{featureName(r.feature)}</span>
                <span className="text-sm text-muted-foreground tabular [overflow-wrap:anywhere]">
                  {featureName(r.feature) === r.feature ? null : <code>{r.feature} </code>}= {r.value === null ? "missing" : String(r.value)}
                </span>
              </span>
              <span className="text-right">
                <span className="inline-flex items-center gap-1 font-medium tabular">
                  {up ? <ArrowUpRight aria-hidden className="size-3.5" /> : <ArrowDownRight aria-hidden className="size-3.5 text-muted-foreground" />}
                  {fmtSigned(r.contribution)}
                </span>{" "}
                <span className="block whitespace-nowrap text-sm text-muted-foreground">{r.direction} the score</span>
              </span>
              <span aria-hidden className={`${bar} relative block h-4`}>
                <span className="absolute -inset-y-1 left-1/2 w-px bg-border-control" />
                <span
                  data-bar
                  className={`absolute inset-y-0 transition-[width] duration-[var(--motion-spring)] ease-[var(--ease-spring)] ${up ? "left-1/2 rounded-r-[4px]" : "right-1/2 rounded-l-[4px]"} ${up && tone === "b" ? "hatched" : ""}`}
                  style={{ width: `${((Math.abs(r.contribution) / max) * 50).toFixed(2)}%`, ...(up && tone === "b" ? {} : { background: toneColor(up ? tone : "neutral") }) }}
                />
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
