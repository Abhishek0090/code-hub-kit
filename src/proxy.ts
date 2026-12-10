import { getSessionCookie } from "better-auth/cookies";
import { NextResponse, type NextRequest } from "next/server";
import { ALWAYS_PRIVATE, isUnder, signInMandatory, TOOL_PREFIXES } from "@/lib/access";
import { getAuth } from "@/lib/auth";

/**
 * Sends signed-out visitors to /login. Which pages are closed depends on SIGN_IN_MANDATORY (src/lib/access.ts): with
 * yes, every tool page; with no, only /upload and /scripts. The landing, legal and login pages are always open.
 *
 * A cookie can be forged, so a cookie alone is not enough: the session is looked up in the database. If that lookup
 * fails (sign-in not configured, database unreachable) the visitor is treated as signed out and the login page says
 * what is wrong. The API routes check the session again themselves (requireUser), because they hold the data.
 */
async function hasSession(request: NextRequest): Promise<boolean> {
  if (!getSessionCookie(request)) return false;
  try {
    return Boolean(await getAuth().api.getSession({ headers: request.headers }));
  } catch {
    return false;
  }
}

export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const closed = ALWAYS_PRIVATE.some((p) => isUnder(pathname, p)) || (signInMandatory() && TOOL_PREFIXES.some((p) => isUnder(pathname, p)));
  if (!closed || (await hasSession(request))) return NextResponse.next();
  const login = new URL("/login", request.url);
  login.searchParams.set("next", pathname + search);
  return NextResponse.redirect(login);
}

export const config = {
  matcher: ["/project/:path*", "/run/:path*", "/convert/:path*", "/upload/:path*", "/scripts/:path*"],
};
