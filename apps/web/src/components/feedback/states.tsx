import { CircleAlert, CloudOff, ServerCog } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function ErrorState({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div role="alert" className="flex gap-3 rounded-card border border-danger/40 bg-danger-tint px-4 py-3 text-sm">
      <CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0 text-danger" />
      <div className="space-y-2">
        <p className="font-semibold text-danger">{title}</p>
        {children ? <div className="text-foreground">{children}</div> : null}
        {action}
      </div>
    </div>
  );
}

/** Used when live scoring is not configured in this build (public analytics-only mode). */
export function NotConfiguredState({ children }: { children?: ReactNode }) {
  return (
    <div role="status" className="flex gap-3 rounded-card border border-border-control bg-surface-muted px-4 py-4 text-sm">
      <ServerCog aria-hidden className="mt-0.5 size-5 shrink-0 text-muted-foreground" />
      <div className="space-y-1">
        <p className="font-semibold">Live scoring is available in the local Docker build</p>
        <div className="text-muted-foreground">
          {children ?? (
            <>
              This build serves aggregate analytics only. No model is deployed with it and no API call is made, so
              no prediction is shown. Run <code className="rounded bg-background px-1">docker compose up -d</code> to
              score feature vectors against the local FastAPI service.
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export function UnreachableState({ children }: { children?: ReactNode }) {
  return (
    <div role="status" className="flex gap-3 rounded-card border border-warning/40 bg-warning-tint px-4 py-3 text-sm">
      <CloudOff aria-hidden className="mt-0.5 size-5 shrink-0 text-warning" />
      <div className="text-foreground">{children}</div>
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={cn("animate-pulse rounded-control bg-surface-muted", className)} />;
}
