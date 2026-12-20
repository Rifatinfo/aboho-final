"use client";

import { MessageCircleIcon, PenSquareIcon, SearchIcon, XIcon } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { Spinner } from "@/components/ui/spinner";
import { useToast } from "@/components/ui/toast";
import { api, getErrorMessage } from "@/lib/api-client";
import type { ChatContact, ChatConversation } from "@/types/chat";
import { cn } from "@/utils/cn";
import { ChatAvatar } from "./chat-avatar";
import { previewText, shortTime } from "./chat-format";
import { useChat } from "./chat-provider";
import { ChatWindow } from "./chat-window";

function ConversationRow({ conversation: c, active, me, typing, onOpen }: { conversation: ChatConversation; active: boolean; me: string | null; typing: boolean; onOpen: () => void }) {
  const unread = c.unread > 0;
  return (
    <li>
      <button
        type="button"
        onClick={onOpen}
        aria-current={active ? "true" : undefined}
        className={cn("flex w-full items-center gap-3 rounded-xl px-2.5 py-2.5 text-left transition-colors", active ? "bg-brand-soft" : "hover:bg-paper")}
      >
        <ChatAvatar user={c.other} size={48} />
        <span className="min-w-0 flex-1">
          <span className="flex items-baseline gap-2">
            <span className={cn("truncate text-[14px]", unread ? "font-semibold text-ink" : "font-medium text-ink")}>{c.other.name}</span>
            {c.lastMessageAt && <span className={cn("ml-auto shrink-0 text-[11.5px]", unread ? "font-semibold text-brand" : "text-faint")}>{shortTime(c.lastMessageAt)}</span>}
          </span>
          <span className="mt-0.5 flex items-center gap-2">
            <span className={cn("min-w-0 flex-1 truncate font-bn text-[13px]", typing ? "text-brand" : unread ? "font-semibold text-ink-2" : "text-muted")}>
              {typing ? "typing…" : c.lastMessage ? previewText(c.lastMessage, me) : <span className="font-sans italic text-faint">No messages yet</span>}
            </span>
            {unread && (
              <span className="tnum inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-brand px-1.5 text-[11px] font-semibold text-white" aria-label={`${c.unread} unread`}>
                {c.unread > 99 ? "99+" : c.unread}
              </span>
            )}
          </span>
        </span>
      </button>
    </li>
  );
}

