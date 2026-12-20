"use client";

import { XIcon } from "lucide-react";
import Link from "next/link";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useAuth } from "@/hooks/use-auth";
import { api } from "@/lib/api-client";
import { env } from "@/lib/env";
import type { ChatConversation, ChatEvent, ChatMessage, ConversationState } from "@/types/chat";
import { ChatAvatar } from "./chat-avatar";
import { previewText } from "./chat-format";

type Listener = (event: ChatEvent) => void;
type Status = "connecting" | "live" | "offline";

export interface ChatContextValue {
  enabled: boolean;
  me: string | null;
  status: Status;
  /** Null until the first load. */
  conversations: ChatConversation[] | null;
  totalUnread: number;
  /** Where the full messenger lives (/admin/messages or /writer/messages). */
  messagesHref: string;
  /** Who is typing in a conversation right now (their user id), if anyone. */
  typingIn: (conversationId: string) => string | null;
  reload: () => Promise<void>;
  /** Adds or replaces a conversation in the list (e.g. one just opened). */
  upsert: (conversation: ChatConversation) => void;
  subscribe: (listener: Listener) => () => void;
  markRead: (conversationId: string) => void;
  /** The conversation on screen: its new messages count as read, not unread. */
  setActive: (conversationId: string | null) => void;
  openWith: (userId: string) => Promise<ChatConversation>;
}

const disabled: ChatContextValue = {
  enabled: false,
  me: null,
  status: "offline",
  conversations: null,
  totalUnread: 0,
  messagesHref: "",
  typingIn: () => null,
  reload: async () => undefined,
  upsert: () => undefined,
  subscribe: () => () => undefined,
  markRead: () => undefined,
  setActive: () => undefined,
  openWith: () => Promise.reject(new Error("Chat is not available")),
};

const ChatContext = createContext<ChatContextValue>(disabled);

export const useChat = () => useContext(ChatContext);

const EVENTS = ["message", "message-update", "receipt", "typing", "presence"] as const;
const TYPING_TTL_MS = 6000;

const sortByActivity = (list: ChatConversation[]) =>
  [...list].sort((a, b) => (b.lastMessageAt ? Date.parse(b.lastMessageAt) : 0) - (a.lastMessageAt ? Date.parse(a.lastMessageAt) : 0));

/** True when this side has read everything in the conversation. */
export function readByMe(state: ConversationState, me: string) {
  const readAt = state.writerId === me ? state.writerReadAt : state.staffReadAt;
  return Boolean(!state.lastMessageAt || (readAt && Date.parse(readAt) >= Date.parse(state.lastMessageAt)));
}

/**
 * The live chat connection for the signed-in user: one Server-Sent Events
 * stream per tab, the conversation list with unread counts, typing and
 * presence. Pages and panels read it with useChat().
 */
function without<T>(record: Record<string, T>, key: string): Record<string, T> {
  if (!(key in record)) return record;
  const next = { ...record };
  delete next[key];
  return next;
}

