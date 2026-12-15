import Link from "next/link";
import { cn } from "@/lib/utils";

/**
 * Original geometric mark: a square basket frame, a rising quarter-arc (the outcome window) and a
 * dot (the household). Bauhaus primitives only; not the logo of any real company.
 */
export function BrandMark({ className, title }: { className?: string; title?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={cn("size-8", className)} role={title ? "img" : undefined} aria-hidden={title ? undefined : true}>
      {title ? <title>{title}</title> : null}
      <rect x="3" y="9" width="20" height="20" fill="none" stroke="#14213d" strokeWidth="2.5" />
      <path d="M13 29 A16 16 0 0 1 29 13" fill="none" stroke="#c08a2a" strokeWidth="3" strokeLinecap="square" />
      <circle cx="25" cy="7" r="3.5" fill="#2a6f97" />
    </svg>
  );
}

export function Wordmark({ href = "/", compact = false }: { href?: string; compact?: boolean }) {
  return (
    <Link href={href} className="inline-flex items-center gap-2.5 rounded-control" aria-label={compact ? "Bazaro Propensity Engine, home" : undefined}>
      <BrandMark className="shrink-0" />
      {compact ? null : (
        <span className="whitespace-nowrap leading-tight">
          <span className="block font-display text-[0.95rem] font-semibold tracking-tight">Bazaro</span>{" "}
          <span className="block text-[0.7rem] text-muted-foreground">Propensity Engine</span>
        </span>
      )}
    </Link>
  );
}
