
-- CreateEnum
CREATE TYPE "ChatMessageKind" AS ENUM ('TEXT', 'SUBMISSION', 'REVISION_REQUEST', 'APPROVAL');

-- CreateTable
CREATE TABLE "chat_conversations" (
    "id" UUID NOT NULL,
    "writer_id" UUID NOT NULL,
    "staff_id" UUID NOT NULL,
    "last_message_at" TIMESTAMPTZ(3),
    "writer_read_at" TIMESTAMPTZ(3),
    "staff_read_at" TIMESTAMPTZ(3),
    "writer_delivered_at" TIMESTAMPTZ(3),
    "staff_delivered_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "chat_conversations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "chat_messages" (
    "id" UUID NOT NULL,
    "conversation_id" UUID NOT NULL,
    "sender_id" UUID,
    "kind" "ChatMessageKind" NOT NULL DEFAULT 'TEXT',
    "body" TEXT NOT NULL,
    "quote" VARCHAR(1000),
    "reply_to_id" UUID,
    "content_id" UUID,
    "comment_id" UUID,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "chat_messages_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_presence" (
    "user_id" UUID NOT NULL,
    "last_seen_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "user_presence_pkey" PRIMARY KEY ("user_id")
);

-- CreateIndex
CREATE INDEX "chat_conversations_staff_id_last_message_at_idx" ON "chat_conversations"("staff_id", "last_message_at");

-- CreateIndex
CREATE INDEX "chat_conversations_writer_id_last_message_at_idx" ON "chat_conversations"("writer_id", "last_message_at");

-- CreateIndex
CREATE UNIQUE INDEX "chat_conversations_writer_id_staff_id_key" ON "chat_conversations"("writer_id", "staff_id");

-- CreateIndex
CREATE INDEX "chat_messages_conversation_id_created_at_idx" ON "chat_messages"("conversation_id", "created_at");

-- CreateIndex
CREATE INDEX "chat_messages_comment_id_idx" ON "chat_messages"("comment_id");

-- CreateIndex
CREATE INDEX "chat_messages_content_id_idx" ON "chat_messages"("content_id");

-- AddForeignKey
ALTER TABLE "chat_conversations" ADD CONSTRAINT "chat_conversations_writer_id_fkey" FOREIGN KEY ("writer_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "chat_conversations" ADD CONSTRAINT "chat_conversations_staff_id_fkey" FOREIGN KEY ("staff_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "chat_messages" ADD CONSTRAINT "chat_messages_conversation_id_fkey" FOREIGN KEY ("conversation_id") REFERENCES "chat_conversations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "chat_messages" ADD CONSTRAINT "chat_messages_sender_id_fkey" FOREIGN KEY ("sender_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "chat_messages" ADD CONSTRAINT "chat_messages_reply_to_id_fkey" FOREIGN KEY ("reply_to_id") REFERENCES "chat_messages"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "chat_messages" ADD CONSTRAINT "chat_messages_content_id_fkey" FOREIGN KEY ("content_id") REFERENCES "contents"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "chat_messages" ADD CONSTRAINT "chat_messages_comment_id_fkey" FOREIGN KEY ("comment_id") REFERENCES "editorial_comments"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_presence" ADD CONSTRAINT "user_presence_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- ─── Existing feedback becomes chat ─────────────────────────────────────────
-- One conversation per writer and the staff member they talked to (the comment's
-- author, or for the writer's own notes the piece's reviewer / the writer's editor).
-- Message ids keep the comment ids, so replies and revision requests stay linked.
-- Everything moved here was already seen, so it starts out read.
WITH src AS (
  SELECT c.id, c.content_id, c.kind, c.message, c.quote, c.author_id, c.created_at, t.writer_id,
         CASE WHEN c.author_id IS NULL OR c.author_id = t.writer_id THEN COALESCE(t.reviewer_id, w.editor_id) ELSE c.author_id END AS staff_id
  FROM "editorial_comments" c
  JOIN "contents" t ON t.id = c.content_id
  JOIN "users" w ON w.id = t.writer_id
)
INSERT INTO "chat_conversations" ("id", "writer_id", "staff_id", "last_message_at", "writer_read_at", "staff_read_at", "writer_delivered_at", "staff_delivered_at", "created_at", "updated_at")
SELECT gen_random_uuid(), writer_id, staff_id, MAX(created_at), MAX(created_at), MAX(created_at), MAX(created_at), MAX(created_at), MIN(created_at), CURRENT_TIMESTAMP
FROM src
WHERE staff_id IS NOT NULL AND staff_id <> writer_id
GROUP BY writer_id, staff_id;

WITH src AS (
  SELECT c.id, c.content_id, c.kind, c.message, c.quote, c.author_id, c.created_at, t.writer_id,
         CASE WHEN c.author_id IS NULL OR c.author_id = t.writer_id THEN COALESCE(t.reviewer_id, w.editor_id) ELSE c.author_id END AS staff_id
  FROM "editorial_comments" c
  JOIN "contents" t ON t.id = c.content_id
  JOIN "users" w ON w.id = t.writer_id
)
INSERT INTO "chat_messages" ("id", "conversation_id", "sender_id", "kind", "body", "quote", "content_id", "comment_id", "created_at")
SELECT s.id, cc.id, s.author_id,
       (CASE s.kind WHEN 'REVISION_REQUEST' THEN 'REVISION_REQUEST' WHEN 'APPROVAL' THEN 'APPROVAL' ELSE 'TEXT' END)::"ChatMessageKind",
       s.message, s.quote, s.content_id, s.id, s.created_at
FROM src s
JOIN "chat_conversations" cc ON cc.writer_id = s.writer_id AND cc.staff_id = s.staff_id;

-- Replies point at their thread's first message when it is in the same conversation.
UPDATE "chat_messages" m
SET "reply_to_id" = c.parent_id
FROM "editorial_comments" c
WHERE m.comment_id = c.id
  AND c.parent_id IS NOT NULL
  AND EXISTS (SELECT 1 FROM "chat_messages" p WHERE p.id = c.parent_id AND p.conversation_id = m.conversation_id);
