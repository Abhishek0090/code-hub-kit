import type { Metadata } from "next";
import AuthShell from "@/components/auth/AuthShell";
import { authSubmit } from "@/components/auth/styles";

export const metadata: Metadata = { title: "Offline", robots: { index: false, follow: false } };

/** Shown by the service worker (public/sw.js) when a page is opened without a connection. */
export default function OfflinePage() {
  return (
    <AuthShell title="You are offline" subtitle="Code Hub needs a connection to open. Your files were not sent anywhere.">
      {/* A plain link on purpose: it reloads the page, which is what retrying needs. */}
      <a href="/project" className={authSubmit}>
        Try again
      </a>
    </AuthShell>
  );
}