/** Start a conversation with someone you can message (your editor, or your writers). */
function NewMessage({ onPick, onClose }: { onPick: (contact: ChatContact) => void; onClose: () => void }) {
  const [contacts, setContacts] = useState<ChatContact[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    api
      .get<ChatContact[]>("/chat/contacts")
      .then(({ data }) => setContacts(data))
      .catch((e) => setError(getErrorMessage(e)));
  }, []);
  useEffect(() => {
    const onDown = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && onClose();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [onClose]);
  const shown = (contacts ?? []).filter((c) => c.name.toLowerCase().includes(query.trim().toLowerCase()));
  return (
    <div ref={ref} className="absolute left-3 right-3 top-14 z-30 overflow-hidden rounded-xl border border-line bg-surface shadow-[0_18px_44px_-18px_rgba(20,35,42,0.5)]">
      <div className="flex items-center gap-2 border-b border-line-soft px-3 py-2">
        <span className="text-[13px] font-medium text-muted">To:</span>
        <input autoFocus value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search people" className="min-w-0 flex-1 bg-transparent text-[13.5px] outline-none placeholder:text-faint" />
        <button type="button" onClick={onClose} aria-label="Close" className="rounded-full p-1 text-faint hover:bg-line-soft hover:text-ink">
          <XIcon className="h-3.5 w-3.5" />
        </button>
      </div>
      <ul className="max-h-80 overflow-y-auto p-1.5 scrollbar-thin">
        {!contacts && !error && (
          <li className="flex justify-center py-6 text-muted">
            <Spinner className="h-4 w-4" />
          </li>
        )}
        {error && <li className="px-3 py-6 text-center text-[13px] text-danger">{error}</li>}
        {contacts && shown.length === 0 && <li className="px-3 py-6 text-center text-[13px] text-muted">{contacts.length ? "No one matches." : "There is no one you can message yet."}</li>}
        {shown.map((c) => (
          <li key={c.id}>
            <button type="button" onClick={() => onPick(c)} className="flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left hover:bg-paper">
              <ChatAvatar user={c} size={36} />
              <span className="min-w-0">
                <span className="block truncate text-[13.5px] font-medium text-ink">{c.name}</span>
                <span className="block text-[12px] text-muted">{c.roleLabel}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** The full messenger: conversations on the left, the open chat on the right (one at a time on phones). */
export function Messenger() {
  const chat = useChat();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const toast = useToast();
  const selected = params.get("c");
  const [search, setSearch] = useState("");
  const [picking, setPicking] = useState(false);

  const open = (id: string | null) => router.replace(id ? `${pathname}?c=${id}` : pathname, { scroll: false });

  const list = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (chat.conversations ?? []).filter((c) => !q || c.other.name.toLowerCase().includes(q));
  }, [chat.conversations, search]);

  // Desktop: open the most recent conversation when none is chosen.
  const first = chat.conversations?.[0]?.id ?? null;
  useEffect(() => {
    if (!selected && first && window.matchMedia("(min-width: 768px)").matches) router.replace(`${pathname}?c=${first}`, { scroll: false });
  }, [selected, first, pathname, router]);

  const pick = async (contact: ChatContact) => {
    setPicking(false);
    try {
      const conversation = await chat.openWith(contact.id);
      open(conversation.id);
    } catch (e) {
      toast.error("Could not open the chat", getErrorMessage(e));
    }
  };

  return (
    <div className="flex h-[calc(100dvh-6.5rem)] min-h-[480px] overflow-hidden rounded-xl border border-line bg-surface lg:h-[calc(100dvh-7.5rem)]">
      {/* Conversation list */}
      <aside className={cn("relative w-full shrink-0 flex-col border-r border-line-soft md:flex md:w-[320px] lg:w-[340px]", selected ? "hidden" : "flex")}>
        <div className="flex items-center justify-between px-4 pb-2 pt-4">
          <h1 className="text-[20px] font-bold tracking-tight text-ink">Chats</h1>
          <button type="button" onClick={() => setPicking((v) => !v)} aria-label="New message" title="New message" className="rounded-full bg-paper p-2 text-ink-2 hover:bg-line-soft">
            <PenSquareIcon className="h-[18px] w-[18px]" />
          </button>
        </div>
        {picking && <NewMessage onPick={(c) => void pick(c)} onClose={() => setPicking(false)} />}
        <div className="px-3 pb-2">
          <label className="flex items-center gap-2 rounded-full bg-paper px-3 py-2">
            <SearchIcon className="h-4 w-4 text-faint" />
            <span className="sr-only">Search conversations</span>
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search" className="min-w-0 flex-1 bg-transparent text-[13.5px] outline-none placeholder:text-faint" />
          </label>
        </div>
        <ul className="min-h-0 flex-1 space-y-0.5 overflow-y-auto px-2 pb-3 scrollbar-thin">
          {chat.conversations === null && (
            <li className="flex justify-center py-10 text-muted">
              <Spinner className="h-5 w-5" />
            </li>
          )}
          {chat.conversations?.length === 0 && (
            <li className="px-4 py-10 text-center">
              <MessageCircleIcon className="mx-auto h-8 w-8 text-faint" />
              <p className="mt-2 text-[13.5px] font-medium text-ink">No conversations yet</p>
              <p className="mt-1 text-[12.5px] text-muted">Start one with the pencil button above.</p>
            </li>
          )}
          {list.map((c) => (
            <ConversationRow key={c.id} conversation={c} active={c.id === selected} me={chat.me} typing={Boolean(chat.typingIn(c.id))} onOpen={() => open(c.id)} />
          ))}
        </ul>
      </aside>

      {/* Open conversation */}
      <div className={cn("min-w-0 flex-1 flex-col", selected ? "flex" : "hidden md:flex")}>
        {selected ? (
          <ChatWindow conversationId={selected} onBack={() => open(null)} className="h-full" />
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-2 text-center text-muted">
            <MessageCircleIcon className="h-10 w-10 text-faint" />
            <p className="text-[14px] font-medium text-ink">Your messages</p>
            <p className="max-w-xs text-[13px]">Pick a conversation, or start a new one.</p>
          </div>
        )}
      </div>
    </div>
  );
}
