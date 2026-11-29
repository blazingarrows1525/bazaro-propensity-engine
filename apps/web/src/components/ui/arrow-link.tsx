import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";

const TONES = { a: "text-target-a", b: "text-target-b-deep", plain: "text-foreground" } as const;

/** A text link with a trailing arrow: underline on hover, dimmed while pressed, arrow nudge (not under reduced motion). */
export function ArrowLink({
  tone = "a",
  className,
  children,
  ...props
}: Omit<ComponentProps<typeof Link>, "children"> & { tone?: keyof typeof TONES; children: ReactNode }) {
  return (
    <Link
      className={cn(
        "group/link inline-flex min-h-10 items-center gap-1.5 font-medium underline-offset-4 transition-opacity duration-[var(--motion-fast)] hover:underline active:opacity-70",
        TONES[tone],
        className,
      )}
      {...props}
    >
      {children} <ArrowRight aria-hidden className="nudge size-4" />
    </Link>
  );
}
