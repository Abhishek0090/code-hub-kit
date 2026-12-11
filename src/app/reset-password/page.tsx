import type { Metadata } from "next";
import { Suspense } from "react";
import AuthShell from "@/components/auth/AuthShell";
import ResetForm from "./ResetForm";

export const metadata: Metadata = { title: "Choose a new password", robots: { index: false, follow: false } };

async function Form({ searchParams }: Pick<PageProps<"/reset-password">, "searchParams">) {
  const { token, error } = await searchParams;
  return <ResetForm token={typeof token === "string" ? token : undefined} invalid={typeof error === "string"} />;
}

export default function ResetPasswordPage({ searchParams }: PageProps<"/reset-password">) {
  return (
    <AuthShell title="Choose a new password" subtitle="Use at least 8 characters.">
      <Suspense fallback={<p className="py-2 text-center text-sm text-zinc-500">Loading...</p>}>
        <Form searchParams={searchParams} />
      </Suspense>
    </AuthShell>
  );
}
