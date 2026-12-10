import { authConfigError, getAuth } from "./auth";

/** Who is signed in, as far as the app needs to know. */
export interface SessionUser {
  id: string;
  email: string;
  name: string;
}

/** The signed-in user for this request, or null. Never throws for "not signed in". */
export async function currentUser(request: Request): Promise<SessionUser | null> {
  if (authConfigError()) return null;
  const session = await getAuth().api.getSession({ headers: request.headers });
  return session ? { id: session.user.id, email: session.user.email, name: session.user.name } : null;
}

/**
 * Guard for API routes: the signed-in user, or a response to return. This is the real access check. The proxy only
 * does a quick cookie check to redirect pages, which anyone can fake, so every route that touches an account's data
 * or spends money calls this.
 *
 *   const auth = await requireUser(req);
 *   if ("response" in auth) return auth.response;
 */
export async function requireUser(request: Request): Promise<{ user: SessionUser } | { response: Response }> {
  const problem = authConfigError();
  if (problem) {
    console.error("[auth]", problem);
    return { response: Response.json({ error: "Sign-in is not available on this server yet." }, { status: 503 }) };
  }
  let user: SessionUser | null;
  try {
    user = await currentUser(request);
  } catch (err) {
    console.error("[auth]", err);
    return { response: Response.json({ error: "Could not check your sign-in. Try again." }, { status: 503 }) };
  }
  if (!user) {
    return {
      response: Response.json({ error: "Sign in to use this.", signInRequired: true }, { status: 401, headers: { "Cache-Control": "no-store" } }),
    };
  }
  return { user };
}
