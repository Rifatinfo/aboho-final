import { timingSafeEqual } from "node:crypto";
import { revalidateTag } from "next/cache";

/**
 * Called by the API after every change in the admin portal. Drops the cached
 * CMS data so the next visit shows the change. Needs REVALIDATE_SECRET to be
 * set to the same value here and in abaha-server.
 */
export async function POST(request: Request) {
  const secret = process.env.REVALIDATE_SECRET;
  const given = request.headers.get("x-revalidate-secret") ?? "";
  const matches = Boolean(secret) && given.length === secret!.length && timingSafeEqual(Buffer.from(given), Buffer.from(secret!));
  if (!matches) return Response.json({ revalidated: false }, { status: 401 });

  revalidateTag("cms", { expire: 0 });
  return Response.json({ revalidated: true });
}
