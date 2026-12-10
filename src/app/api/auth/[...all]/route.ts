import { toNextJsHandler } from "better-auth/next-js";
import { authConfigError, getAuth } from "@/lib/auth";

/** Better Auth's endpoints: sign up, sign in and out, session lookup. */
function handler() {
  return toNextJsHandler(getAuth());
}

const notReady = () => Response.json({ error: authConfigError() }, { status: 503 });

export async function GET(req: Request) {
  return authConfigError() ? notReady() : handler().GET(req);
}

export async function POST(req: Request) {
  return authConfigError() ? notReady() : handler().POST(req);
}
