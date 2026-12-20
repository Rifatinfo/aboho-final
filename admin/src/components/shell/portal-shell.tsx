"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ChatProvider } from "@/components/chat/chat-provider";
import { Sidebar } from "@/components/shell/sidebar";
import { Topbar } from "@/components/shell/topbar";
import { ConfirmProvider } from "@/components/ui/modal";
import { Spinner } from "@/components/ui/spinner";
import { useAuth } from "@/hooks/use-auth";
import { setMediaBase } from "@/lib/media-endpoint";
import { cn } from "@/utils/cn";

const COLLAPSE_KEY = "abaha-admin-sidebar-collapsed";

/** Every portal page requires a signed-in staff member. */
export function PortalShell({ children }: { children: React.ReactNode }) {
  const { status, mode, can } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  // The shell only renders after the session check (client side), so reading
  // the stored preference in the initialiser can't cause a hydration mismatch.
  const [collapsed, setCollapsed] = useState(() => typeof window !== "undefined" && window.localStorage.getItem(COLLAPSE_KEY) === "1");
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    // Writers have their own workspace.
    if (status === "authenticated" && mode === "writer") {
      router.replace("/writer/dashboard");
      return;
    }
    if (status === "unauthenticated" || status === "forbidden") {
      const next = encodeURIComponent(pathname);
      router.replace(`/admin/login?next=${next}${status === "forbidden" ? "&error=forbidden" : ""}`);
    }
  }, [status, mode, router, pathname]);

  if (status !== "authenticated" || mode !== "staff") {
    return (
      <div className="flex min-h-screen items-center justify-center text-muted" role="status">
        <Spinner className="h-6 w-6" />
        <span className="sr-only">Checking your session…</span>
      </div>
    );
  }

  setMediaBase("/cms/media");

  const toggle = () => {
    setCollapsed((v) => {
      window.localStorage.setItem(COLLAPSE_KEY, v ? "0" : "1");
      return !v;
    });
  };

  return (
    <ConfirmProvider>
      <ChatProvider enabled={can("reviews.manage") || can("writers.manage")} messagesHref="/admin/messages">
      <div className="flex min-h-screen">
        <aside className={cn("sticky top-0 hidden h-screen shrink-0 transition-[width] duration-200 lg:block", collapsed ? "w-[68px]" : "w-[220px]")}>
          <Sidebar collapsed={collapsed} />
        </aside>
        {mobileOpen && (
          <div className="fixed inset-0 z-[120] lg:hidden">
            <div className="absolute inset-0 bg-ink/50" onClick={() => setMobileOpen(false)} aria-hidden="true" />
            <div className="absolute inset-y-0 left-0 w-[240px]">
              <Sidebar collapsed={false} onNavigate={() => setMobileOpen(false)} />
            </div>
          </div>
        )}
        <div className="flex min-w-0 flex-1 flex-col">
          <Topbar onMenu={() => setMobileOpen(true)} collapsed={collapsed} onToggle={toggle} />
          <main className="mx-auto w-full max-w-[1400px] flex-1 px-4 py-6 lg:px-8 lg:py-8">{children}</main>
        </div>
      </div>
      </ChatProvider>
    </ConfirmProvider>
  );
}
