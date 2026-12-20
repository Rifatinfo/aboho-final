import { Prisma } from "../../../generated/prisma/client.js";
import { ChatMessageKind, Role } from "../../../generated/prisma/enums.js";
import { logger } from "../../config/logger.js";
import { prisma } from "../../config/prisma.js";
import { isStaffRole, ROLE_LABELS } from "../../constants/permissions.js";
import { AppError } from "../../errors/app-error.js";
import type { AuthUser } from "../../types/auth.types.js";
import { roleHasPermission } from "../../utils/permissions.js";
import { mediaRefSelect, toMediaRef } from "../media/media.mapper.js";
import * as hub from "./chat.hub.js";
import type { MessagesQuery, SendMessageBody } from "./chat.validation.js";

/**
 * The editorial chat: one conversation per writer and staff member (their
 * editor, or an admin / editor who reviews their work). Messages arrive live
 * over Server-Sent Events (chat.hub); read state is kept per side of the
 * conversation, which gives the Sent → Delivered → Seen receipts.
 */

// ─── Access ──────────────────────────────────────────────────────────────────

/** Writers always; staff when they manage writers or review their work (admins always). */
export async function canUseChat(user: AuthUser) {
  if (user.role === Role.WRITER) return true;
  if (!isStaffRole(user.role)) return false;
  return (await roleHasPermission(user.role, "reviews.manage")) || (await roleHasPermission(user.role, "writers.manage"));
}

// ─── Shapes ──────────────────────────────────────────────────────────────────

const chatUserSelect = {
  id: true,
  name: true,
  role: true,
  isActive: true,
  avatar: { select: mediaRefSelect },
  presence: { select: { lastSeenAt: true } },
} satisfies Prisma.UserSelect;

type ChatUserRecord = Prisma.UserGetPayload<{ select: typeof chatUserSelect }>;

export function toChatUser(u: ChatUserRecord) {
  const online = hub.isOnline(u.id);
  return {
    id: u.id,
    name: u.name,
    role: u.role,
    roleLabel: ROLE_LABELS[u.role],
    isActive: u.isActive,
    avatar: toMediaRef(u.avatar),
    online,
    lastSeenAt: u.presence?.lastSeenAt ?? null,
  };
}

const messageInclude = {
  sender: { select: { id: true, name: true } },
  replyTo: { select: { id: true, body: true, kind: true, senderId: true, sender: { select: { name: true } } } },
  content: { select: { id: true, title: true, type: true } },
  comment: { select: { id: true, resolvedAt: true } },
} satisfies Prisma.ChatMessageInclude;

type MessageRecord = Prisma.ChatMessageGetPayload<{ include: typeof messageInclude }>;

export function toMessage(m: MessageRecord) {
  return {
    id: m.id,
    conversationId: m.conversationId,
    senderId: m.senderId,
    senderName: m.sender?.name ?? null,
    kind: m.kind,
    body: m.body,
    quote: m.quote,
    createdAt: m.createdAt,
    replyTo: m.replyTo
      ? { id: m.replyTo.id, body: m.replyTo.body.slice(0, 280), kind: m.replyTo.kind, senderId: m.replyTo.senderId, senderName: m.replyTo.sender?.name ?? null }
      : null,
    content: m.content,
    // Revision requests carry the workflow comment's state ("done" once the writer marks it).
    request: m.comment ? { commentId: m.comment.id, resolved: Boolean(m.comment.resolvedAt) } : null,
  };
}

const stateSelect = {
  id: true,
  writerId: true,
  staffId: true,
  lastMessageAt: true,
  writerReadAt: true,
  staffReadAt: true,
  writerDeliveredAt: true,
  staffDeliveredAt: true,
} satisfies Prisma.ChatConversationSelect;

type ConversationState = Prisma.ChatConversationGetPayload<{ select: typeof stateSelect }>;

const otherSide = (c: Pick<ConversationState, "writerId" | "staffId">, userId: string) => (c.writerId === userId ? c.staffId : c.writerId);
const isWriterSide = (c: Pick<ConversationState, "writerId">, userId: string) => c.writerId === userId;
const participants = (c: Pick<ConversationState, "writerId" | "staffId">) => [c.writerId, c.staffId];

// ─── Conversations ───────────────────────────────────────────────────────────

const mine = (userId: string): Prisma.ChatConversationWhereInput => ({ OR: [{ writerId: userId }, { staffId: userId }] });

export async function findConversation(id: string, user: AuthUser): Promise<ConversationState> {
  const conversation = await prisma.chatConversation.findFirst({ where: { id, ...mine(user.id) }, select: stateSelect });
  if (!conversation) throw AppError.notFound("Conversation not found");
  return conversation;
}

