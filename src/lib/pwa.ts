"use client";

import { useSyncExternalStore } from "react";

/**
 * What the install button should do. `prompt`: the browser offered an install (Chrome, Edge, Android). `ios`: Safari has
 * no install prompt, so the button explains Share > Add to Home Screen. `installed` and `none` show nothing.
 */
export type InstallState = "installed" | "prompt" | "ios" | "none";

interface InstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

let deferred: InstallPromptEvent | null = null;
let installed = false;
let started = false;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

const standalone = () =>
  window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;

const onIos = () =>
  /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

/** The browser fires beforeinstallprompt once, so listen as early as possible and hold on to the event. */
export function startInstallCapture() {
  if (started || typeof window === "undefined") return;
  started = true;
  installed = standalone();
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferred = e as InstallPromptEvent;
    emit();
  });
  window.addEventListener("appinstalled", () => {
    deferred = null;
    installed = true;
    emit();
  });
}

function snapshot(): InstallState {
  if (installed) return "installed";
  if (deferred) return "prompt";
  return onIos() ? "ios" : "none";
}

export function useInstallState(): InstallState {
  return useSyncExternalStore(
    (listener) => {
      startInstallCapture();
      listeners.add(listener);
      listener(); // the state may have changed between render and subscribe
      return () => listeners.delete(listener);
    },
    snapshot,
    () => "none",
  );
}

/** Opens the browser's own install dialog. Only works while the state is `prompt`. */
export async function promptInstall() {
  if (!deferred) return;
  const event = deferred;
  await event.prompt();
  await event.userChoice;
  deferred = null; // an event can be used once
  emit();
}
