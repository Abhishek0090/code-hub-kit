"use client";

import { useEffect } from "react";
import { startInstallCapture } from "@/lib/pwa";

/** Registers the service worker (production only, where the cache is wanted) and starts listening for the install offer. */
export default function PwaRegister() {
  useEffect(() => {
    startInstallCapture();
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" }).catch(() => {});
    }
  }, []);
  return null;
}
