import { getSessionCookie } from "better-auth/cookies";
import { NextResponse, type NextRequest } from "next/server";

/**
 * Sends signed-out visitors from the account-only pages to /login. This is only a quick check that a session cookie
 * exists, so it can be fooled: the real access check is requireUser() in each API route (src/lib/session.ts), and
 * those routes hold all the data. Everything else on the site is public.
 */
export function proxy(request: NextRequest) {
  if (getSessionCookie(request)) return NextResponse.next();
  const { pathname, search } = request.nextUrl;
  const login = new URL("/login", request.url);
  login.searchParams.set("next", pathname + search);
  return NextResponse.redirect(login);
}

export const config = {
  matcher: ["/upload/:path*", "/scripts/:path*"],
};
