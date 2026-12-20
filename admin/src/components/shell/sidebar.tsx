"use client";

import { ChevronDownIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { useChat } from "@/components/chat/chat-provider";
import { useAuth } from "@/hooks/use-auth";
import { cn } from "@/utils/cn";
import { NAV, type NavItem } from "./nav";

function isActive(pathname: string, item: NavItem) {
  return pathname === item.href || pathname.startsWith(`${item.href}/`) || Boolean(item.match?.some((m) => pathname.startsWith(m)));
}

export function Sidebar({ collapsed, onNavigate }: { collapsed: boolean; onNavigate?: () => void }) {
  const pathname = usePathname();
  const { can } = useAuth();
  const chat = useChat();
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});

  return (
    <nav aria-label="Admin" className="flex h-full flex-col bg-sidebar text-[#d5e1e5]">
      <div className="flex h-14 shrink-0 items-center justify-center border-b border-white/10">
        <Link href="/admin/dashboard" aria-label="আবহ — Dashboard" className="flex items-center justify-center rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60" onClick={onNavigate}>
          {/* eslint-disable-next-line @next/next/no-img-element -- small static brand logo */}
          <img
            src="/assets/logo-white.webp"
            alt="আবহ"
            width={320}
            height={117}
            draggable={false}
            className={cn("w-auto select-none", collapsed ? "h-[18px]" : "h-9")}
          />
        </Link>
      </div>

      <div className="flex-1 overflow-y-scroll py-3 scrollbar-hover">
        {NAV.map((group) => {
          const items = group.items.filter((item) => (!item.permission || can(item.permission)) && (!item.anyPermission || item.anyPermission.some(can)));
          if (items.length === 0) return null;
          return (
            <div key={group.label} className="mb-4">
              {!collapsed && <p className="mb-1 px-5 text-[11.5px] font-medium text-[#a6bfc8]">{group.label}</p>}
              <ul className={cn("space-y-0.5", collapsed ? "px-0" : "px-2")}>
                {items.map((item) => {
                  const active = isActive(pathname, item);
                  const hasChildren = Boolean(item.children?.length) && !collapsed;
                  const open = expanded[item.href] ?? active;
                  return (
                    <li key={item.href}>
                      <div className="relative">
                        <Link
                          href={item.href}
                          onClick={onNavigate}
                          title={collapsed ? item.label : undefined}
                          aria-current={active && !hasChildren ? "page" : undefined}
                          className={cn(
                            "flex items-center gap-3 rounded-full px-3 py-[7px] text-[13.5px] transition-colors",
                            collapsed && "mx-auto h-12 w-12 justify-center px-0 py-0",
                            hasChildren && "pr-9",
                            active ? "bg-white text-black" : "hover:bg-white/[0.05] hover:text-white",
                          )}
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element -- tiny pre-sized static icons */}
                          <img
                            src={item.icon}
                            alt=""
                            width={30}
                            height={30}
                            decoding="async"
                            draggable={false}
                            className={cn("shrink-0 select-none object-contain", collapsed ? "h-[30px] w-[30px]" : "h-[26px] w-[26px]", !active && "drop-shadow-[0_1px_1px_rgba(0,0,0,0.25)]")}
                          />
                          {!collapsed && <span className="truncate">{item.label}</span>}
                          {item.badge === "chat" && chat.totalUnread > 0 && (
                            <span
                              className={cn(
                                "tnum rounded-full bg-danger text-center text-[10.5px] font-semibold leading-[18px] text-white",
                                collapsed ? "absolute right-1 top-1 min-w-[18px] px-1" : "ml-auto min-w-[20px] px-1.5",
                              )}
                              aria-label={`${chat.totalUnread} unread`}
                            >
                              {chat.totalUnread > 99 ? "99+" : chat.totalUnread}
                            </span>
                          )}
                        </Link>
                        {hasChildren && (
                          <button
                            type="button"
                            aria-label={`${open ? "Collapse" : "Expand"} ${item.label}`}
                            aria-expanded={open}
                            onClick={() => setExpanded((s) => ({ ...s, [item.href]: !open }))}
                            className={cn(
                              "absolute right-1.5 top-1/2 -translate-y-1/2 rounded-full p-1.5",
                              active ? "text-black hover:bg-black/10" : "text-[#a9c2cb] hover:bg-white/10 hover:text-white",
                            )}
                          >
                            <ChevronDownIcon className={cn("h-3.5 w-3.5 transition-transform", open && "rotate-180")} />
                          </button>
                        )}
                      </div>
                      {hasChildren && open && (
                        <ul className="mb-1 ml-[22px] mt-0.5 space-y-0.5 border-l border-white/10 pl-3">
                          {item.children!.filter((c) => !c.permission || can(c.permission)).map((child) => {
                            const childActive = pathname === child.href;
                            return (
                              <li key={child.href}>
                                <Link
                                  href={child.href}
                                  onClick={onNavigate}
                                  aria-current={childActive ? "page" : undefined}
                                  className={cn("block rounded-full px-3 py-1.5 text-[13px] transition-colors", childActive ? "bg-white/10 font-medium text-white" : "text-[#b9ced5] hover:bg-white/[0.05] hover:text-white")}
                                >
                                  {child.label}
                                </Link>
                              </li>
                            );
                          })}
                        </ul>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </div>
    </nav>
  );
}
