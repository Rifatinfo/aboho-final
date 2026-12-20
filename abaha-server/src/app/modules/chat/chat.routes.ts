import { Router, type NextFunction, type Request, type Response } from "express";
import { HttpStatus } from "../../constants/http-status.js";
import { AppError } from "../../errors/app-error.js";
import { authenticate, requireUser } from "../../middlewares/auth.js";
import { catchAsync } from "../../middlewares/catchAsync.js";
import { cmsRateLimiter } from "../../middlewares/rate-limit.js";
import { validateRequest, validatedQuery } from "../../middlewares/validate-request.js";
import { sendResponse } from "../../utils/send-response.js";
import * as hub from "./chat.hub.js";
import * as chat from "./chat.service.js";
import { conversationParams, messagesQuery, sendMessageBody, typingBody, userParams, type MessagesQuery } from "./chat.validation.js";

/**
 * The editorial chat, mounted at /api/v1/chat. Writers and the staff who work
 * with them (permission reviews.manage or writers.manage) use the same API;
 * every conversation is only visible to its two participants.
 */
export const ChatRoutes = Router();

async function requireChat(req: Request, _res: Response, next: NextFunction) {
  if (!(await chat.canUseChat(requireUser(req)))) throw AppError.forbidden("Chat is for writers and their editors");
  next();
}

ChatRoutes.use(cmsRateLimiter, authenticate, requireChat);

type Id = { id: string };
const conversation = validateRequest({ params: conversationParams });

// Streams are re-opened regularly, so a session that ended (sign-out,
// deactivation, password change) stops receiving messages soon after.
const STREAM_LIFETIME_MS = 10 * 60 * 1000;
const HEARTBEAT_MS = 25 * 1000;

/** Live events (Server-Sent Events): message, message-update, receipt, typing, presence. */
ChatRoutes.get("/stream", (req: Request, res: Response) => {
  const user = requireUser(req);
  res.status(HttpStatus.OK).set({
    "Content-Type": "text/event-stream; charset=utf-8",
    "Cache-Control": "no-cache, no-transform",
    Connection: "keep-alive",
    // Stops nginx from buffering the stream.
    "X-Accel-Buffering": "no",
  });
  res.flushHeaders();
  res.write(`retry: 3000\n\nevent: ready\ndata: ${JSON.stringify({ userId: user.id })}\n\n`);

  const release = hub.connect(user.id, res);
  const heartbeat = setInterval(() => res.write(": ping\n\n"), HEARTBEAT_MS);
  const lifetime = setTimeout(() => res.end(), STREAM_LIFETIME_MS);
  req.on("close", () => {
    clearInterval(heartbeat);
    clearTimeout(lifetime);
    release();
  });
  void chat.markDelivered(user.id).catch(() => undefined);
});

ChatRoutes.get(
  "/conversations",
  catchAsync(async (req: Request, res: Response) => {
    sendResponse(res, { message: "Conversations", data: await chat.listConversations(requireUser(req)) });
  }),
);

ChatRoutes.get(
  "/contacts",
  catchAsync(async (req: Request, res: Response) => {
    sendResponse(res, { message: "People you can message", data: await chat.contacts(requireUser(req)) });
  }),
);

/** Opens the conversation with someone, creating it on first contact. */
ChatRoutes.post(
  "/with/:userId",
  validateRequest({ params: userParams }),
  catchAsync(async (req: Request<{ userId: string }>, res: Response) => {
    sendResponse(res, { message: "Conversation", data: await chat.conversationWith(requireUser(req), req.params.userId) });
  }),
);

ChatRoutes.get(
  "/conversations/:id",
  conversation,
  catchAsync(async (req: Request<Id>, res: Response) => {
    sendResponse(res, { message: "Conversation", data: await chat.getConversation(req.params.id, requireUser(req)) });
  }),
);

ChatRoutes.get(
  "/conversations/:id/messages",
  validateRequest({ params: conversationParams, query: messagesQuery }),
  catchAsync(async (req: Request<Id>, res: Response) => {
    const record = await chat.findConversation(req.params.id, requireUser(req));
    sendResponse(res, { message: "Messages", data: await chat.listMessages(record, validatedQuery<MessagesQuery>(req)) });
  }),
);

ChatRoutes.post(
  "/conversations/:id/messages",
  validateRequest({ params: conversationParams, body: sendMessageBody }),
  catchAsync(async (req: Request<Id>, res: Response) => {
    const user = requireUser(req);
    const record = await chat.findConversation(req.params.id, user);
    sendResponse(res, { statusCode: HttpStatus.CREATED, message: "Message sent", data: await chat.sendMessage(record, user, req.body) });
  }),
);

ChatRoutes.post(
  "/conversations/:id/read",
  conversation,
  catchAsync(async (req: Request<Id>, res: Response) => {
    const user = requireUser(req);
    const record = await chat.findConversation(req.params.id, user);
    sendResponse(res, { message: "Marked as read", data: await chat.markRead(record, user) });
  }),
);

ChatRoutes.post(
  "/conversations/:id/typing",
  validateRequest({ params: conversationParams, body: typingBody }),
  catchAsync(async (req: Request<Id>, res: Response) => {
    const user = requireUser(req);
    chat.setTyping(await chat.findConversation(req.params.id, user), user, (req.body as { typing: boolean }).typing);
    sendResponse(res, { message: "OK", data: null });
  }),
);
