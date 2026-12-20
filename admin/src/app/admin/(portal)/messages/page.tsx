"use client";

import { Suspense } from "react";
import { Messenger } from "@/components/chat/messenger";

/** Chat with the writers you work with. */
export default function MessagesPage() {
  return (
    <Suspense>
      <Messenger />
    </Suspense>
  );
}
