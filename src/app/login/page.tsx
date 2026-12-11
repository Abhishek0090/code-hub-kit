import type { Metadata } from "next";
import Link from "next/link";
import { signInMandatory } from "@/lib/access";
import { Suspense } from "react";
import AuthShell from "@/components/auth/AuthShell";
import LoginForm from "./LoginForm";

export const metadata: Metadata = { title: "Sign in", robots: { index: false, follow: false } };

async function LoginFormWithNext({ searchParams }: Pick<PageProps<"/login">, "searchParams">) {
  const { next, error } = await searchParams;
  return <LoginForm next={typeof next === "string" ? next : undefined} error={typeof error === "string" ? error : undefined} />;
}

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <AuthShell
      title="Sign in to Code Hub"
      subtitle={signInMandatory() ? "A free account is needed to use the tools." : "For cloud upload and server-side run. The browser tools need no account."}
      footer={
        <>
          By continuing you agree to the{" "}
          <Link href="/terms" className="underline hover:text-zinc-700 dark:hover:text-zinc-300">
            terms
          </Link>{" "}
          and the{" "}
          <Link href="/privacy" className="underline hover:text-zinc-700 dark:hover:text-zinc-300">
            privacy policy
          </Link>
          .
        </>
      }
    >
      <Suspense fallback={<p className="py-2 text-center text-sm text-zinc-500">Loading sign-in form...</p>}>
        <LoginFormWithNext searchParams={searchParams} />
      </Suspense>
    </AuthShell>
  );
}
