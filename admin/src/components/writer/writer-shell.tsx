"use client";

import { BellIcon, ExternalLinkIcon, LogOutIcon, MenuIcon, MessageCircleIcon, PenLineIcon, PlusIcon, UserIcon } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { ConfirmProvider } from "@/components/ui/modal";
import { Spinner } from "@/components/ui/spinner";
import { useApi } from "@/hooks/use-api";
import { useAuth } from "@/hooks/use-auth";
import { api } from "@/lib/api-client";
import { env } from "@/lib/env";
import { setMediaBase } from "@/lib/media-endpoint";
import type { WorkNotification } from "@/types/editorial";
import type { StaffUser } from "@/types/user";
import { cn } from "@/utils/cn";
import { initials, timeAgo } from "@/utils/format";
import { NotificationIcon, notificationHref } from "@/components/editorial/notification-ui";
import { ChatProvider, useChat } from "@/components/chat/chat-provider";
import { MessagesButton } from "@/components/chat/messages-button";
import { ChatAvatar } from "@/components/chat/chat-avatar";
import { presenceLabel } from "@/components/chat/chat-format";

const navIcon = (name: string) => `/icons/nav/${name}.webp`;

interface WriterNavItem {
  label: string;
  href: string;
  icon: string;
  /** Extra paths that highlight this item. */
  match?: string[];
  exact?: boolean;
  badge?: "chat";
}

const NAV: { label: string; items: WriterNavItem[] }[] = [
  {
    label: "Workspace",
    items: [
      { label: "Dashboard", href: "/writer/dashboard", icon: navIcon("dashboard") },
      { label: "My writing", href: "/writer/content", icon: navIcon("content"), match: ["/writer/content/"] },
      { label: "Messages", href: "/writer/messages", icon: navIcon("messages"), badge: "chat" },
      { label: "Media", href: "/writer/media", icon: navIcon("media-library") },
    ],
  },
  {
    label: "Updates",
    items: [
      { label: "Notifications", href: "/writer/notifications", icon: navIcon("seo") },
      { label: "Activity", href: "/writer/activity", icon: navIcon("activity-logs") },
    ],
  },
  {
    label: "Account",
    items: [{ label: "Profile", href: "/writer/profile", icon: navIcon("users") }],
  },
];

const TITLES: Record<string, string> = {
  dashboard: "Dashboard",
  content: "My writing",
  new: "New piece",
  media: "Media",
  notifications: "Notifications",
  activity: "Activity",
  profile: "Profile",
  messages: "Messages",
};

