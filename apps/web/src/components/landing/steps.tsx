"use client";

import { useState } from "react";
import { useStage } from "@/components/stage/stage-provider";
import { cn } from "@/lib/utils";

/**
 * The five steps of the pipeline, top to bottom like the layers of the opened carton beside them. Pointing at
 * a step, or pressing it, slides its layer out.
 */
export function Steps({ steps }: { steps: readonly (readonly [title: string, body: string])[] }) {
  const { live, setLayer } = useStage();
  const [chosen, setChosen] = useState<number | null>(null);
  const show = (i: number | null) => setLayer(i === null ? null : steps.length - 1 - i); // the carton counts from the bottom
  return (
    <ol className="space-y-3" onPointerLeave={() => show(chosen)}>
      {steps.map(([title, body], i) => (
        <li
          key={title}
          onPointerEnter={() => show(i)}
          className={cn("grid gap-x-6 gap-y-1 rounded-card p-4 transition-colors duration-[var(--motion-fast)] sm:grid-cols-[15rem_1fr] sm:items-center", chosen === i ? "bg-white" : "bg-white/45 hover:bg-white/75")}
        >
          <h3 className="text-lg font-bold">
            {live ? (
              <button
                type="button"
                aria-pressed={chosen === i}
                className="key key-plain min-h-11 w-full justify-start px-4 text-left"
                onFocus={() => show(i)}
                onBlur={() => show(chosen)}
                onClick={() => {
                  const next = chosen === i ? null : i;
                  setChosen(next);
                  show(next ?? i);
                }}
              >
                {title}
              </button>
            ) : (
              title
            )}
          </h3>
          <p>{body}</p>
        </li>
      ))}
    </ol>
  );
}
