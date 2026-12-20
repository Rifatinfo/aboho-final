"use client";

import { MessageCircleOffIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { getErrorMessage } from "@/lib/api-client";
import { cn } from "@/utils/cn";
import { useChat } from "./chat-provider";
import { ChatWindow } from "./chat-window";

/**
 * The chat beside a piece in the writing / review workspace: the conversation
 * between the writer and their editor (or the editor reviewing it), with new
 * messages tagged with the piece.
 */
export function WorkspaceChat({
  counterpartId,
  counterpartName,
  contentId,
  quote,
  onClearQuote,
  onRequestChanged,
  className,
}: {
  /** The person on the other side: the writer (for an editor) or the reviewer / editor (for a writer). */
  counterpartId: string | null;
  counterpartName?: string | null;
  contentId: string;
  quote?: string | null;
  onClearQuote?: () => void;
  onRequestChanged?: () => void;
  className?: string;
}) {
  const chat = useChat();
  const existing = counterpartId ? chat.conversations?.find((c) => c.other.id === counterpartId) ?? null : null;
  const [opened, setOpened] = useState<{ userId: string; id: string } | null>(null);
  const [error, setError] = useState<{ userId: string; message: string } | null>(null);
  const [attempt, setAttempt] = useState(0);

  const conversationId = existing?.id ?? (opened && opened.userId === counterpartId ? opened.id : null);
  const listLoaded = chat.conversations !== null;

  // No conversation yet: start one (the server checks the pair is allowed).
  useEffect(() => {
    if (!chat.enabled || !counterpartId || !listLoaded || conversationId) return;
    let live = true;
    chat
      .openWith(counterpartId)
      .then((c) => live && setOpened({ userId: counterpartId, id: c.id }))
      .catch((e: unknown) => live && setError({ userId: counterpartId, message: getErrorMessage(e, "Could not open the chat") }));
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- chat.openWith is stable; attempt re-runs on Retry
  }, [chat.enabled, counterpartId, listLoaded, conversationId, attempt]);

  const shell = (children: React.ReactNode) => (
    <div className={cn("flex h-full flex-col items-center justify-center gap-3 px-6 text-center", className)}>{children}</div>
  );

  if (!chat.enabled || !counterpartId)
    return shell(
      <>
        <span className="grid h-11 w-11 place-items-center rounded-full bg-paper text-muted">
          <MessageCircleOffIcon className="h-5 w-5" />
        </span>
        <p className="text-[13px] font-medium text-ink">No one to chat with yet</p>
        <p className="max-w-[260px] text-[12.5px] text-muted">
          {chat.enabled ? "Once an editor is assigned to this writer or picks up the piece, your conversation appears here." : "Chat isn't available for your account."}
        </p>
      </>,
    );

  if (conversationId)
    return (
      <ChatWindow
        conversationId={conversationId}
        contentId={contentId}
        quote={quote}
        onClearQuote={onClearQuote}
        onRequestChanged={onRequestChanged}
        variant="panel"
        className={className}
      />
    );

  if (error && error.userId === counterpartId)
    return shell(
      <>
        <p className="text-[13px] font-medium text-ink">Couldn&apos;t open the chat{counterpartName ? ` with ${counterpartName}` : ""}</p>
        <p className="max-w-[260px] text-[12.5px] text-muted">{error.message}</p>
        <Button
          size="sm"
          onClick={() => {
            setError(null);
            setAttempt((n) => n + 1);
          }}
        >
          Try again
        </Button>
      </>,
    );

  return shell(<Spinner />);
}
