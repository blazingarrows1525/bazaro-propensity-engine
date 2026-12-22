import Link from "next/link";
import { FileLock2 } from "lucide-react";
import type { ReactNode } from "react";
import { PageHeader, Panel, Section } from "@/components/dashboard/layout";

/**
 * Shown in public builds (BAZARO_DATA_PUBLICATION not "full"): the source dataset's terms do not
 * clearly allow publishing results derived from it, so no derived number is included in this
 * build at all. Nothing on the page pretends to be data.
 */
export function WithheldNotice({ children }: { children?: ReactNode }) {
  return (
    <div role="note" aria-label="Results withheld" className="flex gap-4 rounded-card bg-surface px-5 py-5 text-foreground">
      <FileLock2 aria-hidden className="mt-0.5 size-5 shrink-0 text-foreground" />
      <div className="space-y-2">
        <p className="text-lg font-bold">Dataset-derived results are not published on this public site</p>
        <p className="text-muted-foreground">
          The analysis is built on dunnhumby&apos;s <i>The Complete Journey</i>, provided for research and non-commercial use. Its
          terms do not clearly cover publishing results derived from it, so this public build contains no numbers, charts or
          tables computed from the data until the data owner&apos;s permission is confirmed. The complete workspace runs in the
          project&apos;s local Docker build.
        </p>
        {children}
      </div>
    </div>
  );
}

export function WithheldPage({
  eyebrow,
  title,
  badges,
  description,
  contents,
  extra,
  tabs,
}: {
  eyebrow: string;
  title: string;
  badges?: ReactNode;
  description: ReactNode;
  /** What this page shows in the local build (plain descriptions, no values). */
  contents: string[];
  extra?: ReactNode;
  /** the tabs of the pages it belongs to */
  tabs?: ReactNode;
}) {
  return (
    <div className="space-y-10">
      {tabs}
      <PageHeader eyebrow={eyebrow} title={title} badges={badges} description={description} />
      <WithheldNotice />
      {extra}
      <Section id="contents" title="What this page shows in the local build">
        <Panel>
          <ul className="list-disc space-y-1.5 pl-5">
            {contents.map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ul>
        </Panel>
      </Section>
      <p>
        How the evidence is built and where it stops is explained in the{" "}
        <Link href="/methodology" className="font-medium text-target-a underline">methodology</Link>.
      </p>
    </div>
  );
}
