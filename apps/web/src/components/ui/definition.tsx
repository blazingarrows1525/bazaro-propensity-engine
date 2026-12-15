"use client";

import { Popover } from "radix-ui";
import { Info } from "lucide-react";
import type { ReactNode } from "react";

/**
 * Metric definition on a Radix Popover: opens on click, tap or Enter (unlike a hover tooltip, it
 * works on touch screens), closes on Escape or outside click, and returns focus to the button.
 */
export function Definition({ term, children }: { term: string; children: ReactNode }) {
  return (
    <Popover.Root>
      <Popover.Trigger
        className="inline-flex size-6 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors duration-[var(--motion-fast)] hover:bg-surface-muted hover:text-foreground active:bg-border-subtle data-[state=open]:bg-surface-muted data-[state=open]:text-foreground"
        aria-label={`Definition of ${term}`}
      >
        <Info aria-hidden className="size-4" />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          side="top"
          align="start"
          sideOffset={6}
          collisionPadding={12}
          className="z-50 max-w-xs origin-[var(--radix-popover-content-transform-origin)] rounded-card border border-border-subtle bg-surface p-3 text-sm leading-relaxed text-foreground shadow-[var(--elevation-3)] data-[state=closed]:animate-[pop-out_var(--motion-fast)_var(--ease-standard)] data-[state=open]:animate-[pop-in_var(--motion-fast)_var(--ease-standard)]"
        >
          <p className="mb-1 font-semibold">{term}</p>
          <div className="text-muted-foreground">{children}</div>
          <Popover.Arrow className="fill-surface" />
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
