"use client";

import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { ContentEditor } from "@/components/content/content-editor";
import type { ContentType } from "@/types/cms";

function Create() {
  const type = useSearchParams().get("type") as ContentType | null;
  return <ContentEditor initialType={type ?? undefined} />;
}

export default function CreateContentPage() {
  return (
    <Suspense>
      <Create />
    </Suspense>
  );
}
