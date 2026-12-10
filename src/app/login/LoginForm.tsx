"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent, type ReactNode } from "react";
import { authClient } from "@/lib/auth-client";
import { useServerStatus } from "@/lib/useServerStatus";

const field =
  "w-full rounded-lg border border-zinc-300 bg-white px-3 py-2.5 text-sm text-zinc-900 outline-none transition placeholder:text-zinc-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/15 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:placeholder:text-zinc-600";

/** Only same-site paths, so ?next= can't send someone to another domain. */
const safeNext = (next: string | undefined) => (next && next.startsWith("/") && !next.startsWith("//") ? next : "/project");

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
  const [message, setMessage] = useState<string | null>(error ? "Sign-in failed. Try again." : null);
  const [busy, setBusy] = useState(false);
  const [creating, setCreating] = useState(false);
  const target = safeNext(next);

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
    router.push(target);
    router.refresh();
  }

  if (!status) return <p className="py-2 text-center text-sm text-zinc-500">Loading sign-in options...</p>;

  return (
    <div className="space-y-3">
      {message && <Alert>{message}</Alert>}
      {!status.accounts && (
        <Alert>
          Sign-in is not set up on this server yet. The site owner needs to set <code className="font-mono">MONGODB_URI</code> and <code className="font-mono">AUTH_SECRET</code>.
        </Alert>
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
      </form>
    </div>
  );
}
