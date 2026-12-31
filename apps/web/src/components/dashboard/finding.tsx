import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** One box of a page: the finding as its title, one sentence, one picture, and what to do about it. */
export function Finding({ id, title, text, todo, todoLabel = "What to do:", synthetic = false, className, children }: {
  id: string;
  title: string;
  text: ReactNode;
  /** what follows from it, in one sentence */
  todo?: ReactNode;
  todoLabel?: string;
  /** simulated data: a dashed frame */
  synthetic?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className={cn("panel flex min-w-0 flex-col gap-5 p-5 sm:p-7", synthetic && "border-2 border-dashed border-target-b", className)}>
      <div className="space-y-2">
        <h2 id={`${id}-title`} className="text-balance text-[1.6rem] font-extrabold leading-[1.1] tracking-[-0.022em] sm:text-[2rem]">{title}</h2>
        <p className="max-w-3xl text-pretty text-muted-foreground sm:text-lg">{text}</p>
      </div>
      <div className="my-auto">{children}</div>
      {todo ? (
        <p className={cn("rounded-control px-4 py-3 text-pretty sm:text-lg", synthetic ? "bg-target-b-tint" : "bg-target-a-tint")}>
          <strong>{todoLabel}</strong> {todo}
        </p>
      ) : null}
    </section>
  );
}