function WriterSidebar({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const { user } = useAuth();
  const chat = useChat();
  const active = (item: WriterNavItem) => pathname === item.href || Boolean(item.match?.some((m) => pathname.startsWith(m)));
  return (
    <nav aria-label="Writer workspace" className="flex h-full flex-col bg-sidebar text-[#d5e1e5]">
      <div className="flex h-14 shrink-0 items-center justify-center gap-2 border-b border-white/10">
        <Link href="/writer/dashboard" aria-label="আবহ — Writer studio" onClick={onNavigate} className="flex items-center gap-2 rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60">
          {/* eslint-disable-next-line @next/next/no-img-element -- small static brand logo */}
          <img src="/assets/logo-white.webp" alt="আবহ" width={320} height={117} draggable={false} className="h-8 w-auto select-none" />
        </Link>
      </div>

      <div className="px-3 pt-4">
        <Link
          href="/writer/content/new"
          onClick={onNavigate}
          className="flex h-10 items-center justify-center gap-2 rounded-full bg-white text-[13.5px] font-semibold text-sidebar shadow-[0_6px_18px_-8px_rgba(0,0,0,0.5)] transition-colors hover:bg-[#e8f1f4]"
        >
          <PenLineIcon className="h-4 w-4" />
          Start writing
        </Link>
      </div>

      <div className="flex-1 overflow-y-auto py-4 scrollbar-hover">
        {NAV.map((group) => (
          <div key={group.label} className="mb-4">
            <p className="mb-1 px-5 text-[11.5px] font-medium text-[#a6bfc8]">{group.label}</p>
            <ul className="space-y-0.5 px-2">
              {group.items.map((item) => {
                const on = active(item);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={onNavigate}
                      aria-current={on ? "page" : undefined}
                      className={cn(
                        "flex items-center gap-3 rounded-full px-3 py-[7px] text-[13.5px] transition-colors",
                        on ? "bg-white text-black" : "hover:bg-white/[0.05] hover:text-white",
                      )}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element -- tiny pre-sized static icons */}
                      <img src={item.icon} alt="" width={26} height={26} decoding="async" draggable={false} className={cn("h-[26px] w-[26px] shrink-0 select-none object-contain", !on && "drop-shadow-[0_1px_1px_rgba(0,0,0,0.25)]")} />
                      <span className="truncate">{item.label}</span>
                      {item.badge === "chat" && chat.totalUnread > 0 && (
                        <span className="tnum ml-auto min-w-[20px] rounded-full bg-danger px-1.5 text-center text-[10.5px] font-semibold leading-[18px] text-white" aria-label={`${chat.totalUnread} unread`}>
                          {chat.totalUnread > 99 ? "99+" : chat.totalUnread}
                        </span>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>

      {user?.editor && <EditorCard editor={user.editor} onNavigate={onNavigate} />}
    </nav>
  );
}

/** Sidebar footer: who reviews this writer's work, whether they're online, and a quick way to message them. */
function EditorCard({ editor, onNavigate }: { editor: NonNullable<StaffUser["editor"]>; onNavigate?: () => void }) {
  const chat = useChat();
  const router = useRouter();
  const [opening, setOpening] = useState(false);
  const conversation = chat.conversations?.find((c) => c.other.id === editor.id);
  const online = conversation?.other.online ?? false;
  const presence = conversation ? presenceLabel(conversation.other) : editor.isActive ? "Reviews your work" : "Account inactive";
  const message = async () => {
    if (opening) return;
    setOpening(true);
    try {
      const id = conversation?.id ?? (await chat.openWith(editor.id)).id;
      onNavigate?.();
      router.push(`${chat.messagesHref}?c=${id}`);
    } catch {
      router.push(chat.messagesHref);
    } finally {
      setOpening(false);
    }
  };
  return (
    <div className="relative m-3 overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-white/[0.10] via-white/[0.04] to-transparent p-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]">
      <div aria-hidden="true" className="pointer-events-none absolute -right-8 -top-10 h-24 w-24 rounded-full bg-[#5fb4d1]/20 blur-2xl" />
      <p className="relative mb-2.5 text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[#a6bfc8]">Your editor</p>
      <div className="relative flex items-center gap-3">
        <span className="relative shrink-0 rounded-full bg-gradient-to-br from-white/70 to-[#5fb4d1]/60 p-[2px] shadow-[0_6px_16px_-6px_rgba(0,0,0,0.6)]">
          <span className="block rounded-full bg-sidebar p-[2px]">
            <ChatAvatar user={{ name: editor.name, avatar: editor.avatar ?? null, online: false }} size={44} showStatus={false} />
          </span>
          {online && <span className="absolute bottom-0.5 right-0.5 h-3 w-3 rounded-full border-2 border-sidebar bg-[#31a24c]" role="img" aria-label="Online" />}
        </span>
        <div className="min-w-0">
          <p className="truncate text-[14px] font-semibold leading-tight text-white" title={editor.name}>{editor.name}</p>
          <p className={cn("mt-0.5 truncate text-[11.5px]", online ? "text-[#7fd18f]" : "text-[#a6bfc8]")}>{presence}</p>
        </div>
      </div>
      <button
        type="button"
        onClick={message}
        disabled={opening || !editor.isActive}
        className="relative mt-3 flex h-8 w-full items-center justify-center gap-1.5 rounded-full bg-white/10 text-[12.5px] font-medium text-white ring-1 ring-white/15 transition-colors hover:bg-white hover:text-sidebar disabled:pointer-events-none disabled:opacity-50"
      >
        <MessageCircleIcon className="h-3.5 w-3.5" />
        Message
      </button>
    </div>
  );
}

function useOutside(open: boolean, close: () => void) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && close();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, close]);
  return ref;
}

function Bell() {
  const [open, setOpen] = useState(false);
  const ref = useOutside(open, () => setOpen(false));
  const { data, extra, reload } = useApi<WorkNotification[], { unread: number }>("/writer/notifications", { limit: 8 });
  useEffect(() => {
    const timer = setInterval(() => void reload(), 45_000);
    return () => clearInterval(timer);
  }, [reload]);
  const unread = extra.unread ?? 0;
  const markAll = async () => {
    await api.post("/writer/notifications/read", {});
    await reload();
  };
  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-label={`Notifications${unread ? `, ${unread} unread` : ""}`}
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="relative inline-flex h-8 w-8 items-center justify-center rounded-md text-muted hover:bg-line-soft hover:text-ink"
      >
        <BellIcon className="h-[18px] w-[18px]" />
        {unread > 0 && (
          <span className="tnum absolute -right-0.5 -top-0.5 min-w-4 rounded-full bg-danger px-1 text-center text-[10px] font-semibold leading-4 text-white">{unread > 99 ? "99+" : unread}</span>
        )}
      </button>
      {open && (
        <div className="absolute right-0 z-50 mt-2 w-[22rem] max-w-[calc(100vw-2rem)] overflow-hidden rounded-lg border border-line bg-surface shadow-[0_16px_40px_-16px_rgba(20,35,42,0.4)]">
          <div className="flex items-center justify-between border-b border-line-soft px-4 py-2.5">
            <p className="text-[13.5px] font-semibold">Notifications</p>
            {unread > 0 && (
              <button type="button" onClick={markAll} className="text-[12.5px] font-medium text-brand hover:underline">
                Mark all as read
              </button>
            )}
          </div>
          <ul className="max-h-96 overflow-y-auto scrollbar-thin">
            {(data ?? []).length === 0 && <li className="px-4 py-8 text-center text-[13px] text-muted">No updates yet. Your editor’s feedback will show up here.</li>}
            {(data ?? []).map((n) => (
              <li key={n.id} className="border-b border-line-soft last:border-0">
                <Link
                  href={notificationHref(n, "/writer/content")}
                  onClick={() => {
                    setOpen(false);
                    if (!n.readAt) void api.post("/writer/notifications/read", { ids: [n.id] }).then(reload);
                  }}
                  className={cn("flex gap-3 px-4 py-2.5 hover:bg-paper", !n.readAt && "bg-brand-soft/40")}
                >
                  <NotificationIcon type={n.type} />
                  <span className="min-w-0">
                    <span className="block text-[13px] leading-snug text-ink-2">{n.title}</span>
                    {n.message && <span className="mt-0.5 block truncate text-[12.5px] text-muted">{n.message}</span>}
                    <span className="mt-0.5 block text-[12px] text-faint">{timeAgo(n.createdAt)}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          <Link href="/writer/notifications" onClick={() => setOpen(false)} className="block border-t border-line-soft px-4 py-2 text-center text-[12.5px] font-medium text-brand hover:bg-paper">
            View all notifications
          </Link>
        </div>
      )}
    </div>
  );
}

function AccountMenu() {
  const { user, logout } = useAuth();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const ref = useOutside(open, () => setOpen(false));
  if (!user) return null;
  return (
    <div ref={ref} className="relative">
      <button type="button" aria-label={`Account: ${user.name}`} aria-expanded={open} onClick={() => setOpen((v) => !v)} className="flex items-center rounded-full p-0.5 transition-shadow hover:ring-2 hover:ring-line">
        {user.avatar ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={user.avatar.url} alt="" className="h-7 w-7 rounded-full object-cover" />
        ) : (
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-brand text-[11px] font-semibold text-white">{initials(user.name)}</span>
        )}
      </button>
      {open && (
        <div className="absolute right-0 z-50 mt-2 w-64 overflow-hidden rounded-lg border border-line bg-surface py-1 shadow-[0_16px_40px_-16px_rgba(20,35,42,0.4)]">
          <div className="border-b border-line-soft px-4 py-2.5">
            <p className="truncate text-[13.5px] font-medium">{user.name}</p>
            <p className="truncate text-[12.5px] text-muted">{user.email}</p>
            <p className="mt-1 text-[12px] text-faint">Writer{user.editor ? ` · works with ${user.editor.name}` : ""}</p>
          </div>
          <Link href="/writer/profile" onClick={() => setOpen(false)} className="flex items-center gap-2 px-4 py-2 text-[13.5px] hover:bg-paper">
            <UserIcon className="h-4 w-4 text-muted" /> Profile & password
          </Link>
          <a href={env.siteUrl} target="_blank" rel="noreferrer" className="flex items-center gap-2 px-4 py-2 text-[13.5px] hover:bg-paper">
            <ExternalLinkIcon className="h-4 w-4 text-muted" /> View website
          </a>
          <button
            type="button"
            onClick={async () => {
              await logout();
              router.replace("/admin/login");
            }}
            className="flex w-full items-center gap-2 px-4 py-2 text-left text-[13.5px] text-danger hover:bg-danger-soft"
          >
            <LogOutIcon className="h-4 w-4" /> Sign out
          </button>
        </div>
      )}
    </div>
  );
}

/** The writer workspace frame: its own navigation, notifications and account menu. */
export function WriterShell({ children }: { children: ReactNode }) {
  const { status, mode } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    if (status === "authenticated" && mode === "staff") router.replace("/admin/dashboard");
    else if (status === "unauthenticated" || status === "forbidden") {
      router.replace(`/admin/login?next=${encodeURIComponent(pathname)}${status === "forbidden" ? "&error=forbidden" : ""}`);
    }
  }, [status, mode, router, pathname]);

  if (status !== "authenticated" || mode !== "writer") {
    return (
      <div className="flex min-h-screen items-center justify-center text-muted" role="status">
        <Spinner className="h-6 w-6" />
        <span className="sr-only">Checking your session…</span>
      </div>
    );
  }

  // Pickers and uploads in this workspace use the writer's own media library.
  setMediaBase("/writer/media");
  const section = pathname.split("/")[2] ?? "dashboard";
  const isEditor = /^\/writer\/content\/[^/]+$/.test(pathname) && !pathname.endsWith("/new");

  return (
    <ConfirmProvider>
      <ChatProvider enabled messagesHref="/writer/messages">
      <div className="flex min-h-screen">
        <aside className="sticky top-0 hidden h-screen w-[232px] shrink-0 lg:block">
          <WriterSidebar />
        </aside>
        {mobileOpen && (
          <div className="fixed inset-0 z-[120] lg:hidden">
            <div className="absolute inset-0 bg-ink/50" onClick={() => setMobileOpen(false)} aria-hidden="true" />
            <div className="absolute inset-y-0 left-0 w-[248px]">
              <WriterSidebar onNavigate={() => setMobileOpen(false)} />
            </div>
          </div>
        )}
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-40 flex h-14 items-center gap-3 border-b border-line bg-surface/95 px-4 backdrop-blur lg:px-6">
            <button type="button" onClick={() => setMobileOpen(true)} aria-label="Open navigation" className="rounded p-1.5 text-sidebar hover:bg-line-soft lg:hidden">
              <MenuIcon className="h-6 w-6" />
            </button>
            <p className="text-[13px] text-muted">
              <span className="hidden sm:inline">Writer studio · </span>
              <span className="font-medium text-ink">{isEditor ? "Editing" : (TITLES[pathname.split("/")[3] ?? ""] ?? TITLES[section] ?? "Workspace")}</span>
            </p>
            <div className="ml-auto flex items-center gap-2">
              <Link href="/writer/content/new" className="inline-flex h-8 items-center gap-1.5 rounded-md bg-brand px-3 text-[13px] font-medium text-white hover:bg-brand-strong">
                <PlusIcon className="h-4 w-4" />
                <span className="hidden sm:inline">New piece</span>
              </Link>
              <MessagesButton />
              <Bell />
              <AccountMenu />
            </div>
          </header>
          <main className="mx-auto w-full max-w-[1400px] flex-1 px-4 py-6 lg:px-8 lg:py-8">{children}</main>
        </div>
      </div>
      </ChatProvider>
    </ConfirmProvider>
  );
}
