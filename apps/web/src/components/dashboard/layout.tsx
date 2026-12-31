import type { ReactNode } from "react";
import type { ProductId } from "@/components/stage/cast";
import { HeaderSlot } from "@/components/stage/slot";
import { cn } from "@/lib/utils";

const GROUNDS = { leaf: "bg-leaf on-dark text-white", sky: "bg-sky", mint: "bg-mint", salmon: "bg-salmon", lilac: "bg-lilac", rose: "bg-rose" } as const;

/**
 * Every page opens as a market stall: a striped awning, the page's own colour, its title, one sentence, and three
 * groceries on the counter. The groceries of the simulated page are hatched, like everything simulated.
 */
export function PageHeader({
  title,
  description,
  badge,
  ground,
  synthetic = false,
  cast,
}: {
  title: string;
  description: ReactNode;
  badge?: ReactNode;
  ground: keyof typeof GROUNDS;
  /** a dashed frame, because everything on this page is simulated */
  synthetic?: boolean;
  cast: readonly ProductId[];
}) {
  return (
    <header className={cn("stall relative rounded-[1.75rem] px-5 pb-6 pt-16 sm:px-9 sm:pb-8", GROUNDS[ground], synthetic && "outline-3 -outline-offset-8 outline-dashed outline-target-b")}>
      <div className="stage-text max-w-3xl space-y-3 lg:pr-4 xl:max-w-[64%]">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
          {/* one long word may break when the text is enlarged; at its normal size nothing under 12 letters is hyphenated */}
          <h1 className="min-w-0 hyphens-auto wrap-anywhere text-[2.2rem] font-extrabold leading-[0.98] tracking-[-0.03em] [hyphenate-limit-chars:12_5_5] sm:text-5xl">{title}</h1>
          {badge}
        </div>
        <p className="lead">{description}</p>
      </div>
      <HeaderSlot cast={cast} ghosts={synthetic} className="-mb-3 -mr-5 ml-auto mt-4 hidden max-w-96 sm:-mr-9 xl:absolute! xl:bottom-2 xl:right-0 xl:m-0 xl:block xl:w-[27%] xl:max-w-none" />
    </header>
  );
}
