import { connection } from "next/server";
import { authConfigError, authProviders } from "@/lib/auth";

/** Which optional server features are configured, so the UI can explain what's missing. */
export async function GET() {
  // Read the environment per request, not once at build time.
  await connection();
  return Response.json(
    {
      piston: Boolean(process.env.PISTON_URL),
      cloud: Boolean(process.env.MONGODB_URI),
      accounts: authConfigError() === null,
      providers: authProviders(),
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
