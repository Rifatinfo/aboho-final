"use client";

import { NotificationsList } from "@/components/editorial/notifications-list";
import { PageHeader } from "@/components/ui/kit";

/** Personal notifications: submissions, resubmissions and writers' replies. */
export default function InboxPage() {
  return (
    <>
      <PageHeader title="Inbox" description="Submissions, resubmissions and replies from your writers." />
      <NotificationsList endpoint="/cms/inbox" hrefBase="/admin/reviews" />
    </>
  );
}
