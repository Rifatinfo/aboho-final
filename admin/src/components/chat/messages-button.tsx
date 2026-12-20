"use client";

import { MessageCircleIcon } from "lucide-react";
import Link from "next/link";
import { useChat } from "./chat-provider";

/** Top-bar shortcut to the messenger with the unread count. */
export function MessagesButton() {
  const chat = useChat();
  if (!chat.enabled) return null;
  const unread = chat.totalUnread;
  return (
    <Link
      href={chat.messagesHref}
      aria-label={`Messages${unread ? `, ${unread} unread` : ""}`}
      title="Messages"
      className="relative inline-flex h-8 w-8 items-center justify-center rounded-md text-muted hover:bg-line-soft hover:text-ink"
    >
      <MessageCircleIcon className="h-[18px] w-[18px]" />
      {unread > 0 && (
        <span className="tnum absolute -right-0.5 -top-0.5 min-w-4 rounded-full bg-danger px-1 text-center text-[10px] font-semibold leading-4 text-white">{unread > 99 ? "99+" : unread}</span>
      )}
    </Link>
  );
}