/** Unread messages per conversation: sent by the other side after this user last read it. */
async function unreadCounts(userId: string) {
  const rows = await prisma.$queryRaw<{ id: string; unread: number }[]>(Prisma.sql`
    SELECT m.conversation_id AS id, COUNT(*)::int AS unread
    FROM chat_messages m
    JOIN chat_conversations c ON c.id = m.conversation_id
    WHERE (c.writer_id = ${userId}::uuid OR c.staff_id = ${userId}::uuid)
      AND (m.sender_id IS NULL OR m.sender_id <> ${userId}::uuid)
      AND m.created_at > COALESCE(CASE WHEN c.writer_id = ${userId}::uuid THEN c.writer_read_at ELSE c.staff_read_at END, 'epoch'::timestamptz)
    GROUP BY m.conversation_id`);
  return new Map(rows.map((r) => [r.id, r.unread]));
}

const conversationInclude = {
  writer: { select: chatUserSelect },
  staff: { select: chatUserSelect },
  messages: { orderBy: { createdAt: "desc" }, take: 1, include: messageInclude },
} satisfies Prisma.ChatConversationInclude;

type ConversationRecord = Prisma.ChatConversationGetPayload<{ include: typeof conversationInclude }>;

function toConversation(c: ConversationRecord, userId: string, unread: number) {
  const writerSide = isWriterSide(c, userId);
  return {
    id: c.id,
    other: toChatUser(writerSide ? c.staff : c.writer),
    lastMessage: c.messages[0] ? toMessage(c.messages[0]) : null,
    lastMessageAt: c.lastMessageAt,
    unread,
    state: stateOf(c),
  };
}

function stateOf(c: ConversationState) {
  return {
    id: c.id,
    writerId: c.writerId,
    staffId: c.staffId,
    lastMessageAt: c.lastMessageAt,
    writerReadAt: c.writerReadAt,
    staffReadAt: c.staffReadAt,
    writerDeliveredAt: c.writerDeliveredAt,
    staffDeliveredAt: c.staffDeliveredAt,
  };
}

export async function listConversations(user: AuthUser) {
  await markDelivered(user.id);
  const [rows, unread] = await Promise.all([
    prisma.chatConversation.findMany({
      where: mine(user.id),
      include: conversationInclude,
      orderBy: [{ lastMessageAt: { sort: "desc", nulls: "last" } }, { createdAt: "desc" }],
      take: 200,
    }),
    unreadCounts(user.id),
  ]);
  const items = rows.map((c) => toConversation(c, user.id, unread.get(c.id) ?? 0));
  return { items, totalUnread: items.reduce((n, c) => n + c.unread, 0) };
}

export async function getConversation(id: string, user: AuthUser) {
  await findConversation(id, user);
  const [record, unread] = await Promise.all([
    prisma.chatConversation.findUniqueOrThrow({ where: { id }, include: conversationInclude }),
    unreadCounts(user.id),
  ]);
  return toConversation(record, user.id, unread.get(id) ?? 0);
}

/** The (writer, staff) pair for a chat between these two people, if they may talk. */
async function pairFor(user: AuthUser, otherId: string): Promise<{ writerId: string; staffId: string }> {
  if (otherId === user.id) throw AppError.badRequest("You can't message yourself");
  const other = await prisma.user.findUnique({ where: { id: otherId }, select: { id: true, role: true, isActive: true, editorId: true } });
  if (!other) throw AppError.notFound("User not found");

  const writerId = user.role === Role.WRITER ? user.id : other.id;
  const staffId = user.role === Role.WRITER ? other.id : user.id;
  const existing = await prisma.chatConversation.findUnique({ where: { writerId_staffId: { writerId, staffId } }, select: { id: true } });
  if (existing) return { writerId, staffId };

  if (!other.isActive) throw AppError.badRequest("That account is inactive");
  const reviews = () => prisma.content.count({ where: { writerId, reviewerId: staffId } });
  if (user.role === Role.WRITER) {
    if (!isStaffRole(other.role)) throw AppError.forbidden("You can message your editor");
    const me = await prisma.user.findUnique({ where: { id: user.id }, select: { editorId: true } });
    if (me?.editorId !== other.id && !(await reviews())) throw AppError.forbidden("You can message your editor");
  } else {
    if (other.role !== Role.WRITER) throw AppError.badRequest("Chats are between writers and their editors");
    if (user.role !== Role.ADMIN && other.editorId !== user.id && !(await reviews())) {
      throw AppError.forbidden("You can message the writers on your team");
    }
  }
  return { writerId, staffId };
}

