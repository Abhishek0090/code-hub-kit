import type { ReactNode } from "react";

const tone = {
  error: "border-red-200 bg-red-50 text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300",
  ok: "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300",
};

export function Alert({ children, kind = "error" }: { children: ReactNode; kind?: "error" | "ok" }) {
  return (
    <p role={kind === "error" ? "alert" : "status"} className={`flex items-center gap-2 rounded-lg border px-3 py-2.5 text-sm ${tone[kind]}`}>
      <svg viewBox="0 0 24 24" className="size-4 shrink-0" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        {kind === "error" ? (
          <>
            <circle cx="12" cy="12" r="9" />
            <path d="M12 8v4M12 16h.01" />
          </>
        ) : (
          <>
            <circle cx="12" cy="12" r="9" />
            <path d="m8.5 12.5 2.5 2.5 4.5-5" />
          </>
        )}
      </svg>
      <span>{children}</span>
    </p>
  );
}
