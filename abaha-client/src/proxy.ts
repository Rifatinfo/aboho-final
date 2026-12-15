import { NextResponse, type NextRequest } from "next/server";


// const AUTH_PAGES: string[] = [ROUTES.LOGIN, ROUTES.REGISTER];

/**
 * Optimistic redirects only, based on the presence of the API's session flag
 * cookie. It never verifies tokens: the Express API is the source of truth and
 * RequireAuth handles expired sessions on the client.
 */
export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  // const hasSession = request.cookies.has(SESSION_FLAG_COOKIE);

  // if (pathname.startsWith(ROUTES.DASHBOARD) && !hasSession) {
  //   const loginUrl = new URL(ROUTES.LOGIN, request.url);
  //   loginUrl.searchParams.set("next", `${pathname}${search}`);
  //   return NextResponse.redirect(loginUrl);
  // }

  // if (AUTH_PAGES.includes(pathname) && hasSession) {
  //   return NextResponse.redirect(new URL(ROUTES.DASHBOARD, request.url));
  // }

  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*", "/login", "/register"],
};
