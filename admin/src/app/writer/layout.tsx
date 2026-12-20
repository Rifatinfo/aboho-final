import type { Metadata } from "next";
import { Suspense } from "react";
import { WriterShell } from "@/components/writer/writer-shell";
import { Spinner } from "@/components/ui/spinner";

export const metadata: Metadata = { title: { default: "Writer studio", template: "%s · আবহ Writer studio" } };

/** The writer workspace: its own shell, behind the same sign-in as the admin portal. */
export default function WriterLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center text-muted" role="status">
          <Spinner className="h-6 w-6" />
        </div>
      }
    >
      <WriterShell>{children}</WriterShell>
    </Suspense>
  );
}
