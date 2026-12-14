"use client";

import { useState } from "react";
import { promptInstall, useInstallState } from "@/lib/pwa";

const icon = (
  <svg viewBox="0 0 24 24" className="size-4 shrink-0" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M12 3v12M7 10.5l5 5 5-5M5 20h14" />
  </svg>
);

const HELP = "In Safari, tap the Share button, then Add to Home Screen.";

/**
 * "Install app". Shows only where installing is possible and not done yet: a one-click install in Chrome, Edge and on
 * Android, and the Share > Add to Home Screen steps on iPhone and iPad. Firefox on desktop has no install, so it shows nothing.
 */
export default function InstallButton({ variant }: { variant: "sidebar" | "header" }) {
  const state = useInstallState();
  const [help, setHelp] = useState(false);
  if (state === "installed" || state === "none") return null;

  const onClick = () => (state === "prompt" ? void promptInstall() : setHelp((h) => !h));

  if (variant === "header") {
    return (
      <div className="relative">
        <button
          type="button"
          onClick={onClick}
          className="flex items-center gap-1.5 rounded-lg border border-zinc-300 px-3 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
        >
          {icon}
          Install app
        </button>
        {help && (
          <p role="status" className="absolute right-0 top-full z-40 mt-2 w-60 rounded-lg border border-zinc-200 bg-white p-3 text-xs text-zinc-600 shadow-lg dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300">
            {HELP}
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="mb-3">
      <button
        type="button"
        onClick={onClick}
        className="-mx-2 flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800/60 dark:hover:text-zinc-100"
      >
        {icon}
        Install app
      </button>
      {help && (
        <p role="status" className="mt-1">
          {HELP}
        </p>
      )}
    </div>
  );
}
