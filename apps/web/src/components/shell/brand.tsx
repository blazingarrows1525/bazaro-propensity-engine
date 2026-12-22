import Link from "next/link";
import { cn } from "@/lib/utils";

/**
 * Original mark in the own-label style: a pack with an awning top and a round b on it. Three flat shapes; not
 * the logo of any real company. src/app/icon.svg is the same drawing.
 */
export function BrandMark({ className, title }: { className?: string; title?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={cn("size-9", className)} role={title ? "img" : undefined} aria-hidden={title ? undefined : true}>
      {title ? <title>{title}</title> : null}
      <rect width="32" height="32" rx="7.5" fill="#00694a" />
      <path d="M0 7.5A7.5 7.5 0 0 1 7.5 0h17A7.5 7.5 0 0 1 32 7.5V8a4 4 0 0 1-8 0 4 4 0 0 1-8 0 4 4 0 0 1-8 0 4 4 0 0 1-8 0Z" fill="#ffb61e" />
      <path d="M10 13.5v7" stroke="#fff" strokeWidth="4.2" strokeLinecap="round" />
      <circle cx="17" cy="21.4" r="4.9" fill="none" stroke="#fff" strokeWidth="4.2" />
    </svg>
  );
}

export function Wordmark({ href = "/", compact = false }: { href?: string; compact?: boolean }) {
  return (
    <Link href={href} className="inline-flex items-center gap-2.5 rounded-control" aria-label={compact ? "Bazaro Propensity Engine, home" : undefined}>
      <BrandMark className="shrink-0" />
      {compact ? null : (
        <span className="whitespace-nowrap leading-tight">
          <span className="block text-lg font-extrabold leading-5 tracking-[-0.03em] [font-stretch:125%]">Bazaro</span>{" "}
          <span className="block text-[0.8125rem] leading-4 opacity-80">Propensity Engine</span>
        </span>
      )}
    </Link>
  );
}
