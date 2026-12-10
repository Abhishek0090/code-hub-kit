"use client";

import { useEffect, useState } from "react";

export interface ServerStatus {
  piston: boolean;
  cloud: boolean;
  /** Accounts are set up, so signing in works. */
  accounts: boolean;
  /** Which sign-in methods are on. `email` is development only. */
  providers: { github: boolean; google: boolean; email: boolean };
}

const OFFLINE: ServerStatus = {
  piston: false,
  cloud: false,
  accounts: false,
  providers: { github: false, google: false, email: false },
};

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
