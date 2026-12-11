import { connection } from "next/server";
import { authConfigError } from "@/lib/auth";
import { passwordResetEnabled } from "@/lib/mail";

/** Which optional server features are configured, so the UI can explain what's missing. */
export async function GET() {
  // Read the environment per request, not once at build time.
  await connection();
  return Response.json(
    {
      piston: Boolean(process.env.PISTON_URL),
      cloud: Boolean(process.env.MONGODB_URI),
      accounts: authConfigError() === null,
      passwordReset: passwordResetEnabled(),
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
