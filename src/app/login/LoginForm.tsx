"use client";

import { track } from "@/lib/analytics";
import { useRouter } from "next/navigation";
import { useState, type FormEvent, type ReactNode } from "react";
import { authClient } from "@/lib/auth-client";
import { useServerStatus } from "@/lib/useServerStatus";

const field =
  "w-full rounded-lg border border-zinc-300 bg-white px-3 py-2.5 text-sm text-zinc-900 outline-none transition placeholder:text-zinc-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/15 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:placeholder:text-zinc-600";

const providerButton =
  "flex w-full items-center justify-center gap-2.5 rounded-lg border border-zinc-300 bg-white px-4 py-2.5 text-sm font-medium text-zinc-800 shadow-sm transition hover:bg-zinc-50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-500/20 disabled:cursor-not-allowed disabled:opacity-60 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800";

const GITHUB = (
  <svg viewBox="0 0 24 24" className="size-[18px]" fill="currentColor" aria-hidden>
    <path d="M12 .5a11.5 11.5 0 0 0-3.64 22.41c.58.1.79-.25.79-.56v-2c-3.2.7-3.88-1.37-3.88-1.37-.52-1.33-1.28-1.69-1.28-1.69-1.04-.71.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.78 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.83 1.19 3.09 0 4.42-2.69 5.39-5.25 5.68.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 12 .5z" />
  </svg>
);

const GOOGLE = (
  <svg viewBox="0 0 24 24" className="size-[18px]" aria-hidden>
    <path fill="#4285F4" d="M23.5 12.27c0-.85-.08-1.66-.22-2.45H12v4.64h6.46a5.52 5.52 0 0 1-2.4 3.62v3h3.88c2.27-2.09 3.56-5.17 3.56-8.81z" />
    <path fill="#34A853" d="M12 24c3.24 0 5.96-1.07 7.94-2.92l-3.88-3a7.2 7.2 0 0 1-10.7-3.78H1.36v3.1A12 12 0 0 0 12 24z" />
    <path fill="#FBBC05" d="M5.36 14.3a7.2 7.2 0 0 1 0-4.6v-3.1H1.36a12 12 0 0 0 0 10.8z" />
    <path fill="#EA4335" d="M12 4.75c1.76 0 3.34.6 4.58 1.8l3.44-3.44A12 12 0 0 0 1.36 6.6l4 3.1A7.2 7.2 0 0 1 12 4.75z" />
  </svg>
);

/** Only same-site paths, so ?next= can't send someone to another domain. */
const safeNext = (next: string | undefined) => (next && next.startsWith("/") && !next.startsWith("//") ? next : "/project");

const ERRORS: Record<string, string> = {
  access_denied: "Sign-in was cancelled.",
  account_not_linked: "That email is already used by another sign-in method.",
};

function Alert({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
      <svg viewBox="0 0 24 24" className="size-4 shrink-0" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 8v4M12 16h.01" />
      </svg>
      {children}
    </p>
  );
}

export default function LoginForm({ next, error }: { next?: string; error?: string }) {
  const router = useRouter();
  const status = useServerStatus();
  const [message, setMessage] = useState<string | null>(error ? (ERRORS[error] ?? "Sign-in failed. Try again.") : null);
  const [busy, setBusy] = useState(false);
  const [creating, setCreating] = useState(false);
  const target = safeNext(next);

  async function social(provider: "github" | "google") {
    setBusy(true);
    setMessage(null);
    track("Sign-in started", { provider });
    const { error: err } = await authClient.signIn.social({ provider, callbackURL: target });
    // On success the browser leaves for the provider, so this only runs when that failed.
    if (err) {
      setMessage(err.message ?? "Could not start sign-in.");
      setBusy(false);
    }
  }

  async function email(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const address = String(form.get("email") ?? "");
    const password = String(form.get("password") ?? "");
    setBusy(true);
    setMessage(null);
    const { error: err } = creating
      ? await authClient.signUp.email({ email: address, password, name: address.split("@")[0] || "Developer" })
      : await authClient.signIn.email({ email: address, password });
    if (err) {
      setMessage(err.message ?? "Sign-in failed.");
      setBusy(false);
      return;
    }
    if (creating) track("Signed up", { provider: "email" });
    router.push(target);
    router.refresh();
  }

  if (!status) return <p className="py-2 text-center text-sm text-zinc-500">Loading sign-in options...</p>;

  const { github, google, email: emailOn } = status.providers;
  const any = github || google || emailOn;

  return (
    <div className="space-y-3">
      {message && <Alert>{message}</Alert>}
      {!status.accounts && (
        <Alert>
          Sign-in is not set up on this server yet. The site owner needs to set <code className="font-mono">MONGODB_URI</code>,{" "}
          <code className="font-mono">AUTH_SECRET</code> and a GitHub or Google login.
        </Alert>
      )}

      {github && (
        <button onClick={() => social("github")} disabled={busy || !status.accounts} className={providerButton}>
          {GITHUB}
          Continue with GitHub
        </button>
      )}
      {google && (
        <button onClick={() => social("google")} disabled={busy || !status.accounts} className={providerButton}>
          {GOOGLE}
          Continue with Google
        </button>
      )}

      {emailOn && (
        <>
          {(github || google) && (
            <div className="flex items-center gap-3 py-1 text-xs text-zinc-400">
              <span className="h-px flex-1 bg-zinc-200 dark:bg-zinc-800" />
              or with email
              <span className="h-px flex-1 bg-zinc-200 dark:bg-zinc-800" />
            </div>
          )}
          <form onSubmit={email} className="space-y-3">
            <div>
              <label htmlFor="email" className="mb-1.5 block text-sm font-medium text-zinc-700 dark:text-zinc-300">
                Email
              </label>
              <input id="email" name="email" type="email" autoComplete="email" required placeholder="you@example.com" className={field} />
            </div>
            <div>
              <label htmlFor="password" className="mb-1.5 block text-sm font-medium text-zinc-700 dark:text-zinc-300">
                Password
              </label>
              <input
                id="password"
                name="password"
                type="password"
                autoComplete={creating ? "new-password" : "current-password"}
                minLength={8}
                required
                placeholder="At least 8 characters"
                className={field}
              />
            </div>
            <button
              type="submit"
              disabled={busy || !status.accounts}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-blue-500 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-500/30 disabled:cursor-not-allowed disabled:opacity-70"
            >
              {busy && <span className="size-4 animate-spin rounded-full border-2 border-white/40 border-t-white" aria-hidden />}
              {creating ? "Create account" : "Sign in"}
            </button>
            <button
              type="button"
              onClick={() => {
                setCreating((c) => !c);
                setMessage(null);
              }}
              className="w-full text-center text-sm text-blue-600 hover:underline dark:text-blue-400"
            >
              {creating ? "Have an account? Sign in" : "New here? Create an account"}
            </button>
            <p className="text-center text-xs text-zinc-500">Email accounts are turned on for this copy of the site.</p>
          </form>
        </>
      )}

      {status.accounts && !any && <Alert>No sign-in method is turned on.</Alert>}
    </div>
  );
}
