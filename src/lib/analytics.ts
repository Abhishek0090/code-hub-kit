import { init, track as plausibleTrack } from "@plausible-analytics/tracker";

/**
 * Visit statistics with Plausible (https://plausible.io): no cookies, no stored identifiers, so no consent banner.
 * Off until NEXT_PUBLIC_PLAUSIBLE_DOMAIN is set. NEXT_PUBLIC_PLAUSIBLE_ENDPOINT points at a self-hosted instance or a
 * proxy on your own domain (which also gets past ad blockers).
 *
 * Only page views and the named events below are sent. Never put file names, code or anything the visitor typed in an
 * event's props: they are for counts and choices such as a language or a format.
 */
export type EventName = "Project packed" | "Code run" | "Upload done" | "Cloud download" | "Sign-in started" | "Signed up";

let ready = false;

/** Called once from instrumentation-client.ts. Does nothing without a domain, on the server, or when the visitor sends Do Not Track. */
export function initAnalytics() {
  const domain = process.env.NEXT_PUBLIC_PLAUSIBLE_DOMAIN;
  if (ready || !domain || typeof window === "undefined" || navigator.doNotTrack === "1") return;
  init({
    domain,
    endpoint: process.env.NEXT_PUBLIC_PLAUSIBLE_ENDPOINT || undefined,
    logging: false,
    // Addresses carry things like ?next=/scripts. Keep the path, drop the query and the fragment.
    transformRequest: (payload) => ({ ...payload, u: payload.u.split(/[?#]/)[0] }),
  });
  ready = true;
}

export function track(name: EventName, props?: Record<string, string | number | boolean>) {
  if (!ready) return;
  try {
    plausibleTrack(name, props ? { props } : {});
  } catch {
    // Statistics must never break a page.
  }
}
