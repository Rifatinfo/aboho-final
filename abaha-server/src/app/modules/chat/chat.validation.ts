import { z } from "zod";

export const conversationParams = z.object({ id: z.uuid("Invalid conversation") });
export const userParams = z.object({ userId: z.uuid("Invalid user") });

export const messagesQuery = z.object({
  /** Older page: messages sent before this time. */
  before: z.iso.datetime({ offset: true }).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(40),
});
export type MessagesQuery = z.infer<typeof messagesQuery>;

export const sendMessageBody = z.object({
  body: z.string().trim().min(1, "Write a message").max(4000, "Keep messages under 4,000 characters"),
  replyToId: z.uuid().nullish(),
  /** A passage of the piece the message is about. */
  quote: z.string().trim().max(1000).nullish(),
  /** The piece the message is about (sent from the writing / review screen). */
  contentId: z.uuid().nullish(),
});
export type SendMessageBody = z.infer<typeof sendMessageBody>;

export const typingBody = z.object({ typing: z.boolean() });
