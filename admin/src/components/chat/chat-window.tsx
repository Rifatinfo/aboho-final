"use client";

import {
  AlertCircleIcon,
  ArrowDownIcon,
  ArrowLeftIcon,
  BadgeCheckIcon,
  CheckCheckIcon,
  CheckIcon,
  CircleDashedIcon,
  ExternalLinkIcon,
  FileTextIcon,
  QuoteIcon,
  ReplyIcon,
  RotateCcwIcon,
  SendHorizontalIcon,
  SendIcon,
  XIcon,
} from "lucide-react";
import Link from "next/link";
import { Fragment, useCallback, useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import { Spinner } from "@/components/ui/spinner";
import { useToast } from "@/components/ui/toast";
import { useAuth } from "@/hooks/use-auth";
import { api, getErrorMessage } from "@/lib/api-client";
import type { ChatConversation, ChatMessage, OutgoingMessage } from "@/types/chat";
import { cn } from "@/utils/cn";
import { formatDateTime } from "@/utils/format";
import { ChatAvatar } from "./chat-avatar";
import { clockTime, dayLabel, presenceLabel, sameDay } from "./chat-format";
import { useChat } from "./chat-provider";

const PAGE = 40;
/** Messages closer together than this from the same person form one group. */
const GROUP_MS = 5 * 60 * 1000;

type Receipt = "sending" | "failed" | "sent" | "delivered" | "seen";

export interface ChatWindowProps {
  conversationId: string;
  /** Opened from a piece: new messages are tagged with it, and its tag is hidden on its own messages. */
  contentId?: string | null;
  /** A passage of the piece to attach to the next message (from the editor's selection). */
  quote?: string | null;
  onClearQuote?: () => void;
  /** Mobile messenger: back to the conversation list. */
  onBack?: () => void;
  variant?: "page" | "panel";
  /** A revision request was marked done or reopened from the chat. */
  onRequestChanged?: () => void;
  className?: string;
}

/** One conversation: header, messages, typing indicator and composer. */
export function ChatWindow(props: ChatWindowProps) {
  // A new conversation starts from a clean slate.
  return <ConversationView key={props.conversationId} {...props} />;
}

function Linkified({ text }: { text: string }) {
  const parts = text.split(/(https?:\/\/[^\s<>"']+)/g);
  return (
    <>
      {parts.map((part, i) =>
        i % 2 === 1 ? (
          <a key={i} href={part} target="_blank" rel="noreferrer noopener" className="break-all underline underline-offset-2">
            {part}
          </a>
        ) : (
          <Fragment key={i}>{part}</Fragment>
        ),
      )}
    </>
  );
}

function ReceiptIcon({ receipt }: { receipt: Receipt }) {
  if (receipt === "sending") return <CircleDashedIcon className="h-3.5 w-3.5 animate-spin text-faint [animation-duration:2.5s]" aria-label="Sending" />;
  if (receipt === "failed") return <AlertCircleIcon className="h-3.5 w-3.5 text-danger" aria-label="Not sent" />;
  if (receipt === "sent") return <CheckIcon className="h-3.5 w-3.5 text-faint" aria-label="Sent" />;
  if (receipt === "delivered") return <CheckCheckIcon className="h-3.5 w-3.5 text-faint" aria-label="Delivered" />;
  return <CheckCheckIcon className="h-3.5 w-3.5 text-[#1f7fa3]" aria-label="Seen" />;
}

const CARD = {
  SUBMISSION: { label: "Submitted for review", icon: SendIcon, tone: "border-brand/25 bg-brand-soft/60", accent: "text-brand" },
  REVISION_REQUEST: { label: "Requested changes", icon: RotateCcwIcon, tone: "border-warn/30 bg-warn-soft/70", accent: "text-warn" },
  APPROVAL: { label: "Approved", icon: BadgeCheckIcon, tone: "border-ok/25 bg-ok-soft/70", accent: "text-ok" },
} as const;

function ConversationView({ conversationId, contentId, quote, onClearQuote, onBack, variant = "page", onRequestChanged, className }: ChatWindowProps) {
  const chat = useChat();
  const { user, mode } = useAuth();
  const toast = useToast();
  const me = user?.id ?? null;
  const listed = chat.conversations?.find((c) => c.id === conversationId) ?? null;
  const [fetched, setFetched] = useState<ChatConversation | null>(null);
  const conversation = listed ?? fetched;

  const [messages, setMessages] = useState<OutgoingMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [text, setText] = useState("");
  const [replyTo, setReplyTo] = useState<ChatMessage | null>(null);
  const [atBottom, setAtBottom] = useState(true);
  const [newBelow, setNewBelow] = useState(0);
  const [highlight, setHighlight] = useState<string | null>(null);
  const [busyCard, setBusyCard] = useState<string | null>(null);

  const scrollRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const atBottomRef = useRef(true);
  const stickRef = useRef<"jump" | "smooth" | null>("jump");
  const prependRef = useRef<number | null>(null);
  const typingRef = useRef<{ sentAt: number; timer?: ReturnType<typeof setTimeout> }>({ sentAt: 0 });
  const payloads = useRef(new Map<string, { body: string; replyToId: string | null; quote: string | null }>());
  const wasLive = useRef(chat.status === "live");

  const other = conversation?.other ?? null;
  const typingUser = chat.typingIn(conversationId);
  const writerSide = conversation ? conversation.state.writerId === me : false;
  const otherReadAt = conversation ? (writerSide ? conversation.state.staffReadAt : conversation.state.writerReadAt) : null;
  const otherDeliveredAt = conversation ? (writerSide ? conversation.state.staffDeliveredAt : conversation.state.writerDeliveredAt) : null;

  const pieceHref = (id: string) => (mode === "writer" ? `/writer/content/${id}` : `/admin/reviews/${id}`);

  // ─── Loading ───────────────────────────────────────────────────────────────

  useEffect(() => {
    let cancelled = false;
    api
      .get<{ items: ChatMessage[]; hasMore: boolean }>(`/chat/conversations/${conversationId}/messages`, { query: { limit: PAGE } })
      .then(({ data }) => {
        if (cancelled) return;
        setMessages(data.items);
        setHasMore(data.hasMore);
      })
      .catch((e) => !cancelled && setError(getErrorMessage(e, "Messages could not be loaded")))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [conversationId]);

  // A conversation opened by link may not be in the list yet.
  const { upsert, setActive, markRead, subscribe } = chat;
  useEffect(() => {
    if (listed) return;
    let cancelled = false;
    api
      .get<ChatConversation>(`/chat/conversations/${conversationId}`)
      .then(({ data }) => {
        if (cancelled) return;
        setFetched(data);
        upsert(data);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [conversationId, listed, upsert]);

  useEffect(() => {
    setActive(conversationId);
    return () => setActive(null);
  }, [conversationId, setActive]);

  // After a reconnect, pick up anything sent while the stream was down.
  useEffect(() => {
    const live = chat.status === "live";
    const resumed = live && !wasLive.current;
    wasLive.current = live;
    if (!resumed) return;
    void api.get<{ items: ChatMessage[]; hasMore: boolean }>(`/chat/conversations/${conversationId}/messages`, { query: { limit: PAGE } }).then(({ data }) => {
      setMessages((list) => [...list, ...data.items.filter((n) => !list.some((m) => m.id === n.id))].sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt)));
    });
  }, [chat.status, conversationId]);

  // ─── Live events ───────────────────────────────────────────────────────────

  useEffect(
    () =>
      subscribe((event) => {
        if (event.type === "message" && event.message.conversationId === conversationId) {
          const incoming = event.message;
          const mine = incoming.senderId === me;
          if (mine || atBottomRef.current) stickRef.current = "smooth";
          else setNewBelow((n) => n + 1);
          setMessages((list) => {
            if (list.some((m) => m.id === incoming.id)) return list;
            if (mine) {
              const twin = list.findIndex((m) => m.pending && m.body === incoming.body);
              if (twin >= 0) return list.map((m, i) => (i === twin ? incoming : m));
            }
            return [...list, incoming];
          });
        } else if (event.type === "message-update") {
          setMessages((list) => list.map((m) => (m.id === event.message.id ? event.message : m)));
        }
      }),
    [subscribe, conversationId, me],
  );

  // ─── Scrolling ─────────────────────────────────────────────────────────────

  useLayoutEffect(() => {
    const el = scrollRef.current;
    if (!el || loading) return;
    if (prependRef.current !== null) {
      el.scrollTop += el.scrollHeight - prependRef.current;
      prependRef.current = null;
      return;
    }
    if (stickRef.current) {
      el.scrollTo({ top: el.scrollHeight, behavior: stickRef.current === "jump" ? "auto" : "smooth" });
      stickRef.current = null;
    }
  }, [messages, loading]);

  // Stay pinned to the latest message while the thread grows or reflows
  // (a "Seen" row, the typing dots, fonts and cards settling, a resized window).
  useEffect(() => {
    const el = scrollRef.current;
    const content = contentRef.current;
    if (!el || !content || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => {
      if (atBottomRef.current && prependRef.current === null) el.scrollTop = el.scrollHeight;
    });
    observer.observe(content);
    observer.observe(el);
    return () => observer.disconnect();
  }, [loading, error]);

  const loadOlder = useCallback(async () => {
    const oldest = messages.find((m) => !m.pending);
    if (!oldest || loadingOlder) return;
    setLoadingOlder(true);
    try {
      const { data } = await api.get<{ items: ChatMessage[]; hasMore: boolean }>(`/chat/conversations/${conversationId}/messages`, {
        query: { limit: PAGE, before: oldest.createdAt },
      });
      prependRef.current = scrollRef.current?.scrollHeight ?? null;
      setMessages((list) => [...data.items.filter((n) => !list.some((m) => m.id === n.id)), ...list]);
      setHasMore(data.hasMore);
    } catch {
      // Scrolling up again retries.
    } finally {
      setLoadingOlder(false);
    }
  }, [messages, loadingOlder, conversationId]);

  const onScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    const bottom = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
    atBottomRef.current = bottom;
    if (bottom !== atBottom) setAtBottom(bottom);
    if (bottom && newBelow) setNewBelow(0);
    if (el.scrollTop < 80 && hasMore && !loadingOlder) void loadOlder();
  };

  const toBottom = () => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
    setNewBelow(0);
  };

  const jumpTo = (id: string) => {
    const el = document.getElementById(`chat-msg-${id}`);
    if (!el) {
      toast.info("That message is further up", "Scroll up to load older messages.");
      return;
    }
    el.scrollIntoView({ behavior: "smooth", block: "center" });
    setHighlight(id);
    setTimeout(() => setHighlight((h) => (h === id ? null : h)), 1600);
  };

  // ─── Read receipts (this side) ─────────────────────────────────────────────

  const unread = conversation?.unread ?? 0;
  const lastAt = conversation?.state.lastMessageAt ?? null;
  useEffect(() => {
    if (loading || !conversation) return;
    const check = () => {
      if (document.visibilityState === "visible" && atBottomRef.current) markRead(conversationId);
    };
    check();
    document.addEventListener("visibilitychange", check);
    return () => document.removeEventListener("visibilitychange", check);
  }, [loading, conversation, conversationId, unread, lastAt, atBottom, markRead]);

  // ─── Sending ───────────────────────────────────────────────────────────────

  const typingUrl = `/chat/conversations/${conversationId}/typing`;
  const stopTyping = () => {
    clearTimeout(typingRef.current.timer);
    if (typingRef.current.sentAt) {
      typingRef.current.sentAt = 0;
      void api.post(typingUrl, { typing: false }).catch(() => undefined);
    }
  };
  const onType = (value: string) => {
    setText(value);
    if (!value.trim()) return stopTyping();
    const now = Date.now();
    if (now - typingRef.current.sentAt > 2500) {
      typingRef.current.sentAt = now;
      void api.post(typingUrl, { typing: true }).catch(() => undefined);
    }
    clearTimeout(typingRef.current.timer);
    typingRef.current.timer = setTimeout(stopTyping, 4000);
  };
  useEffect(() => () => clearTimeout(typingRef.current.timer), []);

  const deliver = async (tempId: string) => {
    const payload = payloads.current.get(tempId);
    if (!payload) return;
    try {
      const { data } = await api.post<{ message: ChatMessage; state: ChatConversation["state"] }>(`/chat/conversations/${conversationId}/messages`, {
        ...payload,
        contentId: contentId ?? null,
      });
      payloads.current.delete(tempId);
      setMessages((list) => {
        const withoutEcho = list.filter((m) => m.id !== data.message.id);
        return withoutEcho.some((m) => m.id === tempId) ? withoutEcho.map((m) => (m.id === tempId ? data.message : m)) : [...withoutEcho, data.message];
      });
      if (conversation) upsert({ ...conversation, lastMessage: data.message, lastMessageAt: data.message.createdAt, state: data.state });
    } catch (e) {
      setMessages((list) => list.map((m) => (m.id === tempId ? { ...m, pending: false, failed: true } : m)));
      toast.error("Message not sent", getErrorMessage(e));
    }
  };

  const send = () => {
    const body = text.trim();
    if (!body || !me) return;
    const tempId = `tmp-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const attached = quote?.trim().slice(0, 1000) || null;
    payloads.current.set(tempId, { body, replyToId: replyTo?.id ?? null, quote: attached });
    stickRef.current = "smooth";
    setMessages((list) => [
      ...list,
      {
        id: tempId,
        conversationId,
        senderId: me,
        senderName: user?.name ?? null,
        kind: "TEXT",
        body,
        quote: attached,
        createdAt: new Date().toISOString(),
        replyTo: replyTo ? { id: replyTo.id, body: replyTo.body, kind: replyTo.kind, senderId: replyTo.senderId, senderName: replyTo.senderName } : null,
        content: null,
        request: null,
        pending: true,
      },
    ]);
    setText("");
    setReplyTo(null);
    onClearQuote?.();
    stopTyping();
    void deliver(tempId);
    inputRef.current?.focus();
  };

  const retry = (m: OutgoingMessage) => {
    setMessages((list) => list.map((x) => (x.id === m.id ? { ...x, failed: false, pending: true } : x)));
    void deliver(m.id);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      send();
    } else if (e.key === "Escape" && replyTo) {
      setReplyTo(null);
    }
  };

  // Grow the composer with its text (up to ~6 lines).
  useLayoutEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 150)}px`;
  }, [text]);

  const startReply = (m: ChatMessage) => {
    setReplyTo(m);
    inputRef.current?.focus();
  };

  const toggleRequest = async (m: ChatMessage) => {
    if (!m.request || !m.content) return;
    const base = mode === "writer" ? `/writer/content/${m.content.id}` : `/cms/reviews/${m.content.id}`;
    setBusyCard(m.id);
    try {
      await api.post(`${base}/comments/${m.request.commentId}/resolve`, { resolved: !m.request.resolved });
      setMessages((list) => list.map((x) => (x.id === m.id && x.request ? { ...x, request: { ...x.request, resolved: !x.request.resolved } } : x)));
      onRequestChanged?.();
    } catch (e) {
      toast.error("Could not update the request", getErrorMessage(e));
    } finally {
      setBusyCard(null);
    }
  };

  // ─── Rendering ─────────────────────────────────────────────────────────────

  const receiptOf = (m: OutgoingMessage): Receipt => {
    if (m.pending) return "sending";
    if (m.failed) return "failed";
    const at = Date.parse(m.createdAt);
    if (otherReadAt && Date.parse(otherReadAt) >= at) return "seen";
    if (otherDeliveredAt && Date.parse(otherDeliveredAt) >= at) return "delivered";
    return "sent";
  };
  const lastMineId = [...messages].reverse().find((m) => m.senderId === me && !m.failed)?.id ?? null;
  const panel = variant === "panel";
  const nameOf = (m: Pick<ChatMessage, "senderId" | "senderName">) => (m.senderId === me ? "You" : (m.senderName ?? other?.name ?? "Someone"));

  return (
    <section className={cn("relative flex min-h-0 flex-col bg-surface", className)} aria-label={other ? `Chat with ${other.name}` : "Chat"}>
      {/* Header */}
      <header className={cn("flex shrink-0 items-center gap-3 border-b border-line-soft", panel ? "px-3 py-2" : "px-4 py-2.5")}>
        {onBack && (
          <button type="button" onClick={onBack} aria-label="Back to conversations" className="-ml-1 rounded-full p-1.5 text-brand hover:bg-line-soft md:hidden">
            <ArrowLeftIcon className="h-5 w-5" />
          </button>
        )}
        {other ? (
          <>
            <ChatAvatar user={other} size={panel ? 34 : 40} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-[14px] font-semibold leading-tight text-ink">{other.name}</p>
              <p className={cn("truncate text-[12px] leading-tight", other.online ? "text-[#2c8a43]" : "text-muted")}>
                {typingUser ? <span className="text-brand">typing…</span> : presenceLabel(other)}
                <span className="text-faint"> · {other.roleLabel}</span>
              </p>
            </div>
          </>
        ) : (
          <div className="h-10 flex-1" />
        )}
        {chat.status !== "live" && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-warn-soft px-2 py-0.5 text-[11.5px] font-medium text-warn" role="status">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-warn" /> {chat.status === "connecting" ? "Connecting…" : "Offline"}
          </span>
        )}
        {panel && (
          <Link href={`${chat.messagesHref}?c=${conversationId}`} title="Open in Messages" aria-label="Open in Messages" className="rounded-full p-1.5 text-muted hover:bg-line-soft hover:text-brand">
            <ExternalLinkIcon className="h-4 w-4" />
          </Link>
        )}
      </header>

      {/* Messages */}
      <div ref={scrollRef} onScroll={onScroll} className={cn("min-h-0 flex-1 overflow-y-auto scrollbar-thin", panel ? "px-3 py-3" : "px-4 py-4 sm:px-6")}>
        {loading ? (
          <div className="flex h-full items-center justify-center text-muted" role="status">
            <Spinner className="h-5 w-5" />
            <span className="sr-only">Loading messages…</span>
          </div>
        ) : error ? (
          <div className="flex h-full flex-col items-center justify-center gap-2 text-center text-[13px] text-muted">
            <AlertCircleIcon className="h-5 w-5 text-danger" />
            {error}
          </div>
        ) : (
          <div ref={contentRef}>
            {hasMore && (
              <div className="flex justify-center py-2">
                {loadingOlder ? (
                  <Spinner className="h-4 w-4 text-muted" />
                ) : (
                  <button type="button" onClick={() => void loadOlder()} className="rounded-full px-3 py-1 text-[12px] font-medium text-brand hover:bg-brand-soft">
                    Load earlier messages
                  </button>
                )}
              </div>
            )}

            {!hasMore && other && (
              <div className={cn("flex flex-col items-center text-center", panel ? "pb-4 pt-2" : "pb-6 pt-4")}>
                <ChatAvatar user={other} size={panel ? 56 : 72} showStatus={false} />
                <p className="mt-2 text-[15px] font-semibold text-ink">{other.name}</p>
                <p className="text-[12.5px] text-muted">{other.roleLabel}</p>
                {messages.length === 0 && <p className="mt-3 max-w-xs text-[13px] text-muted">No messages yet. Say hello — feedback, questions and updates about your pieces all live here.</p>}
              </div>
            )}

            {messages.map((m, i) => {
              const prev = messages[i - 1];
              const next = messages[i + 1];
              const mine = m.senderId === me;
              const newDay = !prev || !sameDay(prev.createdAt, m.createdAt);
              const card = m.kind !== "TEXT";
              const joins = (a?: OutgoingMessage, b?: OutgoingMessage) =>
                Boolean(a && b && a.senderId === b.senderId && a.kind === "TEXT" && b.kind === "TEXT" && sameDay(a.createdAt, b.createdAt) && Math.abs(Date.parse(b.createdAt) - Date.parse(a.createdAt)) < GROUP_MS);
              const groupStart = card || newDay || !joins(prev, m);
              const groupEnd = card || !joins(m, next);
              const receipt = mine ? receiptOf(m) : null;
              const showContentTag = m.content && m.content.id !== contentId;

              return (
                <Fragment key={m.id}>
                  {newDay && (
                    <div className="my-4 flex items-center gap-3 text-[11.5px] font-medium text-faint">
                      <span className="h-px flex-1 bg-line-soft" />
                      {dayLabel(m.createdAt)}
                      <span className="h-px flex-1 bg-line-soft" />
                    </div>
                  )}

                  <div
                    id={`chat-msg-${m.id}`}
                    className={cn("group flex items-end gap-2", mine ? "justify-end" : "justify-start", groupStart ? "mt-3" : "mt-[3px]")}
                  >
                    {!mine && (
                      <div className="w-7 shrink-0">{groupEnd && other && <ChatAvatar user={other} size={28} showStatus={false} />}</div>
                    )}

                    <div className={cn("flex min-w-0 flex-col", mine ? "items-end" : "items-start", card ? "w-full max-w-[min(30rem,88%)]" : "max-w-[min(34rem,78%)]")}>
                      {m.replyTo && (
                        <button
                          type="button"
                          onClick={() => jumpTo(m.replyTo!.id)}
                          className={cn("mb-[-6px] max-w-full rounded-2xl px-3 pb-3 pt-1.5 text-left text-[12px] text-muted hover:text-ink-2", "bg-line-soft/80")}
                        >
                          <span className="flex items-center gap-1 text-[11px] font-medium text-faint">
                            <ReplyIcon className="h-3 w-3" />
                            {mine ? "You" : (m.senderName ?? other?.name)} replied to {m.replyTo.senderId === me ? (mine ? "yourself" : "you") : (m.replyTo.senderName ?? "them")}
                          </span>
                          <span className="line-clamp-2 font-bn">{m.replyTo.body || "a workflow update"}</span>
                        </button>
                      )}

                      <div className={cn("relative flex max-w-full items-center gap-1", mine ? "flex-row-reverse" : "flex-row")}>
                        {card ? (
                          <WorkflowCard
                            message={m}
                            mine={mine}
                            senderLabel={nameOf(m)}
                            highlighted={highlight === m.id}
                            canToggle={Boolean(m.request && m.content)}
                            busy={busyCard === m.id}
                            onToggle={() => void toggleRequest(m)}
                            pieceHref={pieceHref}
                          />
                        ) : (
                          <div
                            title={formatDateTime(m.createdAt)}
                            className={cn(
                              "max-w-full rounded-[18px] px-3.5 py-2 text-[14px] leading-relaxed transition-shadow",
                              mine ? "bg-brand text-white" : "bg-[#eaeff1] text-ink",
                              mine ? !groupStart && "rounded-tr-[6px]" : !groupStart && "rounded-tl-[6px]",
                              mine ? !groupEnd && "rounded-br-[6px]" : !groupEnd && "rounded-bl-[6px]",
                              m.failed && "opacity-70",
                              highlight === m.id && "ring-2 ring-focus ring-offset-2",
                            )}
                          >
                            {m.quote && (
                              <span className={cn("mb-1.5 flex gap-1.5 border-l-2 pl-2 text-[12.5px]", mine ? "border-white/50 text-white/85" : "border-warn/60 text-ink-2")}>
                                <QuoteIcon className="mt-0.5 h-3 w-3 shrink-0 opacity-70" />
                                <span className="line-clamp-3 font-bn">{m.quote}</span>
                              </span>
                            )}
                            <span className="block whitespace-pre-wrap break-words font-bn">
                              <Linkified text={m.body} />
                            </span>
                          </div>
                        )}

                        {!m.pending && !m.failed && (
                          <button
                            type="button"
                            onClick={() => startReply(m)}
                            aria-label="Reply"
                            title="Reply"
                            className="shrink-0 rounded-full p-1.5 text-faint opacity-0 transition-opacity hover:bg-line-soft hover:text-ink focus:opacity-100 group-hover:opacity-100 [@media(hover:none)]:opacity-60"
                          >
                            <ReplyIcon className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>

                      {(groupEnd || m.failed) && (
                        <div className={cn("mt-1 flex items-center gap-1.5 px-1 text-[11px] text-faint", mine ? "flex-row-reverse" : "flex-row")}>
                          {receipt && <ReceiptIcon receipt={receipt} />}
                          <span>{clockTime(m.createdAt)}</span>
                          {showContentTag && (
                            <Link href={pieceHref(m.content!.id)} className="inline-flex max-w-[14rem] items-center gap-1 truncate rounded-full bg-paper px-1.5 py-px text-muted hover:text-brand">
                              <FileTextIcon className="h-3 w-3 shrink-0" />
                              <span className="truncate font-bn">{m.content!.title || "Untitled"}</span>
                            </Link>
                          )}
                          {m.failed && (
                            <button type="button" onClick={() => retry(m)} className="font-medium text-danger hover:underline">
                              Not sent · Retry
                            </button>
                          )}
                        </div>
                      )}

                      {m.id === lastMineId && receipt === "seen" && other && (
                        <span className="mt-1 flex items-center gap-1 px-1 text-[11px] text-faint">
                          <ChatAvatar user={other} size={14} showStatus={false} /> Seen {otherReadAt && clockTime(otherReadAt)}
                        </span>
                      )}
                    </div>
                  </div>
                </Fragment>
              );
            })}

            {typingUser && other && (
              <div className="mt-3 flex items-end gap-2" aria-live="polite">
                <ChatAvatar user={other} size={28} showStatus={false} />
                <div className="flex items-center gap-1 rounded-[18px] bg-[#eaeff1] px-3.5 py-3" aria-label={`${other.name} is typing`}>
                  {[0, 1, 2].map((d) => (
                    <span key={d} className="h-1.5 w-1.5 animate-[chat-dot_1.2s_ease-in-out_infinite] rounded-full bg-muted" style={{ animationDelay: `${d * 0.15}s` }} />
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {newBelow > 0 && !atBottom && (
        <button
          type="button"
          onClick={toBottom}
          className="absolute bottom-[4.75rem] left-1/2 z-10 inline-flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-brand px-3 py-1.5 text-[12.5px] font-medium text-white shadow-lg hover:bg-brand-strong"
        >
          <ArrowDownIcon className="h-3.5 w-3.5" />
          {newBelow} new message{newBelow > 1 ? "s" : ""}
        </button>
      )}
      {newBelow === 0 && !atBottom && !loading && (
        <button type="button" onClick={toBottom} aria-label="Jump to latest" className="absolute bottom-[4.75rem] right-4 z-10 rounded-full border border-line bg-surface p-2 text-muted shadow-md hover:text-brand">
          <ArrowDownIcon className="h-4 w-4" />
        </button>
      )}

      {/* Composer */}
      <div className={cn("shrink-0 border-t border-line-soft", panel ? "p-2" : "p-3")}>
        {replyTo && (
          <div className="mb-2 flex items-start gap-2 rounded-lg bg-paper px-3 py-2">
            <ReplyIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand" />
            <div className="min-w-0 flex-1 text-[12.5px]">
              <p className="font-medium text-ink-2">Replying to {replyTo.senderId === me ? "yourself" : (replyTo.senderName ?? other?.name)}</p>
              <p className="truncate font-bn text-muted">{replyTo.body || (replyTo.content?.title ?? "a workflow update")}</p>
            </div>
            <button type="button" onClick={() => setReplyTo(null)} aria-label="Cancel reply" className="rounded-full p-1 text-faint hover:bg-line-soft hover:text-ink">
              <XIcon className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
        {quote && (
          <div className="mb-2 flex items-start gap-2 rounded-lg border-l-2 border-warn bg-warn-soft/60 px-3 py-2">
            <QuoteIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-warn" />
            <p className="line-clamp-2 min-w-0 flex-1 font-bn text-[12.5px] text-ink-2">{quote}</p>
            {onClearQuote && (
              <button type="button" onClick={onClearQuote} aria-label="Remove quote" className="rounded-full p-1 text-faint hover:bg-line-soft hover:text-ink">
                <XIcon className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        )}
        <div className="flex items-end gap-2">
          <label htmlFor={`chat-input-${conversationId}`} className="sr-only">
            Message {other?.name}
          </label>
          <textarea
            id={`chat-input-${conversationId}`}
            ref={inputRef}
            rows={1}
            value={text}
            disabled={!conversation || Boolean(error)}
            onChange={(e) => onType(e.target.value)}
            onKeyDown={onKeyDown}
            onBlur={stopTyping}
            maxLength={4000}
            placeholder={other ? `Message ${other.name.split(" ")[0]}…` : "Write a message…"}
            className="max-h-[150px] min-h-10 flex-1 resize-none rounded-[20px] border border-transparent bg-paper px-4 py-2 font-bn text-[14px] leading-6 text-ink outline-none transition-colors placeholder:font-sans placeholder:text-faint focus:border-line focus:bg-surface"
          />
          <button
            type="button"
            onClick={send}
            disabled={!text.trim() || !conversation}
            aria-label="Send"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand text-white transition-colors hover:bg-brand-strong disabled:bg-line disabled:text-faint"
          >
            <SendHorizontalIcon className="h-[18px] w-[18px]" />
          </button>
        </div>
        {!panel && <p className="mt-1.5 hidden px-2 text-[11px] text-faint sm:block">Enter to send · Shift + Enter for a new line</p>}
      </div>
    </section>
  );
}

/** Submissions, revision requests and approvals, shown as cards in the conversation. */
function WorkflowCard({
  message: m,
  mine,
  senderLabel,
  highlighted,
  canToggle,
  busy,
  onToggle,
  pieceHref,
}: {
  message: ChatMessage;
  mine: boolean;
  senderLabel: string;
  highlighted: boolean;
  canToggle: boolean;
  busy: boolean;
  onToggle: () => void;
  pieceHref: (id: string) => string;
}) {
  const meta = CARD[m.kind as keyof typeof CARD];
  const Icon = meta.icon;
  const request = m.kind === "REVISION_REQUEST" ? m.request : null;
  return (
    <div className={cn("w-full rounded-2xl border px-3.5 py-3", meta.tone, mine ? "rounded-br-md" : "rounded-bl-md", highlighted && "ring-2 ring-focus ring-offset-2")} title={formatDateTime(m.createdAt)}>
      <p className={cn("flex min-w-0 items-center gap-1.5 text-[12px] font-semibold", meta.accent)}>
        <Icon className="h-3.5 w-3.5 shrink-0" />
        <span className="shrink-0 whitespace-nowrap">{meta.label}</span>
        <span className="min-w-0 truncate font-normal text-muted">· {senderLabel}</span>
        {request && (
          <span className={cn("ml-auto shrink-0 rounded-full px-2 py-px text-[11px] font-medium", request.resolved ? "bg-ok-soft text-ok" : "bg-surface text-warn")}>
            {request.resolved ? "Done" : "Open"}
          </span>
        )}
      </p>
      {m.content ? (
        <Link href={pieceHref(m.content.id)} className="mt-1.5 flex items-center gap-1.5 text-[13.5px] font-medium text-ink hover:text-brand hover:underline">
          <FileTextIcon className="h-3.5 w-3.5 shrink-0 text-muted" />
          <span className="font-bn">{m.content.title || "Untitled"}</span>
        </Link>
      ) : (
        <p className="mt-1.5 text-[12.5px] italic text-muted">This piece was deleted.</p>
      )}
      {m.quote && (
        <blockquote className="mt-2 flex gap-1.5 rounded border-l-2 border-warn bg-surface/70 px-2 py-1 text-[12.5px] text-ink-2">
          <QuoteIcon className="mt-0.5 h-3 w-3 shrink-0 text-warn" />
          <span className="line-clamp-3 font-bn">{m.quote}</span>
        </blockquote>
      )}
      {m.body && <p className="mt-2 whitespace-pre-wrap break-words font-bn text-[13.5px] leading-relaxed text-ink-2">{m.body}</p>}
      {request && canToggle && (
        <button
          type="button"
          onClick={onToggle}
          disabled={busy}
          className={cn(
            "mt-2.5 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-medium transition-colors disabled:opacity-60",
            request.resolved ? "bg-surface text-muted hover:text-ink" : "bg-warn text-white hover:bg-[#82490a]",
          )}
        >
          {busy ? <Spinner className="h-3 w-3" /> : request.resolved ? <RotateCcwIcon className="h-3 w-3" /> : <CheckIcon className="h-3 w-3" />}
          {request.resolved ? "Reopen" : "Mark as done"}
        </button>
      )}
    </div>
  );
}
