import type { ContentType } from "./cms";

export type ChatMessageKind = "TEXT" | "SUBMISSION" | "REVISION_REQUEST" | "APPROVAL";

export interface ChatUser {
  id: string;
  name: string;
  role: string;
  roleLabel: string;
  isActive: boolean;
  avatar: { id: string; url: string } | null;
  online: boolean;
  lastSeenAt: string | null;
}

export interface ChatContact extends ChatUser {
  conversationId: string | null;
}

export interface ChatMessage {
  id: string;
  conversationId: string;
  senderId: string | null;
  senderName: string | null;
  kind: ChatMessageKind;
  body: string;
  quote: string | null;
  createdAt: string;
  replyTo: { id: string; body: string; kind: ChatMessageKind; senderId: string | null; senderName: string | null } | null;
  content: { id: string; title: string; type: ContentType } | null;
  /** Revision requests: the workflow comment and whether the writer marked it done. */
  request: { commentId: string; resolved: boolean } | null;
}

/** Read / delivery markers for both sides of a conversation. */
export interface ConversationState {
  id: string;
  writerId: string;
  staffId: string;
  lastMessageAt: string | null;
  writerReadAt: string | null;
  staffReadAt: string | null;
  writerDeliveredAt: string | null;
  staffDeliveredAt: string | null;
}

export interface ChatConversation {
  id: string;
  other: ChatUser;
  lastMessage: ChatMessage | null;
  lastMessageAt: string | null;
  unread: number;
  state: ConversationState;
}

/** Events on the live stream. */
export type ChatEvent =
  | { type: "message"; message: ChatMessage; state: ConversationState }
  | { type: "message-update"; message: ChatMessage }
  | { type: "receipt"; state: ConversationState }
  | { type: "typing"; conversationId: string; userId: string; typing: boolean }
  | { type: "presence"; userId: string; online: boolean; lastSeenAt: string };

/** Pending messages shown before the server confirms them. */
export interface OutgoingMessage extends ChatMessage {
  pending?: boolean;
  failed?: boolean;
}
