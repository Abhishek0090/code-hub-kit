"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { Alert } from "@/components/auth/Alert";
import { authField, authLink, authSubmit } from "@/components/auth/styles";
import { authClient } from "@/lib/auth-client";
import { useServerStatus } from "@/lib/useServerStatus";

export default function ForgotForm() {
  const status = useServerStatus();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const address = String(new FormData(e.currentTarget).get("email") ?? "").trim();
    setBusy(true);
    setError(null);
    const { error: err } = await authClient.requestPasswordReset({ email: address, redirectTo: "/reset-password" });
    setBusy(false);
    if (err) setError(err.message ?? "Could not send the email. Try again.");
    else setSentTo(address);
  }

  if (!status) return <p className="py-2 text-center text-sm text-zinc-500">Loading...</p>;

  if (!status.accounts || !status.passwordReset) {
    return (
      <div className="space-y-4">
        <Alert>Password reset is not available on this site. Contact the site owner to get back into your account.</Alert>
        <Link href="/login" className={`block text-center ${authLink}`}>
          Back to sign in
        </Link>
      </div>
    );
  }

  if (sentTo) {
    return (
      <div className="space-y-4">
        <Alert kind="ok">
          If an account exists for <b>{sentTo}</b>, we sent a link to choose a new password. It works for 1 hour.
        </Alert>
        <p className="text-sm text-zinc-500">Nothing in your inbox? Check the spam folder, then try again.</p>
        <Link href="/login" className={`block text-center ${authLink}`}>
          Back to sign in
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      {error && <Alert>{error}</Alert>}
      <div>
        <label htmlFor="email" className="mb-1.5 block text-sm font-medium text-zinc-700 dark:text-zinc-300">
          Email
        </label>
        <input id="email" name="email" type="email" autoComplete="email" required placeholder="you@example.com" className={authField} />
      </div>
      <button type="submit" disabled={busy} className={authSubmit}>
        {busy && <span className="size-4 animate-spin rounded-full border-2 border-white/40 border-t-white" aria-hidden />}
        Send reset link
      </button>
      <Link href="/login" className={`block text-center ${authLink}`}>
        Back to sign in
      </Link>
    </form>
  );
}