export function ChatProvider({ enabled, messagesHref, children }: { enabled: boolean; messagesHref: string; children: ReactNode }) {
  const { user } = useAuth();
  const me = user?.id ?? null;
  const [status, setStatus] = useState<Status>("connecting");
  const [conversations, setConversations] = useState<ChatConversation[] | null>(null);
  const [typing, setTyping] = useState<Record<string, { userId: string; until: number }>>({});
  const [popup, setPopup] = useState<{ conversation: ChatConversation; message: ChatMessage } | null>(null);
  const listeners = useRef(new Set<Listener>());
  const active = useRef<string | null>(null);
  const convRef = useRef<ChatConversation[] | null>(null);
  useEffect(() => {
    convRef.current = conversations;
  }, [conversations]);

  const reload = useCallback(async () => {
    if (!enabled) return;
    try {
      const { data } = await api.get<{ items: ChatConversation[]; totalUnread: number }>("/chat/conversations");
      setConversations(data.items);
    } catch {
      // The list stays as it was; the stream retries on its own.
      setConversations((c) => c ?? []);
    }
  }, [enabled]);

  const upsert = useCallback((conversation: ChatConversation) => {
    setConversations((list) => sortByActivity([conversation, ...(list ?? []).filter((c) => c.id !== conversation.id)]));
  }, []);

  const markRead = useCallback(
    (conversationId: string) => {
      const current = convRef.current?.find((c) => c.id === conversationId);
      if (current && current.unread === 0 && me && readByMe(current.state, me)) return;
      setConversations((list) => list?.map((c) => (c.id === conversationId ? { ...c, unread: 0 } : c)) ?? list);
      void api.post(`/chat/conversations/${conversationId}/read`).catch(() => undefined);
    },
    [me],
  );

  const openWith = useCallback(
    async (userId: string) => {
      const { data } = await api.post<ChatConversation>(`/chat/with/${userId}`);
      upsert(data);
      return data;
    },
    [upsert],
  );

  const handle = useCallback(
    (event: ChatEvent) => {
      if (event.type === "message") {
        const { message, state } = event;
        const fromOther = message.senderId !== me;
        const visible = active.current === state.id && document.visibilityState === "visible";
        const known = convRef.current?.find((c) => c.id === state.id);
        if (!known) void reload();
        else {
          const next = { ...known, lastMessage: message, lastMessageAt: message.createdAt, state, unread: fromOther && !visible ? known.unread + 1 : known.unread };
          upsert(next);
          // Keep the copy current for events that arrive before the next render.
          convRef.current = sortByActivity([next, ...(convRef.current ?? []).filter((c) => c.id !== next.id)]);
          if (fromOther && active.current !== state.id) setPopup({ conversation: next, message });
        }
        if (fromOther) setTyping((t) => without(t, state.id));
      } else if (event.type === "message-update") {
        setConversations((list) => list?.map((c) => (c.lastMessage?.id === event.message.id ? { ...c, lastMessage: event.message } : c)) ?? list);
      } else if (event.type === "receipt") {
        setConversations(
          (list) =>
            list?.map((c) => (c.id === event.state.id ? { ...c, state: event.state, unread: me && readByMe(event.state, me) ? 0 : c.unread } : c)) ?? list,
        );
      } else if (event.type === "typing") {
        setTyping((t) => {
          if (!event.typing) return without(t, event.conversationId);
          return { ...t, [event.conversationId]: { userId: event.userId, until: Date.now() + TYPING_TTL_MS } };
        });
      } else if (event.type === "presence") {
        setConversations(
          (list) =>
            list?.map((c) => (c.other.id === event.userId ? { ...c, other: { ...c.other, online: event.online, lastSeenAt: event.lastSeenAt } } : c)) ?? list,
        );
      }
      for (const listener of listeners.current) listener(event);
    },
    [me, reload, upsert],
  );

  // The live stream. EventSource reconnects by itself after a dropped connection;
  // when it gives up (e.g. the session expired), the session is refreshed through
  // an ordinary API call and the stream reopened, backing off on repeated failures.
  const handleRef = useRef(handle);
  useEffect(() => {
    handleRef.current = handle;
  }, [handle]);
  useEffect(() => {
    if (!enabled) return;
    let source: EventSource | null = null;
    let retryTimer: ReturnType<typeof setTimeout> | undefined;
    let attempts = 0;
    let stopped = false;

    const open = () => {
      if (stopped) return;
      source = new EventSource(`${env.apiUrl}/chat/stream`, { withCredentials: true });
      source.addEventListener("ready", () => {
        attempts = 0;
        setStatus("live");
        void reload();
      });
      for (const type of EVENTS) {
        source.addEventListener(type, (e) => {
          try {
            handleRef.current({ type, ...JSON.parse((e as MessageEvent<string>).data) } as ChatEvent);
          } catch {
            // Ignore a malformed event.
          }
        });
      }
      source.onerror = () => {
        if (source?.readyState !== EventSource.CLOSED) {
          setStatus("connecting");
          return;
        }
        setStatus("offline");
        source.close();
        const delay = Math.min(60_000, 2000 * 2 ** attempts++);
        retryTimer = setTimeout(async () => {
          await api.get("/chat/conversations").catch(() => undefined);
          open();
        }, delay);
      };
    };

    const wake = () => {
      if (document.visibilityState === "visible" && source?.readyState === EventSource.CLOSED) {
        clearTimeout(retryTimer);
        attempts = 0;
        open();
      }
    };

    open();
    document.addEventListener("visibilitychange", wake);
    window.addEventListener("online", wake);
    return () => {
      stopped = true;
      clearTimeout(retryTimer);
      source?.close();
      document.removeEventListener("visibilitychange", wake);
      window.removeEventListener("online", wake);
    };
  }, [enabled, reload]);

  // Typing indicators expire if the "stopped typing" event never comes.
  useEffect(() => {
    const keys = Object.keys(typing);
    if (!keys.length) return;
    const next = Math.min(...keys.map((k) => typing[k].until)) - Date.now();
    const timer = setTimeout(() => setTyping((t) => Object.fromEntries(Object.entries(t).filter(([, v]) => v.until > Date.now()))), Math.max(0, next) + 50);
    return () => clearTimeout(timer);
  }, [typing]);

  useEffect(() => {
    if (!popup) return;
    const timer = setTimeout(() => setPopup(null), 6000);
    return () => clearTimeout(timer);
  }, [popup]);

  const typingIn = useCallback((conversationId: string) => typing[conversationId]?.userId ?? null, [typing]);
  const subscribe = useCallback((listener: Listener) => {
    listeners.current.add(listener);
    return () => void listeners.current.delete(listener);
  }, []);
  const setActive = useCallback((conversationId: string | null) => {
    active.current = conversationId;
    if (conversationId) setPopup((p) => (p?.conversation.id === conversationId ? null : p));
  }, []);

  const totalUnread = useMemo(() => (conversations ?? []).reduce((n, c) => n + c.unread, 0), [conversations]);

  const value = useMemo<ChatContextValue>(
    () =>
      enabled
        ? { enabled, me, status, conversations, totalUnread, messagesHref, typingIn, reload, upsert, subscribe, markRead, setActive, openWith }
        : disabled,
    [enabled, me, status, conversations, totalUnread, messagesHref, typingIn, reload, upsert, subscribe, markRead, setActive, openWith],
  );

  return (
    <ChatContext.Provider value={value}>
      {children}
      {enabled && popup && (
        <div className="fixed bottom-5 right-5 z-[150] w-[22rem] max-w-[calc(100vw-2.5rem)] animate-[chat-pop_.18s_ease-out]" role="status" aria-live="polite">
          <div className="relative flex gap-3 rounded-xl border border-line bg-surface p-3 pr-9 shadow-[0_18px_44px_-18px_rgba(20,35,42,0.5)]">
            <Link href={`${messagesHref}?c=${popup.conversation.id}`} onClick={() => setPopup(null)} className="flex min-w-0 flex-1 gap-3">
              <ChatAvatar user={popup.conversation.other} size={40} />
              <span className="min-w-0">
                <span className="block truncate text-[13.5px] font-semibold text-ink">{popup.conversation.other.name}</span>
                <span className="mt-0.5 line-clamp-2 font-bn text-[13px] leading-snug text-ink-2">{previewText(popup.message, me)}</span>
              </span>
            </Link>
            <button type="button" aria-label="Dismiss" onClick={() => setPopup(null)} className="absolute right-2 top-2 rounded-full p-1 text-faint hover:bg-line-soft hover:text-ink">
              <XIcon className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}
    </ChatContext.Provider>
  );
}
