import Link from "next/link";
import { SiteShell } from "@/components/shell/site-shell";

/** Any unknown address, in the site's own header and footer so it reads as part of the site (V-18). */
export default function NotFound() {
  return (
    <SiteShell>
      <div className="mx-auto flex max-w-xl flex-col gap-5 px-6 py-24">
        <p className="eyebrow text-muted-foreground">404</p>
        <h1 className="text-3xl font-semibold">This page does not exist</h1>
        <p className="text-muted-foreground">
          The address may be mistyped, or the page may not be part of this research prototype.
        </p>
        <div className="flex flex-wrap gap-3 text-sm">
          <Link className="font-medium text-target-a underline" href="/">Home</Link>
          <Link className="font-medium text-target-a underline" href="/app/overview">Workspace overview</Link>
          <Link className="font-medium text-target-a underline" href="/methodology">How it works</Link>
        </div>
      </div>
    </SiteShell>
  );
}
