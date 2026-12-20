"use client";

import {
  BellIcon,
  ChevronRightIcon,
  ExternalLinkIcon,

  ImageIcon,
  LogOutIcon,
  MenuIcon,
  PlusIcon,
  SearchIcon,
  TagsIcon,
  UserIcon,
} from "lucide-react";
import Link from "next/link";
import { MessagesButton } from "@/components/chat/messages-button";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Modal } from "@/components/ui/modal";
import { Bn } from "@/components/ui/kit";
import { useAuth } from "@/hooks/use-auth";
import { useApi, useDebounced } from "@/hooks/use-api";
import { api } from "@/lib/api-client";
import { env } from "@/lib/env";
import type { ActivityLog, ContentSummary, ContentTypeDef, MediaRef } from "@/types/cms";
import { cn } from "@/utils/cn";
import { initials, timeAgo } from "@/utils/format";
import { describeActivity } from "@/components/activity/describe";
import { NotificationIcon, notificationHref } from "@/components/editorial/notification-ui";
import type { WorkNotification } from "@/types/editorial";
import { SEGMENT_LABELS } from "./nav";

/** URL segments that group pages but have no page of their own. */
const NOT_PAGES = ["/admin", "/admin/content/edit"];

function Breadcrumbs() {
  const pathname = usePathname();
  const parts = pathname.split("/").filter(Boolean);
  const crumbs = parts.map((part, index) => {
    const href = `/${parts.slice(0, index + 1).join("/")}`;
    const label = SEGMENT_LABELS[part] ?? (part.length > 20 ? "Details" : decodeURIComponent(part));
    return { href, label };
  });
  return (
    <nav aria-label="Breadcrumb" className="hidden min-w-0 items-center gap-1 text-[13px] md:flex">
      {crumbs.map((crumb, index) => (
        <span key={crumb.href} className="flex min-w-0 items-center gap-1">
          {index > 0 && <ChevronRightIcon className="h-3.5 w-3.5 shrink-0 text-faint" />}
          {index === crumbs.length - 1 || NOT_PAGES.includes(crumb.href) ? (
            <span className={cn("truncate", index === crumbs.length - 1 ? "font-medium text-ink" : "text-muted")}>{crumb.label}</span>
          ) : (
            <Link href={crumb.href} className="truncate text-muted hover:text-ink">
              {crumb.label}
            </Link>
          )}
        </span>
      ))}
    </nav>
  );
}

function Popover({ trigger, children, label, width = "w-80" }: { trigger: (open: boolean) => ReactNode; children: (close: () => void) => ReactNode; label: string; width?: string }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);
  return (
    <div ref={ref} className="relative">
      <button type="button" aria-label={label} aria-expanded={open} onClick={() => setOpen((v) => !v)}>
        {trigger(open)}
      </button>
      {open && (
        <div className={cn("absolute right-0 z-50 mt-2 overflow-hidden rounded-lg border border-line bg-surface shadow-[0_16px_40px_-16px_rgba(20,35,42,0.4)]", width)}>
          {children(() => setOpen(false))}
        </div>
      )}
    </div>
  );
}

function QuickCreate() {
  const { can } = useAuth();
  const { data: types } = useApi<ContentTypeDef[]>(can("content.create") ? "/cms/content/types" : null);
  if (!can("content.create")) return null;
  return (
    <Popover
      label="Create"
      width="w-72"
      trigger={() => (
        <span className="inline-flex h-8 items-center gap-1.5 rounded-md bg-brand px-3 text-[13px] font-medium text-white hover:bg-brand-strong">
          <PlusIcon className="h-4 w-4" />
          <span className="hidden sm:inline">Create</span>
        </span>
      )}
    >
      {(close) => (
        <div className="max-h-[70vh] overflow-y-auto py-1 scrollbar-thin">
          <p className="px-3 pb-1 pt-2 text-[12px] text-muted">New content</p>
          {(types ?? []).map((t) => (
            <Link key={t.type} href={`/admin/content/create?type=${t.type}`} onClick={close} className="flex items-center justify-between gap-3 px-3 py-1.5 text-[13.5px] hover:bg-paper">
              <span>{t.label}</span>
              <Bn className="text-[13px] text-muted">{t.labelBn}</Bn>
            </Link>
          ))}
          <div className="my-1 border-t border-line-soft" />
          {can("media.upload") && (
            <Link href="/admin/media/upload" onClick={close} className="flex items-center gap-2 px-3 py-1.5 text-[13.5px] hover:bg-paper">
              <ImageIcon className="h-4 w-4 text-muted" /> Upload media
            </Link>
          )}
          {can("structure.manage") && (
            <Link href="/admin/categories/create" onClick={close} className="flex items-center gap-2 px-3 py-1.5 text-[13.5px] hover:bg-paper">
              <TagsIcon className="h-4 w-4 text-muted" /> New category
            </Link>
          )}
        </div>
      )}
    </Popover>
  );
}

