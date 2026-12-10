import { createHash, randomBytes } from "node:crypto";
import { request, type APIRequestContext } from "@playwright/test";

export const BASE = process.env.E2E_BASE_URL ?? "http://localhost:3457";
/** The accounts tests create users and rely on the small limits that scripts/e2e.ts sets. */
export const AUTH = process.env.E2E_AUTH === "1";

export const sha256 = (buf: Buffer) => createHash("sha256").update(buf).digest("hex");

let nextIp = 1;
/**
 * A fresh address for X-Forwarded-For. Better Auth limits sign-ups per IP (5 a minute), so tests that make many accounts
 * each pretend to come from their own address, as real visitors would.
 */
export const fakeIp = () => `10.${(nextIp >> 16) & 255}.${(nextIp >> 8) & 255}.${nextIp++ & 255}`;

/** A browser-less client with its own cookie jar, so one test can play two people. Better Auth needs a matching Origin. */
export const client = (ip = fakeIp()): Promise<APIRequestContext> =>
  request.newContext({ baseURL: BASE, extraHTTPHeaders: { Origin: BASE, "X-Forwarded-For": ip }, maxRedirects: 0 });

export const uniqueEmail = (name: string) => `${name}-${randomBytes(4).toString("hex")}@example.com`;

/** Creates an account and leaves the client signed in. */
export async function signUp(c: APIRequestContext, name: string) {
  const email = uniqueEmail(name);
  const res = await c.post("/api/auth/sign-up/email", { data: { email, password: `${name}-password-1`, name } });
  if (!res.ok()) throw new Error(`Sign-up failed: ${res.status()} ${await res.text()}`);
  return { email, password: `${name}-password-1` };
}

/** The file entry the upload API expects for one small text file. */
export const fileEntry = (fileName: string, bytes: Buffer) => ({
  fileName,
  format: "file",
  part: 1,
  parts: 1,
  fileCount: 1,
  size: bytes.length,
  sha256: sha256(bytes),
});