/** Opens (or creates) the conversation with another person. */
export async function conversationWith(user: AuthUser, otherId: string) {
  const pair = await pairFor(user, otherId);
  const conversation = await prisma.chatConversation.upsert({
    where: { writerId_staffId: pair },
    update: {},
    create: pair,
    select: { id: true },
  });
  return getConversation(conversation.id, user);
}

/** People this user can start a chat with. */
export async function contacts(user: AuthUser) {
  const partners = await prisma.chatConversation.findMany({ where: mine(user.id), select: { id: true, writerId: true, staffId: true } });
  const byPartner = new Map(partners.map((c) => [otherSide(c, user.id), c.id]));
  let where: Prisma.UserWhereInput;
  if (user.role === Role.WRITER) {
    const me = await prisma.user.findUnique({ where: { id: user.id }, select: { editorId: true } });
    const reviewers = await prisma.content.findMany({ where: { writerId: user.id, reviewerId: { not: null } }, distinct: ["reviewerId"], select: { reviewerId: true } });
    const ids = [me?.editorId, ...reviewers.map((r) => r.reviewerId), ...byPartner.keys()].filter((id): id is string => Boolean(id));
    where = { id: { in: ids } };
  } else if (user.role === Role.ADMIN) {
    where = { role: Role.WRITER };
  } else {
    const reviewed = await prisma.content.findMany({ where: { reviewerId: user.id, writerId: { not: null } }, distinct: ["writerId"], select: { writerId: true } });
    where = {
      role: Role.WRITER,
      OR: [{ editorId: user.id }, { id: { in: [...reviewed.map((r) => r.writerId!), ...byPartner.keys()] } }],
    };
  }
  const users = await prisma.user.findMany({ where: { AND: [where, { OR: [{ isActive: true }, { id: { in: [...byPartner.keys()] } }] }] }, select: chatUserSelect, orderBy: { name: "asc" }, take: 300 });
  return users.map((u) => ({ ...toChatUser(u), conversationId: byPartner.get(u.id) ?? null }));
}

// ─── Messages ────────────────────────────────────────────────────────────────

export async function listMessages(conversation: ConversationState, query: MessagesQuery) {
  const rows = await prisma.chatMessage.findMany({
    where: { conversationId: conversation.id, ...(query.before && { createdAt: { lt: new Date(query.before) } }) },
    include: messageInclude,
    orderBy: { createdAt: "desc" },
    take: query.limit + 1,
  });
  const hasMore = rows.length > query.limit;
  return { items: rows.slice(0, query.limit).reverse().map(toMessage), hasMore };
}

/** Creates a message, moves the conversation's markers and pushes it to both sides live. */
async function deliver(
  conversation: ConversationState,
  sender: AuthUser,
  data: { kind?: ChatMessageKind; body: string; quote?: string | null; replyToId?: string | null; contentId?: string | null; commentId?: string | null },
) {
  const message = await prisma.chatMessage.create({
    data: {
      conversationId: conversation.id,
      senderId: sender.id,
      kind: data.kind ?? ChatMessageKind.TEXT,
      body: data.body,
      quote: data.quote || null,
      replyToId: data.replyToId ?? null,
      contentId: data.contentId ?? null,
      commentId: data.commentId ?? null,
    },
    include: messageInclude,
  });
  const at = message.createdAt;
  const senderIsWriter = isWriterSide(conversation, sender.id);
  const recipientId = otherSide(conversation, sender.id);
  const recipientOnline = hub.isOnline(recipientId);
  const state = await prisma.chatConversation.update({
    where: { id: conversation.id },
    data: {
      lastMessageAt: at,
      // The sender has obviously seen everything up to their own message.
      ...(senderIsWriter ? { writerReadAt: at, writerDeliveredAt: at } : { staffReadAt: at, staffDeliveredAt: at }),
      // A recipient with the app open receives it right now.
      ...(recipientOnline && (senderIsWriter ? { staffDeliveredAt: at } : { writerDeliveredAt: at })),
    },
    select: stateSelect,
  });
  const payload = toMessage(message);
  hub.publish(participants(state), "message", { message: payload, state: stateOf(state) });
  hub.publish([recipientId], "typing", { conversationId: state.id, userId: sender.id, typing: false });
  return { message: payload, state: stateOf(state) };
}

export async function sendMessage(conversation: ConversationState, sender: AuthUser, input: SendMessageBody) {
  let replyToId: string | null = null;
  if (input.replyToId) {
    const target = await prisma.chatMessage.findUnique({ where: { id: input.replyToId }, select: { conversationId: true } });
    if (target?.conversationId !== conversation.id) throw AppError.badRequest("That message is not in this conversation");
    replyToId = input.replyToId;
  }
  let contentId: string | null = null;
  if (input.contentId) {
    // Only the writer's own pieces can be tagged.
    const piece = await prisma.content.findFirst({ where: { id: input.contentId, writerId: conversation.writerId }, select: { id: true } });
    contentId = piece?.id ?? null;
  }
  return deliver(conversation, sender, { body: input.body, quote: input.quote, replyToId, contentId });
}

