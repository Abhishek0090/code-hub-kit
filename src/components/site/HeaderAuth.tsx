"use client";

import Link from "next/link";
import { authClient } from "@/lib/auth-client";

/** The header's right side: Sign in for visitors, nothing extra once signed in. Never blocks the page. */
export default function HeaderAuth() {
  const { data: session, isPending } = authClient.useSession();
  return (
    <>
      {!isPending && !session && (
        <Link href="/login" className="rounded-lg px-3 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800">
          Sign in
        </Link>
      )}
      <Link href="/project" className="rounded-lg bg-blue-600 px-3.5 py-2 text-sm font-medium text-white shadow-sm hover:bg-blue-500">
        Open the tools
      </Link>
    </>
  );
}
