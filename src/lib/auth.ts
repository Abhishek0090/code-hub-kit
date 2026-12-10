import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { betterAuth } from "better-auth";
import { nextCookies } from "better-auth/next-js";
import { mongoClient, mongoDb } from "./mongo";

/**
 * Accounts, with Better Auth storing users and sessions in the same MongoDB as the cloud uploads.
 *
 *   AUTH_SECRET            32+ random characters; signs sessions
 *   BETTER_AUTH_URL        the site's public address, e.g. https://codehub.example.com (required in production)
 *   GITHUB_CLIENT_ID / GITHUB_CLIENT_SECRET   turns on "Continue with GitHub"
 *   GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET   turns on "Continue with Google"
 *
 * In production only GitHub and Google can sign in, so nobody can mint free accounts to get around the per-account
 * limits. Email and password sign-up is on in development, so you can try the app without OAuth keys. In production it
 * stays off unless you set AUTH_EMAIL_SIGNUP=on, for a private copy where you control who can reach the site.
 *
 * Nothing is read at import time: next build imports this file before the environment is guaranteed.
 */
export interface AuthProviders {
  github: boolean;
  google: boolean;
  /** Email and password. Development, or AUTH_EMAIL_SIGNUP=on. */
  email: boolean;
}

export function authProviders(): AuthProviders {
  return {
    github: Boolean(process.env.GITHUB_CLIENT_ID && process.env.GITHUB_CLIENT_SECRET),
    google: Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET),
    email: process.env.NODE_ENV !== "production" || process.env.AUTH_EMAIL_SIGNUP === "on",
  };
}

/** Null when accounts are fully set up, otherwise a message that says what to set. */
export function authConfigError(): string | null {
  if (!process.env.MONGODB_URI) return "Accounts are stored in MongoDB. Set MONGODB_URI in .env.local and restart.";
  if (!process.env.AUTH_SECRET) return "Sign-in is not set up. Set AUTH_SECRET in .env.local and restart.";
  if (process.env.AUTH_SECRET.length < 32) return "AUTH_SECRET is too short. Use at least 32 random characters.";
  if (process.env.NODE_ENV === "production" && !process.env.BETTER_AUTH_URL) {
    return "Set BETTER_AUTH_URL to this site's public address (for example https://codehub.example.com).";
  }
  const p = authProviders();
  if (!p.github && !p.google && !p.email) {
    return "No sign-in method is set up. Set GITHUB_CLIENT_ID and GITHUB_CLIENT_SECRET, or GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET.";
  }
  return null;
}

function createAuth() {
  const p = authProviders();
  return betterAuth({
    secret: process.env.AUTH_SECRET,
    baseURL: process.env.BETTER_AUTH_URL,
    database: mongodbAdapter(mongoDb(), { client: mongoClient() }),
    emailAndPassword: { enabled: p.email },
    socialProviders: {
      ...(p.github
        ? { github: { clientId: process.env.GITHUB_CLIENT_ID!, clientSecret: process.env.GITHUB_CLIENT_SECRET! } }
        : {}),
      ...(p.google
        ? { google: { clientId: process.env.GOOGLE_CLIENT_ID!, clientSecret: process.env.GOOGLE_CLIENT_SECRET! } }
        : {}),
    },
    // The provider tokens are only needed to finish sign-in, so keep them encrypted at rest.
    account: { encryptOAuthTokens: true },
    session: { expiresIn: 60 * 60 * 24 * 7, updateAge: 60 * 60 * 24 },
    // Counted in MongoDB so every serverless instance shares one count.
    rateLimit: {
      enabled: true,
      storage: "database",
      window: 60,
      max: 60,
      customRules: { "/sign-in/email": { window: 60, max: 10 }, "/sign-up/email": { window: 60, max: 5 } },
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
