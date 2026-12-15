import { CheckCircle2, CircleX } from "lucide-react";

/** The integrity checks of either pipeline, in one style (V-29): pass or fail in words for screen readers, then the check. */
export function CheckList({ checks }: { checks: readonly { check: string; passed: boolean; detail?: string | null }[] }) {
  return (
    <ul className="grid gap-x-8 text-sm sm:grid-cols-2">
      {checks.map((c) => (
        <li key={c.check} className="flex gap-2.5 border-b border-border-subtle py-2">
          {c.passed ? (
            <CheckCircle2 aria-hidden className="mt-0.5 size-4 shrink-0 text-success" />
          ) : (
            <CircleX aria-hidden className="mt-0.5 size-4 shrink-0 text-danger" />
          )}
          <span className="min-w-0 [overflow-wrap:anywhere]">
            <span className="sr-only">{c.passed ? "Passed: " : "Failed: "}</span>
            <span className="font-mono text-[0.8125rem]">{c.check}</span>
            {c.detail ? <span className="text-muted-foreground"> — {c.detail}</span> : null}
          </span>
        </li>
      ))}
    </ul>
  );
}
