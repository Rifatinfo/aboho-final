"use client";

import { use } from "react";
import { ContentEditor } from "@/components/content/content-editor";

export default function EditContentPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return <ContentEditor key={id} contentId={id} />;
}
