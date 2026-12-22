import type { CSSProperties, ReactNode } from "react";
import type { ProductId } from "@/components/stage/cast";
import { HeaderSlot } from "@/components/stage/slot";
import { StageProvider } from "@/components/stage/stage-provider";
import type { StageData } from "@/components/stage/stage";

const NOTHING: StageData = { rates: null, tenths: null, layerNames: [] };

/** The top of a page on the public site: one coloured aisle, its title in big type, three groceries beside it, or under it on narrow screens. */
export function PageTop({ title, lead, ground, cast, children }: { title: string; lead: ReactNode; ground: "mint" | "sky" | "salmon" | "lilac"; cast: readonly ProductId[]; children?: ReactNode }) {
  return (
    <header data-awning="" className="aisle overflow-x-clip" style={{ "--ground": `var(--${ground})`, "--from": "var(--surface)" } as CSSProperties}>
      <div className="relative mx-auto max-w-[1280px] px-4 pb-12 pt-16 sm:px-6 lg:pb-16 lg:pt-20">
        <div className="stage-text max-w-3xl space-y-5 xl:max-w-[64%]">
          <h1 className="display-lg">{title}</h1>
          <div className="lead">{lead}</div>
          {children}
        </div>
        <HeaderSlot cast={cast} className="-mb-6 mt-4 h-44 sm:h-52 sm:max-w-md xl:absolute! xl:bottom-3 xl:right-0 xl:top-12 xl:m-0 xl:h-auto xl:w-[34%] xl:max-w-none" />
      </div>
    </header>
  );
}

/** A public page with a PageTop: it carries the scene that the groceries play in, on wide screens only. */
export function PageStage({ children }: { children: ReactNode }) {
  return (
    <StageProvider data={NOTHING} wideOnly>
      {children}
    </StageProvider>
  );
}
