import Link from "next/link";
import { HOW } from "@/lib/nav";

/** The four pages behind "How it works", as tabs on each of them. */
export function HowTabs({ here }: { here: (typeof HOW)[number]["href"] }) {
  return (
    <nav aria-label="How it works">
      <ul className="flex flex-wrap gap-x-2.5 gap-y-3 pb-1">
        {HOW.map((t) => (
          <li key={t.href}>
            <Link href={t.href} aria-current={t.href === here ? "page" : undefined} className="key key-plain min-h-11 px-4">
              {t.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
