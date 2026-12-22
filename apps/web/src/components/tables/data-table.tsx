import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { ScrollRegion } from "./scroll-region";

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
    <ScrollRegion label={caption}>
      <table className="w-full border-collapse text-left text-base">
        <caption className={cn("px-4 py-3 text-left font-semibold", captionHidden && "sr-only")}>
          {caption}
        </caption>
        <thead className="bg-surface-sunken">
          <tr>
            {columns.map((c) => (
              <th
                key={c.key}
                scope="col"
                className={cn(
                  "px-4 font-semibold",
                  dense ? "py-2" : "py-2.5",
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
            <tr key={rowKey(r, i)} className="border-t border-border-subtle transition-colors duration-[var(--motion-fast)] hover:bg-surface-sunken/70">
              {columns.map((c, j) => {
                const Cell = j === 0 ? "th" : "td";
                return (
                  <Cell
                    key={c.key}
                    scope={j === 0 ? "row" : undefined}
                    className={cn(
                      "px-4 align-top tabular",
                      dense ? "py-2" : "py-2.5",
                      j === 0 ? "font-semibold" : "font-normal",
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
    </ScrollRegion>
  );
}
