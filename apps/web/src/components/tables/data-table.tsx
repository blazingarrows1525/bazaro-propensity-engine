import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export type Column<T> = {
  key: string;
  header: ReactNode;
  align?: "left" | "right";
  cell: (row: T) => ReactNode;
  className?: string;
};

/**
 * Semantic table with a caption. Wide tables scroll inside a labelled, focusable region so the
 * page itself never scrolls sideways.
 */
export function DataTable<T>({
  caption,
  columns,
  rows,
  rowKey,
  captionHidden = false,
  dense = false,
}: {
  caption: string;
  columns: Column<T>[];
  rows: T[];
  rowKey: (row: T, i: number) => string;
  captionHidden?: boolean;
  dense?: boolean;
}) {
  return (
    <div
      className="max-w-full overflow-x-auto rounded-card border border-border-subtle"
      role="region"
      aria-label={caption}
      tabIndex={0}
    >
      <table className="w-full border-collapse text-left text-sm">
        <caption className={cn("px-3 py-2 text-left text-sm font-medium text-muted-foreground", captionHidden && "sr-only")}>
          {caption}
        </caption>
        <thead className="bg-surface-muted">
          <tr>
            {columns.map((c) => (
              <th
                key={c.key}
                scope="col"
                className={cn(
                  "border-b border-border-subtle px-3 font-semibold text-foreground",
                  dense ? "py-1.5" : "py-2",
                  c.align === "right" && "text-right",
                  c.className,
                )}
              >
                {c.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={rowKey(r, i)} className="border-b border-border-subtle last:border-0">
              {columns.map((c, j) => {
                const Cell = j === 0 ? "th" : "td";
                return (
                  <Cell
                    key={c.key}
                    scope={j === 0 ? "row" : undefined}
                    className={cn(
                      "px-3 align-top tabular",
                      dense ? "py-1.5" : "py-2",
                      j === 0 ? "font-medium" : "font-normal",
                      c.align === "right" && "text-right",
                      c.className,
                    )}
                  >
                    {c.cell(r)}
                  </Cell>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
