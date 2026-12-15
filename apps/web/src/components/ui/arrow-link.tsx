import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Ink by default: blue belongs to Target A and plum to Target B (V-34). */
const TONES = { a: "text-target-a", b: "text-target-b-deep", plain: "text-foreground" } as const;

/** A text link with a trailing arrow: a fine underline that darkens on hover, dimmed while pressed, arrow nudge (not under reduced motion). */
export function ArrowLink({
  tone = "plain",
  className,
  children,
  ...props
}: Omit<ComponentProps<typeof Link>, "children"> & { tone?: keyof typeof TONES; children: ReactNode }) {
  return (
    <Link
      className={cn(
        "group/link inline-block py-2 font-medium underline decoration-current/30 decoration-1 underline-offset-[5px] transition-[opacity,text-decoration-color] duration-[var(--motion-fast)] hover:decoration-current active:opacity-70",
        TONES[tone],
        className,
      )}
      {...props}
    >
      {children}
      {/* a word joiner keeps the arrow on the last word's line */}
      <span aria-hidden>{"\u2060"}</span>
      <ArrowRight aria-hidden className="nudge ml-1.5 inline size-4 align-[-0.2em]" />
    </Link>
  );
}
