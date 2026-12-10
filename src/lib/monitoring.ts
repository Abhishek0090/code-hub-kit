import type * as Sentry from "@sentry/nextjs";

/**
 * Error reports with Sentry. Off until NEXT_PUBLIC_SENTRY_DSN is set (a DSN is an address, not a secret).
 *
 * Code Hub handles people's source code, so the options below send as little as possible: no request bodies (that is
 * where pasted code would be), no cookies or headers, no user or IP details, no variable values, no query strings, and no
 * Session Replay (it would record the editor). What is left is the error message, the stack trace, the page path and the
 * browser. Do not turn Replay on, or loosen `dataCollection`, without updating the privacy policy.
 */
export const sentryDsn = () => process.env.NEXT_PUBLIC_SENTRY_DSN || undefined;

const stripQuery = (url: string) => url.split(/[?#]/)[0];

type Options = NonNullable<Parameters<typeof Sentry.init>[0]>;

export function sentryOptions(): Options {
  return {
    dsn: sentryDsn(),
    environment: process.env.NODE_ENV,
    // A tenth of requests are timed. Raise it while you tune performance.
    tracesSampleRate: 0.1,
    dataCollection: {
      userInfo: false,
      cookies: false,
      httpHeaders: false,
      httpBodies: [],
      urlQueryParams: false,
      databaseQueryData: false,
      stackFrameVariables: false,
    },
    beforeSend(event) {
      delete event.user;
      if (event.request) {
        delete event.request.data;
        delete event.request.cookies;
        delete event.request.headers;
        delete event.request.query_string;
        if (event.request.url) event.request.url = stripQuery(event.request.url);
      }
      return event;
    },
    beforeBreadcrumb(breadcrumb) {
      const data = breadcrumb.data as Record<string, unknown> | undefined;
      if (data && typeof data.url === "string") data.url = stripQuery(data.url);
      return breadcrumb;
    },
  };
}