/** The user opened the conversation: everything in it is now seen (and delivered). */
export async function markRead(conversation: ConversationState, user: AuthUser) {
  const writerSide = isWriterSide(conversation, user.id);
  const readAt = writerSide ? conversation.writerReadAt : conversation.staffReadAt;
  if (readAt && conversation.lastMessageAt && readAt >= conversation.lastMessageAt) return stateOf(conversation);
  const now = new Date();
  const state = await prisma.chatConversation.update({
    where: { id: conversation.id },
    data: writerSide ? { writerReadAt: now, writerDeliveredAt: now } : { staffReadAt: now, staffDeliveredAt: now },
    select: stateSelect,
  });
  hub.publish(participants(state), "receipt", { state: stateOf(state) });
  return stateOf(state);
}

/** The user's app is open: every conversation with newer messages is now delivered to them. */
export async function markDelivered(userId: string) {
  const rows = await prisma.chatConversation.findMany({ where: { ...mine(userId), lastMessageAt: { not: null } }, select: stateSelect });
  const now = new Date();
  for (const c of rows) {
    const writerSide = isWriterSide(c, userId);
    const deliveredAt = writerSide ? c.writerDeliveredAt : c.staffDeliveredAt;
    if (deliveredAt && deliveredAt >= c.lastMessageAt!) continue;
    const state = await prisma.chatConversation.update({
      where: { id: c.id },
      data: writerSide ? { writerDeliveredAt: now } : { staffDeliveredAt: now },
      select: stateSelect,
    });
    hub.publish([otherSide(c, userId)], "receipt", { state: stateOf(state) });
  }
}

export function setTyping(conversation: ConversationState, user: AuthUser, typing: boolean) {
  hub.publish([otherSide(conversation, user.id)], "typing", { conversationId: conversation.id, userId: user.id, typing });
}

// ─── Editorial workflow → chat ───────────────────────────────────────────────

/**
 * Submissions, revision requests and approvals also appear in the chat as cards.
 * The workflow itself never depends on this: a failure here is logged and ignored.
 */
export async function postWorkflowMessage(input: {
  writerId: string | null;
  staffId: string | null | undefined;
  sender: AuthUser;
  kind: ChatMessageKind;
  body: string;
  quote?: string | null;
  contentId: string;
  commentId?: string | null;
}) {
  if (!input.writerId || !input.staffId || input.writerId === input.staffId) return;
  try {
    const pair = { writerId: input.writerId, staffId: input.staffId };
    const conversation = await prisma.chatConversation.upsert({ where: { writerId_staffId: pair }, update: {}, create: pair, select: stateSelect });
    await deliver(conversation, input.sender, {
      kind: input.kind,
      body: input.body,
      quote: input.quote,
      contentId: input.contentId,
      commentId: input.commentId,
    });
  } catch (error) {
    logger.warn({ err: error, contentId: input.contentId }, "Could not post the workflow update to the chat");
  }
}

/** A revision request was marked done (or reopened): refresh its card on both sides. */
export async function refreshRequestCards(commentId: string) {
  try {
    const messages = await prisma.chatMessage.findMany({
      where: { commentId },
      include: { ...messageInclude, conversation: { select: { writerId: true, staffId: true } } },
    });
    for (const m of messages) hub.publish(participants(m.conversation), "message-update", { message: toMessage(m) });
  } catch (error) {
    logger.warn({ err: error, commentId }, "Could not refresh the chat card");
  }
}

// ─── Presence ────────────────────────────────────────────────────────────────

/** Everyone who should see this user's online status: chat partners, their editor or their writers. */
async function audience(userId: string) {
  const [convs, user] = await Promise.all([
    prisma.chatConversation.findMany({ where: mine(userId), select: { writerId: true, staffId: true } }),
    prisma.user.findUnique({ where: { id: userId }, select: { editorId: true, writers: { select: { id: true } } } }),
  ]);
  const ids = new Set<string>(convs.map((c) => otherSide(c, userId)));
  if (user?.editorId) ids.add(user.editorId);
  for (const w of user?.writers ?? []) ids.add(w.id);
  return ids;
}

hub.onPresenceChange((userId, online) => {
  void (async () => {
    const lastSeenAt = new Date();
    await prisma.userPresence.upsert({ where: { userId }, update: { lastSeenAt }, create: { userId, lastSeenAt } });
    hub.publish(await audience(userId), "presence", { userId, online, lastSeenAt });
  })().catch((error) => logger.warn({ err: error, userId }, "Could not update chat presence"));
});
