"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Alert } from "@/components/auth/Alert";
import PasswordInput from "@/components/auth/PasswordInput";
import { authField, authLink, authSubmit } from "@/components/auth/styles";
import { authClient } from "@/lib/auth-client";
import { useServerStatus } from "@/lib/useServerStatus";

/** Only same-site paths, so ?next= can't send someone to another domain. */
const safeNext = (next: string | undefined) => (next && next.startsWith("/") && !next.startsWith("//") ? next : "/project");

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
          <input id="email" name="email" type="email" autoComplete="email" required placeholder="you@example.com" className={authField} />
        </div>
        <div>
          <div className="mb-1.5 flex items-baseline justify-between">
            <label htmlFor="password" className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
              Password
            </label>
            {!creating && status.passwordReset && (
              <Link href="/forgot-password" className="text-xs text-blue-600 hover:underline dark:text-blue-400">
                Forgot password?
              </Link>
            )}
          </div>
          <PasswordInput id="password" name="password" autoComplete={creating ? "new-password" : "current-password"} />
        </div>
        <button type="submit" disabled={busy || !status.accounts} className={authSubmit}>
          {busy && <span className="size-4 animate-spin rounded-full border-2 border-white/40 border-t-white" aria-hidden />}
          {creating ? "Create account" : "Sign in"}
        </button>
        <button
          type="button"
          onClick={() => {
            setCreating((c) => !c);
            setMessage(null);
          }}
          className={`w-full text-center ${authLink}`}
        >
          {creating ? "Have an account? Sign in" : "New here? Create an account"}
        </button>
      </form>
    </div>
  );
}
