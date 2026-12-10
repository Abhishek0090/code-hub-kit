"use client";

import * as Sentry from "@sentry/nextjs";
import { useEffect } from "react";

/** The last-resort error screen, used when even the root layout fails. It has to bring its own <html>. */
export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);

  return (
    <html lang="en">
      <body style={{ fontFamily: "system-ui, sans-serif", display: "grid", placeItems: "center", minHeight: "100dvh", margin: 0 }}>
        <div style={{ textAlign: "center", padding: 24 }}>
          <h1 style={{ fontSize: 22 }}>Something went wrong</h1>
          <p style={{ color: "#71717a" }}>The error was reported. You can try again.</p>
          <button onClick={reset} style={{ marginTop: 12, padding: "8px 16px", borderRadius: 8, border: "1px solid #d4d4d8", cursor: "pointer" }}>
            Try again
          </button>
        </div>
      </body>
    </html>
  );
}
