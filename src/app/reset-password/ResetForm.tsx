"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { Alert } from "@/components/auth/Alert";
import PasswordInput from "@/components/auth/PasswordInput";
import { authLink, authSubmit } from "@/components/auth/styles";
import { authClient } from "@/lib/auth-client";

export default function ResetForm({ token, invalid }: { token?: string; invalid: boolean }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  if (done) {
    return (
      <div className="space-y-4">
        <Alert kind="ok">Your password was changed. You were signed out everywhere, so sign in with the new one.</Alert>
        <Link href="/login" className={authSubmit}>
          Go to sign in
        </Link>
      </div>
    );
  }

  if (invalid || !token) {
    return (
      <div className="space-y-4">
        <Alert>This reset link is invalid or has expired. Links work once and last 1 hour.</Alert>
        <Link href="/forgot-password" className={`block text-center ${authLink}`}>
          Get a new link
        </Link>
      </div>
    );
  }

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const password = String(form.get("password") ?? "");
    if (password !== String(form.get("confirm") ?? "")) {
      setError("The two passwords are not the same.");
      return;
    }
    setBusy(true);
    setError(null);
    const { error: err } = await authClient.resetPassword({ newPassword: password, token: token! });
    setBusy(false);
    if (err) setError(err.message ?? "Could not change the password. Request a new link.");
    else setDone(true);
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      {error && <Alert>{error}</Alert>}
      <div>
        <label htmlFor="password" className="mb-1.5 block text-sm font-medium text-zinc-700 dark:text-zinc-300">
          New password
        </label>
        <PasswordInput id="password" name="password" autoComplete="new-password" />
      </div>
      <div>
        <label htmlFor="confirm" className="mb-1.5 block text-sm font-medium text-zinc-700 dark:text-zinc-300">
          Confirm new password
        </label>
        <PasswordInput id="confirm" name="confirm" autoComplete="new-password" placeholder="Type it again" />
      </div>
      <button type="submit" disabled={busy} className={authSubmit}>
        {busy && <span className="size-4 animate-spin rounded-full border-2 border-white/40 border-t-white" aria-hidden />}
        Change password
      </button>
    </form>
  );
}
