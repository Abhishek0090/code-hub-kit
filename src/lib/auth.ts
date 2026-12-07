/**
 * One login for the whole site. The username, password and signing secret come from the environment:
 *
 *   AUTH_USERNAME   who may sign in
 *   AUTH_PASSWORD   their password
 *   AUTH_SECRET     signs the session cookie (16+ random characters)
 *
 * The session cookie holds "<expiry>.<hmac>", so proxy.ts can check it without a database. Uses Web Crypto so it
 * runs in any runtime. Nothing is read at import time: next build imports this file before the environment is
 * guaranteed.
 */
export const SESSION_COOKIE = "codehub_session";
export const SESSION_MAX_AGE = 60 * 60 * 24 * 7; // seconds

const MIN_SECRET_LENGTH = 16;
const encoder = new TextEncoder();

/** Null when sign-in is fully configured, otherwise a message that says what to set. */
export function authConfigError(): string | null {
  const missing = ["AUTH_USERNAME", "AUTH_PASSWORD", "AUTH_SECRET"].filter((name) => !process.env[name]);
  if (missing.length) {
    return `Sign-in is not set up. Set ${missing.join(", ")} in .env.local (or your host's environment variables) and restart.`;
  }
  if (process.env.AUTH_SECRET!.length < MIN_SECRET_LENGTH) {
    return `AUTH_SECRET is too short. Use at least ${MIN_SECRET_LENGTH} random characters.`;
  }
  return null;
}

const key = () =>
  crypto.subtle.importKey("raw", encoder.encode(process.env.AUTH_SECRET), { name: "HMAC", hash: "SHA-256" }, false, [
    "sign",
    "verify",
  ]);

const toHex = (buf: ArrayBuffer) => Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, "0")).join("");

const fromHex = (hex: string) => {
  if (!/^[0-9a-f]{64}$/.test(hex)) return null;
  return Uint8Array.from(hex.match(/../g)!, (h) => parseInt(h, 16));
};

const message = (expires: string) => encoder.encode(`session:${process.env.AUTH_USERNAME}:${expires}`);

export async function createSession(): Promise<string> {
  const problem = authConfigError();
  if (problem) throw new Error(problem);
  const expires = String(Date.now() + SESSION_MAX_AGE * 1000);
  return `${expires}.${toHex(await crypto.subtle.sign("HMAC", await key(), message(expires)))}`;
}

/** False for a missing, forged, expired or unconfigured session: nobody gets in until auth is set up. */
export async function verifySession(token: string | undefined): Promise<boolean> {
  if (!token || authConfigError()) return false;
  const [expires, sigHex] = token.split(".");
  const sig = sigHex ? fromHex(sigHex) : null;
  if (!sig || !/^\d+$/.test(expires) || Number(expires) < Date.now()) return false;
  return crypto.subtle.verify("HMAC", await key(), sig, message(expires));
}

const sha256 = async (text: string) => new Uint8Array(await crypto.subtle.digest("SHA-256", encoder.encode(text)));

/** Compares equal-length hashes, so the time taken doesn't reveal how much of a guess was right. */
async function sameText(a: string, b: string): Promise<boolean> {
  const [x, y] = await Promise.all([sha256(a), sha256(b)]);
  let diff = 0;
  for (let i = 0; i < x.length; i++) diff |= x[i] ^ y[i];
  return diff === 0;
}

export async function checkCredentials(username: string, password: string): Promise<boolean> {
  if (authConfigError()) return false;
  // Check both fields every time, so a wrong username takes as long as a wrong password.
  const [userOk, passOk] = await Promise.all([
    sameText(username.trim(), process.env.AUTH_USERNAME!.trim()),
    sameText(password, process.env.AUTH_PASSWORD!),
  ]);
  return userOk && passOk;
}
