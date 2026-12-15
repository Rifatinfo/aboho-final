import Link from "next/link";
import { ROUTES } from "@/constants/routes";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-3 px-4 text-center">
      <p className="text-sm font-semibold text-brand">404</p>
      <h1 className="text-2xl font-semibold">This page does not exist</h1>
      <p className="text-sm text-muted">The link may be old, or the item was deleted.</p>
      <Link href={ROUTES.HOME} className="mt-2 text-sm font-medium text-brand hover:underline">
        Go to the dashboard
      </Link>
    </div>
  );
}
