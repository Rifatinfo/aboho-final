-- Writer workspace and editorial review (additive only: new enums, columns with defaults/nullable, new tables).
-- CreateEnum
CREATE TYPE "EditorialStatus" AS ENUM ('WRITING', 'SUBMITTED', 'IN_REVIEW', 'CHANGES_REQUESTED', 'APPROVED');

-- CreateEnum
CREATE TYPE "RevisionReason" AS ENUM ('AUTOSAVE', 'MANUAL', 'SUBMITTED', 'EDITOR_EDIT', 'RESTORED', 'APPROVED');

-- CreateEnum
CREATE TYPE "CommentKind" AS ENUM ('FEEDBACK', 'REVISION_REQUEST', 'APPROVAL', 'NOTE', 'REPLY');

-- AlterEnum
ALTER TYPE "Role" ADD VALUE 'WRITER';

-- AlterTable
ALTER TABLE "contents" ADD COLUMN     "approved_at" TIMESTAMPTZ(3),
ADD COLUMN     "editorial_status" "EditorialStatus",
ADD COLUMN     "review_started_at" TIMESTAMPTZ(3),
ADD COLUMN     "reviewer_id" UUID,
ADD COLUMN     "submission_count" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "submitted_at" TIMESTAMPTZ(3),
ADD COLUMN     "word_count" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "writer_id" UUID;

-- AlterTable
ALTER TABLE "users" ADD COLUMN     "editor_id" UUID;

-- CreateTable
CREATE TABLE "content_revisions" (
    "id" UUID NOT NULL,
    "content_id" UUID NOT NULL,
    "number" INTEGER NOT NULL,
    "reason" "RevisionReason" NOT NULL,
    "note" VARCHAR(300),
    "snapshot" JSONB NOT NULL,
    "title" VARCHAR(500) NOT NULL,
    "word_count" INTEGER NOT NULL DEFAULT 0,
    "author_id" UUID,
    "author_name" VARCHAR(100),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "content_revisions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "editorial_comments" (
    "id" UUID NOT NULL,
    "content_id" UUID NOT NULL,
    "kind" "CommentKind" NOT NULL,
    "message" TEXT NOT NULL,
    "quote" VARCHAR(1000),
    "parent_id" UUID,
    "round" INTEGER NOT NULL DEFAULT 0,
    "author_id" UUID,
    "author_name" VARCHAR(100) NOT NULL,
    "author_role" VARCHAR(30) NOT NULL,
    "resolved_at" TIMESTAMPTZ(3),
    "resolved_by_id" UUID,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "editorial_comments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "notifications" (
    "id" UUID NOT NULL,
    "recipient_id" UUID NOT NULL,
    "actor_id" UUID,
    "actor_name" VARCHAR(100),
    "type" VARCHAR(40) NOT NULL,
    "title" VARCHAR(300) NOT NULL,
    "message" VARCHAR(1000),
    "content_id" UUID,
    "read_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "notifications_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "content_revisions_content_id_created_at_idx" ON "content_revisions"("content_id", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "content_revisions_content_id_number_key" ON "content_revisions"("content_id", "number");

-- CreateIndex
CREATE INDEX "editorial_comments_content_id_created_at_idx" ON "editorial_comments"("content_id", "created_at");

-- CreateIndex
CREATE INDEX "editorial_comments_parent_id_idx" ON "editorial_comments"("parent_id");

-- CreateIndex
CREATE INDEX "notifications_recipient_id_read_at_created_at_idx" ON "notifications"("recipient_id", "read_at", "created_at");

-- CreateIndex
CREATE INDEX "notifications_content_id_idx" ON "notifications"("content_id");

-- CreateIndex
CREATE INDEX "contents_writer_id_editorial_status_idx" ON "contents"("writer_id", "editorial_status");

-- CreateIndex
CREATE INDEX "contents_reviewer_id_editorial_status_idx" ON "contents"("reviewer_id", "editorial_status");

-- CreateIndex
CREATE INDEX "users_editor_id_idx" ON "users"("editor_id");

-- AddForeignKey
ALTER TABLE "contents" ADD CONSTRAINT "contents_writer_id_fkey" FOREIGN KEY ("writer_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "contents" ADD CONSTRAINT "contents_reviewer_id_fkey" FOREIGN KEY ("reviewer_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "content_revisions" ADD CONSTRAINT "content_revisions_author_id_fkey" FOREIGN KEY ("author_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "content_revisions" ADD CONSTRAINT "content_revisions_content_id_fkey" FOREIGN KEY ("content_id") REFERENCES "contents"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "editorial_comments" ADD CONSTRAINT "editorial_comments_author_id_fkey" FOREIGN KEY ("author_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "editorial_comments" ADD CONSTRAINT "editorial_comments_resolved_by_id_fkey" FOREIGN KEY ("resolved_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "editorial_comments" ADD CONSTRAINT "editorial_comments_content_id_fkey" FOREIGN KEY ("content_id") REFERENCES "contents"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "editorial_comments" ADD CONSTRAINT "editorial_comments_parent_id_fkey" FOREIGN KEY ("parent_id") REFERENCES "editorial_comments"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_recipient_id_fkey" FOREIGN KEY ("recipient_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_actor_id_fkey" FOREIGN KEY ("actor_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_content_id_fkey" FOREIGN KEY ("content_id") REFERENCES "contents"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "users" ADD CONSTRAINT "users_editor_id_fkey" FOREIGN KEY ("editor_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

