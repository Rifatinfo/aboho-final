import { Suspense } from "react";
import { PortalShell } from "@/components/shell/portal-shell";
import { Spinner } from "@/components/ui/spinner";

/** The shell reads the current URL and session, so it streams in behind a static loading frame. */
export default function PortalLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center text-muted" role="status">
          <Spinner className="h-6 w-6" />
        </div>
      }
    >
      <PortalShell>{children}</PortalShell>
    </Suspense>
  );
}
