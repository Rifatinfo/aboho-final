"use client";

import { NotificationsList } from "@/components/editorial/notifications-list";
import { PageHeader } from "@/components/ui/kit";

export default function WriterNotificationsPage() {
  return (
    <>
      <PageHeader title="Notifications" description="Feedback, revision requests, approvals and replies from your editor." />
      <NotificationsList endpoint="/writer/notifications" hrefBase="/writer/content" />
    </>
  );
}
