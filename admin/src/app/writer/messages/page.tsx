"use client";

import { Suspense } from "react";
import { Messenger } from "@/components/chat/messenger";

/** Chat with your editor. */
export default function WriterMessagesPage() {
  return (
    <Suspense>
      <Messenger />
    </Suspense>
  );
}
