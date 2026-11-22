import Link from "next/link";
import { BrandMark } from "@/components/shell/brand";

export default function NotFound() {
  return (
    <main id="main" className="mx-auto flex min-h-dvh max-w-xl flex-col justify-center gap-5 px-6 py-16">
      <BrandMark className="size-10" />
      <p className="eyebrow text-muted-foreground">404</p>
      <h1 className="text-3xl font-semibold">This page does not exist</h1>
      <p className="text-muted-foreground">
        The address may be mistyped, or the page may not be part of this research prototype.
      </p>
      <div className="flex flex-wrap gap-3 text-sm">
        <Link className="font-medium text-target-a underline" href="/">Home</Link>
        <Link className="font-medium text-target-a underline" href="/app/overview">Workspace overview</Link>
        <Link className="font-medium text-target-a underline" href="/methodology">Methodology</Link>
      </div>
    </main>
  );
}
