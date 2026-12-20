import type { ChatMessage, ChatUser } from "@/types/chat";

const clock = new Intl.DateTimeFormat("en", { hour: "numeric", minute: "2-digit" });
const weekday = new Intl.DateTimeFormat("en", { weekday: "short" });
const monthDay = new Intl.DateTimeFormat("en", { month: "short", day: "numeric" });
const fullDay = new Intl.DateTimeFormat("en", { weekday: "long", month: "long", day: "numeric" });
const fullDayYear = new Intl.DateTimeFormat("en", { month: "long", day: "numeric", year: "numeric" });

const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
const daysAgo = (d: Date) => Math.round((startOfDay(new Date()) - startOfDay(d)) / 86_400_000);

export const clockTime = (value: string | Date) => clock.format(new Date(value));

/** For the conversation list: "2:15 PM", "Mon", "Dec 3". */
export function shortTime(value: string | Date) {
  const d = new Date(value);
  const days = daysAgo(d);
  if (days === 0) return clock.format(d);
  if (days < 7) return weekday.format(d);
  return monthDay.format(d);
}

/** Separator between days in a conversation. */
export function dayLabel(value: string | Date) {
  const d = new Date(value);
  const days = daysAgo(d);
  if (days === 0) return "Today";
  if (days === 1) return "Yesterday";
  if (days < 7) return fullDay.format(d);
  return d.getFullYear() === new Date().getFullYear() ? fullDay.format(d) : fullDayYear.format(d);
}

export const sameDay = (a: string | Date, b: string | Date) => startOfDay(new Date(a)) === startOfDay(new Date(b));

/** "Active now", "Active 5m ago", "Active yesterday"… */
export function presenceLabel(user: Pick<ChatUser, "online" | "lastSeenAt" | "isActive">) {
  if (!user.isActive) return "Account inactive";
  if (user.online) return "Active now";
  if (!user.lastSeenAt) return "Offline";
  const minutes = Math.floor((Date.now() - Date.parse(user.lastSeenAt)) / 60_000);
  if (minutes < 1) return "Active just now";
  if (minutes < 60) return `Active ${minutes}m ago`;
  if (minutes < 24 * 60) return `Active ${Math.floor(minutes / 60)}h ago`;
  const days = daysAgo(new Date(user.lastSeenAt));
  if (days === 1) return "Active yesterday";
  if (days < 7) return `Active ${days}d ago`;
  return `Last seen ${monthDay.format(new Date(user.lastSeenAt))}`;
}

const CARD_PREVIEW: Record<string, string> = {
  SUBMISSION: "Submitted",
  REVISION_REQUEST: "Requested changes to",
  APPROVAL: "Approved",
};

/** One line for the conversation list and popups. */
export function previewText(message: ChatMessage, me: string | null) {
  const you = message.senderId === me ? "You: " : "";
  if (message.kind !== "TEXT") {
    const title = message.content?.title ? `“${message.content.title}”` : "a piece";
    const action = `${CARD_PREVIEW[message.kind]} ${title}`;
    return `${you}${action}${message.body ? ` — ${message.body}` : ""}`;
  }
  return `${you}${message.body}`;
}
