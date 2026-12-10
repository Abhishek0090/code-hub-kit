# Analytics, error reporting and browser tests

Three things you want before sending people to the site: to know how many come and what they use, to hear about
errors before users report them, and a test run that opens the real pages in a real browser. The first two are off
until you set their variables, and the privacy policy follows what is on.

## Visit statistics (Plausible)

[Plausible](https://plausible.io) counts page views without cookies or stored identifiers, so it does not need a
consent banner. Code: `src/lib/analytics.ts`, started from `src/instrumentation-client.ts`.

| Variable | Effect |
| --- | --- |
| `NEXT_PUBLIC_PLAUSIBLE_DOMAIN` | The site's domain as you entered it in Plausible. Setting it turns analytics on. |
| `NEXT_PUBLIC_PLAUSIBLE_ENDPOINT` | Optional. A self-hosted Plausible, or a proxy on your own domain (which gets past most ad blockers). |

`NEXT_PUBLIC_` variables are written into the browser code at build time: set them before `npm run build`.

- Page views include client-side navigation. Query strings and fragments are removed from every address first, so a
  `?next=` never reaches Plausible.
- It does nothing when the visitor sends Do Not Track, and nothing on `localhost`.
- **Events** are named in `EventName` in `analytics.ts`: Project packed, Code run, Upload done, Cloud download,
  Sign-in started, Signed up. Props are counts and choices only (a language, a format, `ok`). Never put file names,
  code or anything typed in a prop. To see an event in Plausible, add a goal with the same name (Site settings > Goals).
- To add one: add the name to `EventName`, call `track("Name", { ... })` in a click handler.

## Error reporting (Sentry)

`@sentry/nextjs`. Code: `src/lib/monitoring.ts` (the options), `src/instrumentation-client.ts` (browser),
`src/sentry.server.config.ts` and `src/sentry.edge.config.ts` (server), `src/instrumentation.ts` (loads them and reports
errors from Server Components and route handlers), `src/app/global-error.tsx` (the last-resort error screen).

| Variable | Effect |
| --- | --- |
| `NEXT_PUBLIC_SENTRY_DSN` | The project's DSN. Setting it turns error reporting on. It is an address, not a secret. |
| `SENTRY_ORG`, `SENTRY_PROJECT`, `SENTRY_AUTH_TOKEN` | Optional, build time only. Upload source maps so stack traces show your code. Keep the token out of the repository. |

Code Hub handles people's source code, so the options send as little as possible. They are the point of
`monitoring.ts`, and `npm run selftest` checks them:

- no request or response bodies (this is where pasted code would be), cookies, headers, user or IP details, variable
  values, query strings or database data;
- no Session Replay (it would record the editor), and no console or click breadcrumbs;
- performance data for a tenth of requests (`tracesSampleRate`).

Do not turn Replay on or loosen `dataCollection` without reading the privacy page and changing it first. Sentry's
servers still see the connecting IP address, which the page says.

Ad blockers stop some browser reports. If that matters, Sentry has a tunnel option that sends them through your own
domain.

## Browser tests (Playwright)

```bash
npm run e2e                                   # build, start, test, stop
E2E_SKIP_BUILD=1 npm run e2e                  # reuse the last build
npm run e2e -- e2e/seo.spec.ts --headed       # arguments go to Playwright
E2E_BROWSER_CHANNEL=msedge npm run e2e        # use an installed Edge (or chrome)
```

Without `E2E_BROWSER_CHANNEL` Playwright uses its own Chromium: run `npx playwright install chromium` once.

`scripts/e2e.ts` builds the app into `.next-e2e` (so it never clashes with a running dev server), starts a throwaway
in-memory MongoDB (the first run downloads it), starts `next start` on port 3457 with a clean environment, runs the
tests, and stops everything. It sets every variable that matters, including empty sign-in keys, Sentry and Plausible, so
your `.env` is never used and nothing leaves the machine. Limits are small (`UPLOADS_HOURLY_LIMIT=4`,
`RUN_HOURLY_LIMIT=2`, `USER_QUOTA_MB=1`) so the tests can reach them, and email sign-up is on.

| File | Covers |
| --- | --- |
| `public.spec.ts` | Every public page opens with no console or page errors; the landing page leads into the tools; legal links; the removed AI route is gone; no request leaves the site |
| `seo.spec.ts` | Title, description, canonical, Open Graph, Twitter and JSON-LD; one title per tool; the social card is a PNG; `robots.txt`; the sitemap lists no private page; account pages are `noindex`; the legal pages name the operator |
| `access.spec.ts` | Signed out: the APIs answer 401, a forged cookie fails, account pages redirect to `/login?next=...` |
| `account-api.spec.ts` | Private uploads (a second account gets 404 on every route), quota, upload and run limits, the sign-up limit per address, sign-out and sign-in on a second device |
| `account-ui.spec.ts` | Sign up on the login page, land on the page you asked for, sign out; wrong password; `?next=` can't leave the site |
| `tools.spec.ts` | Format Convert as you type; JavaScript runs in the browser; a server language says what is missing; a .zip packs into a script that rebuilds the same files |

The account tests need the e2e server (they create users). Against a site you already run, set `E2E_BASE_URL`: only the
tests that need no accounts run, unless you also set `E2E_AUTH=1` for a server set up like the e2e one.

Notes:

- Each account test gets its own `X-Forwarded-For` address, because Better Auth limits sign-ups to 5 a minute per
  address. One test checks that limit itself.
- `scripts/e2e.ts` must not block its own event loop while Playwright runs. The in-memory MongoDB logs to a pipe that
  this process reads, and a blocked process fills the pipe and freezes the database. That was the cause of tests that
  hung for no visible reason.
- Not covered: a real GitHub or Google sign-in (it needs a real OAuth app), Python in the browser (it downloads Pyodide
  from jsDelivr), the folder picker, and the image converters.
