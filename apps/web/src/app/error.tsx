"use client";

import { ErrorState } from "@/components/feedback/states";
import { Button } from "@/components/ui/button";

// A generic message only: no stack trace or internal detail reaches the page.
export default function RouteError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main id="main" className="mx-auto max-w-2xl px-6 py-16">
      <ErrorState
        title="Something went wrong on this page"
        action={
          <Button variant="secondary" size="sm" onClick={reset}>
            Try again
          </Button>
        }
      >
        The page could not be shown. Other pages are not affected. If this keeps happening in the local Docker build,
        check the web container logs with <code>docker compose logs web</code>.
      </ErrorState>
    </main>
  );
}
