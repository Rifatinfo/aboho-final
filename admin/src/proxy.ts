import { NextResponse, type NextRequest } from "next/server";
import { PUBLIC_ADMIN_PATHS, ROUTES, SESSION_FLAG_COOKIE } from "@/constants/routes";

/**
 * Optimistic redirects only, based on the presence of the API's session flag
 * cookie. It never verifies the role: the Express API is the authority for
 * every /cms endpoint, and the portal layout handles a non-staff or expired
 * session on the client.
 */
export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  // The API sends failed Google sign-ins to <origin>/login?error=<code>.
  if (pathname === "/login") return NextResponse.redirect(new URL(`${ROUTES.LOGIN}${search}`, request.url));

  const hasSession = request.cookies.has(SESSION_FLAG_COOKIE);
  if (pathname === "/writer") return NextResponse.redirect(new URL(ROUTES.WRITER_HOME, request.url));
  const isPublic = PUBLIC_ADMIN_PATHS.includes(pathname);

  if (!isPublic && !hasSession) {
    const loginUrl = new URL(ROUTES.LOGIN, request.url);
    loginUrl.searchParams.set("next", `${pathname}${search}`);
    return NextResponse.redirect(loginUrl);
  }

  if (pathname === ROUTES.LOGIN && hasSession && !request.nextUrl.searchParams.has("error")) {
    return NextResponse.redirect(new URL(ROUTES.HOME, request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/writer/:path*", "/writer", "/login"],
};
