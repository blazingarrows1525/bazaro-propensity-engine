"use client";

import { Dialog } from "radix-ui";
import { X } from "lucide-react";
import type { ReactNode, RefObject } from "react";
import { cn } from "@/lib/utils";

/**
 * Side sheet on Radix Dialog: focus is trapped while open, Escape closes it, and focus returns to
 * the trigger on close.
 */
export function Sheet({
  open,
  onOpenChange,
  title,
  description,
  side = "left",
  returnFocus,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  side?: "left" | "right";
  /** The button that opened the sheet; focus goes back to it on close. */
  returnFocus?: RefObject<HTMLElement | null>;
  children: ReactNode;
}) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-foreground/40 data-[state=closed]:animate-[overlay-out_var(--motion-base)_var(--ease-standard)] data-[state=open]:animate-[overlay-in_var(--motion-base)_var(--ease-standard)]" />
        <Dialog.Content
          onCloseAutoFocus={(e) => {
            if (returnFocus?.current) {
              e.preventDefault();
              returnFocus.current.focus();
            }
          }}
          className={cn(
            "fixed inset-y-0 z-50 flex w-[min(20rem,88vw)] flex-col bg-background shadow-xl outline-none",
            side === "left"
              ? "left-0 border-r border-border-subtle data-[state=closed]:animate-[sheet-out-left_var(--motion-base)_var(--ease-standard)] data-[state=open]:animate-[sheet-in-left_var(--motion-base)_var(--ease-standard)]"
              : "right-0 border-l border-border-subtle data-[state=closed]:animate-[sheet-out-right_var(--motion-base)_var(--ease-standard)] data-[state=open]:animate-[sheet-in-right_var(--motion-base)_var(--ease-standard)]",
          )}
        >
          <div className="flex items-center justify-between border-b border-border-subtle px-4 py-3">
            <Dialog.Title className="font-display text-base font-semibold">{title}</Dialog.Title>
            <Dialog.Close
              className="inline-flex size-11 items-center justify-center rounded-control hover:bg-surface-muted active:bg-border-subtle"
              aria-label="Close menu"
            >
              <X aria-hidden className="size-5" />
            </Dialog.Close>
          </div>
          {description ? <Dialog.Description className="sr-only">{description}</Dialog.Description> : null}
          <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
