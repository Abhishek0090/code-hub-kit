"use client";

import { useEffect, useState } from "react";

export interface ServerStatus {
  piston: boolean;
  cloud: boolean;
  /** Accounts are set up, so signing in works. */
  accounts: boolean;
  /** Password reset emails can be sent (or, in development, logged). */
  passwordReset: boolean;
}

const OFFLINE: ServerStatus = { piston: false, cloud: false, accounts: false, passwordReset: false };

let cached: Promise<ServerStatus> | null = null;

/** Which optional server features are configured (Piston, MongoDB, accounts). Fetched once per page load. */
export function useServerStatus(): ServerStatus | null {
  const [status, setStatus] = useState<ServerStatus | null>(null);
  useEffect(() => {
    cached ??= fetch("/api/status")
      .then((r) => r.json() as Promise<ServerStatus>)
      .catch(() => OFFLINE);
    let live = true;
    cached.then((s) => live && setStatus(s));
    return () => {
      live = false;
    };
  }, []);
  return status;
}