function Notifications() {
  const { data, reload: reloadActivity } = useApi<{ items: ActivityLog[]; unread: number; upcoming: { id: string; title: string; scheduledAt: string }[] }>("/cms/notifications");
  // Personal notifications (writers' submissions and replies) come first.
  const inbox = useApi<WorkNotification[], { unread: number }>("/cms/inbox", { limit: 5, unread: true });
  const reloadInbox = inbox.reload;
  const reload = useCallback(async () => {
    await Promise.all([reloadActivity(), reloadInbox()]);
  }, [reloadActivity, reloadInbox]);
  useEffect(() => {
    const timer = setInterval(() => void reload(), 60_000);
    return () => clearInterval(timer);
  }, [reload]);
  const personal = inbox.extra.unread ?? 0;
  const unread = (data?.unread ?? 0) + personal;
  return (
    <Popover
      label={`Notifications${unread ? `, ${unread} unread` : ""}`}
      trigger={() => (
        <span className="relative inline-flex h-8 w-8 items-center justify-center rounded-md text-muted hover:bg-line-soft hover:text-ink">
          <BellIcon className="h-[18px] w-[18px]" />
          {unread > 0 && (
            <span className="tnum absolute -right-0.5 -top-0.5 min-w-4 rounded-full bg-danger px-1 text-center text-[10px] font-semibold leading-4 text-white">{unread > 99 ? "99+" : unread}</span>
          )}
        </span>
      )}
    >
      {() => (
        <div>
          <div className="flex items-center justify-between border-b border-line-soft px-4 py-2.5">
            <p className="text-[13.5px] font-semibold">Notifications</p>
            {unread > 0 && (
              <button
                type="button"
                className="text-[12.5px] font-medium text-brand hover:underline"
                onClick={async () => {
                  await Promise.all([api.post("/cms/notifications/read"), personal > 0 ? api.post("/cms/inbox/read", {}) : null]);
                  await reload();
                }}
              >
                Mark all as read
              </button>
            )}
          </div>
          {(inbox.data ?? []).length > 0 && (
            <div className="border-b border-line-soft">
              <p className="px-4 pb-1 pt-2.5 text-[12px] font-medium text-brand">For you</p>
              <ul>
                {(inbox.data ?? []).map((n) => (
                  <li key={n.id}>
                    <Link
                      href={notificationHref(n, "/admin/reviews")}
                      onClick={() => void api.post("/cms/inbox/read", { ids: [n.id] }).then(reload)}
                      className="flex gap-3 bg-brand-soft/30 px-4 py-2 hover:bg-paper"
                    >
                      <NotificationIcon type={n.type} />
                      <span className="min-w-0">
                        <span className="block text-[13px] leading-snug text-ink-2">{n.title}</span>
                        <span className="block text-[12px] text-faint">{timeAgo(n.createdAt)}</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
              <Link href="/admin/inbox" className="block px-4 pb-2 text-[12px] font-medium text-brand hover:underline">
                Open inbox
              </Link>
            </div>
          )}
          {data?.upcoming.length ? (
            <div className="border-b border-line-soft bg-warn-soft/50 px-4 py-2.5">
              <p className="mb-1 text-[12px] font-medium text-warn">Publishing in the next 24 hours</p>
              {data.upcoming.map((u) => (
                <Link key={u.id} href={`/admin/content/edit/${u.id}`} className="block truncate py-0.5 text-[13px] hover:underline">
                  <Bn>{u.title}</Bn> <span className="text-muted">{timeAgo(u.scheduledAt)}</span>
                </Link>
              ))}
            </div>
          ) : null}
          <ul className="max-h-80 overflow-y-auto scrollbar-thin">
            {(data?.items ?? []).length === 0 && <li className="px-4 py-8 text-center text-[13px] text-muted">Nothing new from your team.</li>}
            {(data?.items ?? []).map((item) => (
              <li key={item.id} className="border-b border-line-soft px-4 py-2.5 last:border-0">
                <p className="text-[13px] leading-snug text-ink-2">{describeActivity(item)}</p>
                <p className="mt-0.5 text-[12px] text-faint">{timeAgo(item.createdAt)}</p>
              </li>
            ))}
          </ul>
          <Link href="/admin/activity-logs" className="block border-t border-line-soft px-4 py-2 text-center text-[12.5px] font-medium text-brand hover:bg-paper">
            View all activity
          </Link>
        </div>
      )}
    </Popover>
  );
}

function ProfileMenu() {
  const { user, logout } = useAuth();
  const router = useRouter();
  if (!user) return null;
  return (
    <Popover
      label={`Account: ${user.name}`}
      width="w-64"
      trigger={() => (
        <span className="flex items-center rounded-full p-0.5 transition-shadow hover:ring-2 hover:ring-line">
          {user.avatar ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={user.avatar.url} alt="" className="h-7 w-7 rounded-full object-cover" />
          ) : (
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-brand text-[11px] font-semibold text-white">{initials(user.name)}</span>
          )}
        </span>
      )}
    >
      {(close) => (
        <div className="py-1">
          <div className="border-b border-line-soft px-4 py-2.5">
            <p className="truncate text-[13.5px] font-medium">{user.name}</p>
            <p className="truncate text-[12.5px] text-muted">{user.email}</p>
          </div>
          <Link href="/admin/profile" onClick={close} className="flex items-center gap-2 px-4 py-2 text-[13.5px] hover:bg-paper">
            <UserIcon className="h-4 w-4 text-muted" /> Profile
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
    </Popover>
  );
}

interface SearchResults {
  content: ContentSummary[];
  categories: { id: string; name: string; parentId: string | null }[];
  pages: { id: string; title: string; path: string }[];
  sections: { id: string; name: string; page: string }[];
  routes: { id: string; label: string; path: string }[];
  media: (MediaRef & { originalName: string })[];
  authors: { id: string; name: string }[];
  users: { id: string; name: string; email: string }[];
}

function GlobalSearch({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [q, setQ] = useState("");
  const debounced = useDebounced(q.trim(), 250);
  const { data, loading } = useApi<SearchResults>(open && debounced ? "/cms/search" : null, { q: debounced });
  const groups: { label: string; items: { key: string; href: string; title: ReactNode; hint?: string }[] }[] = data
    ? [
        { label: "Content", items: data.content.map((c) => ({ key: c.id, href: `/admin/content/edit/${c.id}`, title: <Bn>{c.title}</Bn>, hint: `${c.typeLabel} · ${c.status.toLowerCase()}` })) },
        { label: "Categories", items: data.categories.map((c) => ({ key: c.id, href: `/admin/categories/${c.id}`, title: <Bn>{c.name}</Bn>, hint: c.parentId ? "Subcategory" : "Category" })) },
        { label: "Pages", items: data.pages.map((p) => ({ key: p.id, href: `/admin/pages/${p.id}`, title: <Bn>{p.title}</Bn>, hint: p.path })) },
        { label: "Sections", items: data.sections.map((s) => ({ key: s.id, href: `/admin/sections/${s.id}`, title: s.name, hint: s.page })) },
        { label: "Routes", items: data.routes.map((r) => ({ key: r.id, href: `/admin/routes?search=${encodeURIComponent(r.label)}`, title: <Bn>{r.label}</Bn>, hint: decodeURIComponent(r.path) })) },
        { label: "Media", items: data.media.map((m) => ({ key: m.id, href: `/admin/media?selected=${m.id}`, title: m.originalName })) },
        { label: "Authors", items: data.authors.map((a) => ({ key: a.id, href: `/admin/authors?edit=${a.id}`, title: <Bn>{a.name}</Bn> })) },
        { label: "Users", items: data.users.map((u) => ({ key: u.id, href: `/admin/users?search=${encodeURIComponent(u.email)}`, title: u.name, hint: u.email })) },
      ].filter((g) => g.items.length)
    : [];
  return (
    <Modal open={open} onClose={onClose} title="Search the CMS" size="lg">
      <div className="relative">
        <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" />
        <input
          autoFocus
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Content, categories, pages, sections, media, people…"
          className="h-11 w-full rounded-md border border-line pl-9 pr-3 text-[15px] focus:border-brand focus:outline-none focus:ring-2 focus:ring-focus/25"
        />
      </div>
      <div className="mt-4 min-h-24">
        {!debounced && <p className="py-6 text-center text-[13px] text-muted">Type to search everything you manage.</p>}
        {debounced && loading && <p className="py-6 text-center text-[13px] text-muted">Searching…</p>}
        {debounced && !loading && groups.length === 0 && <p className="py-6 text-center text-[13px] text-muted">No results for “{debounced}”.</p>}
        {groups.map((group) => (
          <div key={group.label} className="mb-4">
            <p className="mb-1 text-[12px] font-medium text-muted">{group.label}</p>
            <ul className="overflow-hidden rounded-md border border-line-soft">
              {group.items.map((item) => (
                <li key={item.key}>
                  <Link href={item.href} onClick={onClose} className="flex items-center justify-between gap-3 border-b border-line-soft px-3 py-2 last:border-0 hover:bg-paper">
                    <span className="min-w-0 truncate text-[14px]">{item.title}</span>
                    {item.hint && <span className="shrink-0 text-[12px] text-muted">{item.hint}</span>}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </Modal>
  );
}

export function Topbar({ onMenu, collapsed, onToggle }: { onMenu: () => void; collapsed: boolean; onToggle: () => void }) {
  const [searchOpen, setSearchOpen] = useState(false);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // Skip keys a focused widget already handled (Ctrl+K inserts a link in the article editor).
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k" && !e.defaultPrevented) {
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  return (
    <header className="sticky top-0 z-40 flex h-14 items-center gap-3 border-b border-line bg-surface/95 px-4 backdrop-blur lg:px-6">
      <button type="button" onClick={onMenu} aria-label="Open navigation" className="rounded p-1.5 text-sidebar hover:bg-line-soft lg:hidden">
        <MenuIcon className="h-6 w-6" />
      </button>
      <button
        type="button"
        onClick={onToggle}
        aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        className="-ml-2 hidden rounded p-1.5 text-sidebar hover:bg-line-soft lg:block"
      >
        <MenuIcon className="h-6 w-6" />
      </button>
      <Breadcrumbs />
      <div className="ml-auto flex items-center gap-2">
        <button
          type="button"
          onClick={() => setSearchOpen(true)}
          className="flex h-8 items-center gap-2 rounded-md border border-line bg-paper px-2.5 text-[13px] text-muted hover:border-ink-2/30 sm:w-56"
        >
          <SearchIcon className="h-4 w-4" />
          <span className="hidden sm:inline">Search</span>
          <kbd className="ml-auto hidden rounded border border-line bg-surface px-1 font-mono text-[11px] sm:inline">Ctrl K</kbd>
        </button>
        <QuickCreate />
        <MessagesButton />
        <Notifications />
        <ProfileMenu />
      </div>
      <GlobalSearch open={searchOpen} onClose={() => setSearchOpen(false)} />
    </header>
  );
}

