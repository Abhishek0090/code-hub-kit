import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { betterAuth } from "better-auth";
import { nextCookies } from "better-auth/next-js";
import { passwordResetEnabled, sendResetEmail } from "./mail";
import { mongoClient, mongoDb } from "./mongo";

/**
 * Accounts: email and password, with Better Auth storing users and sessions in the same MongoDB as the cloud uploads.
 * The session is a signed, HttpOnly cookie. Passwords are hashed (scrypt) and never stored in plain text.
 *
 *   AUTH_SECRET            32+ random characters; signs sessions
 *   BETTER_AUTH_URL        the site's public address, e.g. https://codehub.example.com (required in production)
 *   RESEND_API_KEY, EMAIL_FROM   optional; send the password reset email (see mail.ts)
 *
 * Nothing is read at import time: next build imports this file before the environment is guaranteed.
 */

/** Null when accounts are fully set up, otherwise a message that says what to set. */
export function authConfigError(): string | null {
  if (!process.env.MONGODB_URI) return "Accounts are stored in MongoDB. Set MONGODB_URI in .env.local and restart.";
  if (!process.env.AUTH_SECRET) return "Sign-in is not set up. Set AUTH_SECRET in .env.local and restart.";
  if (process.env.AUTH_SECRET.length < 32) return "AUTH_SECRET is too short. Use at least 32 random characters.";
  if (process.env.NODE_ENV === "production" && !process.env.BETTER_AUTH_URL) {
    return "Set BETTER_AUTH_URL to this site's public address (for example https://codehub.example.com).";
  }
  return null;
}

function createAuth() {
  return betterAuth({
    secret: process.env.AUTH_SECRET,
    baseURL: process.env.BETTER_AUTH_URL,
    database: mongodbAdapter(mongoDb(), { client: mongoClient() }),
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 8,
      maxPasswordLength: 128,
      resetPasswordTokenExpiresIn: 60 * 60,
      // A reset signs the account out everywhere, in case the old password was stolen.
      revokeSessionsOnPasswordReset: true,
      ...(passwordResetEnabled()
        ? {
            sendResetPassword: async ({ user, url }: { user: { email: string }; url: string }) => {
              // Never fail the request: an error here would show which addresses have an account.
              try {
                await sendResetEmail(user.email, url);
              } catch (e) {
                console.error("[Code Hub] Could not send the password reset email:", e instanceof Error ? e.message : e);
              }
            },
          }
        : {}),
    },
    session: { expiresIn: 60 * 60 * 24 * 7, updateAge: 60 * 60 * 24 },
    // Counted in MongoDB so every serverless instance shares one count.
    rateLimit: {
      enabled: true,
      storage: "database",
      window: 60,
      max: 60,
      customRules: {
        "/sign-in/email": { window: 60, max: 10 },
        "/sign-up/email": { window: 60, max: 5 },
        "/request-password-reset": { window: 60, max: 3 },
        "/reset-password": { window: 60, max: 10 },
      },
    },
    plugins: [nextCookies()], // keep last
  });
}

const g = globalThis as { __codeHubAuth?: ReturnType<typeof createAuth> };

/** The Better Auth instance. Throws the setup message when accounts are not configured. */
export function getAuth() {
  const problem = authConfigError();
  if (problem) throw new Error(problem);
  return (g.__codeHubAuth ??= createAuth());
}
