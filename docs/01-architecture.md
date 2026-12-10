# Architecture

## A plain Next.js app

Code Hub is a standard Next.js app: `npm run dev` runs `next dev`, `npm start` runs `next start`, and it deploys to
Vercel or any Node host. There is no custom server and no WebSocket.

```mermaid
flowchart LR
  B[Browser] -- public pages --> N[Next.js app]
  B -- /upload, /scripts --> P[proxy.ts<br/>cookie check] --> N
  N -- requireUser on every account API --> M[(MongoDB<br/>accounts, uploads, limits)]
  N -- /api/run --> X[Your Piston server<br/>optional]
```

The browser tools are public. Anything that spends money or stores data needs an account: `src/proxy.ts` sends
signed-out visitors from the account pages to `/login`, and each account API route calls `requireUser()` and answers
401 without a session (see 05-authentication.md). Accounts, uploads and rate-limit counters all live in one MongoDB.

## What runs where

Most work happens in the browser. The server only does what the browser can't.

| Tool | Browser | Server |
| --- | --- | --- |
| Project to Script | Reads files, filters, hashes, builds tar.gz, writes the script | Nothing |
| Upload Files, Uploaded Files | Chunks, hashes and verifies files; unpacks scripts into a folder or .zip | Stores each account's chunks in MongoDB |
| Run Code | Runs JavaScript, TypeScript (Web Worker) and Python (Pyodide) | Proxies other languages to Piston |
| Format Convert | Everything | Nothing |
| Image Convert | Everything (canvas, imagetracerjs) | Nothing |

## Folder map

```text
src/
  proxy.ts                     Redirects signed-out visitors from /upload and /scripts to /login
  instrumentation*.ts, sentry.*.config.ts   Sentry and Plausible start-up (both off without their variables)
  app/
    layout.tsx                 Root HTML, fonts, site-wide metadata (title template, Open Graph, Twitter card)
    robots.ts, sitemap.ts      Crawler rules and the list of public pages
    global-error.tsx           Last-resort error screen; reports to Sentry
    opengraph-image.tsx        The social card (1200x630) for shared links
    (site)/                    Route group: public pages with a plain header and footer
      page.tsx                 / -> landing page
      privacy/, terms/         Legal pages
    globals.css                Tailwind v4, colour tokens, shared component classes (.card, .btn-primary, ...)
    login/                     Login page: Continue with GitHub / Google (email in development)
    (tools)/                   Route group: every page here gets the dashboard layout
      layout.tsx               Wraps pages in DashboardShell
      project/page.tsx         /project -> Project to Script
      upload/page.tsx          Upload Files
      scripts/page.tsx         Uploaded Files
      run/page.tsx             Run Code
      convert/format/page.tsx  Format Convert
      convert/image/page.tsx   PNG / SVG Convert
    api/
      run/route.ts             POST: run code on Piston
      scripts/                 Cloud upload: list, create, chunks, download, delete
      auth/[...all]/route.ts   Better Auth: sign-in, OAuth callbacks, session
      status/route.ts          GET: which optional features and sign-in methods are configured
  components/
    DashboardShell.tsx         Sidebar, top bar, mobile menu, account block (sign in / sign out)
    CodeEditor.tsx             CodeMirror 6 wrapper (themes, languages)
    RunPanel.tsx               Run button, stdin, output console
    LanguageSelect.tsx         Language dropdown grouped by where it runs
    Packer.tsx                 Project to Script page
    CloudUploadPanel.tsx       Upload to cloud, under the generated scripts
    FileUpload.tsx             Upload Files page
    CloudScripts.tsx           Uploaded Files page, with the download choice
    PageHeader.tsx             Page title + intro
    site/                      Landing and legal pages: header, footer, legal page frame
  lib/
    monitoring.ts, analytics.ts  What Sentry may send; Plausible events
    site.ts                    Site name, public URL, operator and contact, the public tool list
    auth.ts                    Better Auth setup, what is missing (authConfigError), sign-in methods
    auth-client.ts             Browser client: useSession, signIn, signOut
    session.ts                 requireUser() for API routes
    mongo.ts                   The one MongoDB client shared by accounts, uploads and counters
    rateLimit.ts, limits.ts    Per-account counters in MongoDB, and the limits
    languages.ts               Language list: labels, Piston names, highlighting, samples
    runner.ts                  In-browser code runners and the server fallback
    useServerStatus.ts         Hook for /api/status
    cloud/                     Cloud upload: shared limits, MongoDB access, browser client
    sources.ts                 Reading a picked folder, a dropped folder or a .zip
    convert/formats.ts         Format converters
    pack/                      Project to Script engine (see 04-project-to-script.md)
  types/imagetracerjs.d.ts     Types for the image tracer
e2e/                           Playwright tests (npm run e2e)
scripts/
  e2e.ts                       Builds, starts the app on a throwaway MongoDB and runs Playwright
  selftest.ts                  End-to-end test of generated scripts
  share.ts                     Builds code-hub-share/ (setup scripts for this repo)
  read-project.ts              Node version of "read a folder", shared by the two scripts above
```

## Key decisions

| Decision | Why |
| --- | --- |
| No storage, except opt-in cloud upload | Product requirement. Files never leave the browser unless the user picks an upload, which keeps them in MongoDB only until a verified download or expiry (see 11-cloud-scripts.md). |
| Public tools, accounts for the rest | The browser tools cost nothing to run and need to be crawlable and shareable. Cloud storage and server-side run cost money, so they need an owner to limit (see 05-authentication.md). |
| GitHub and Google sign-in, no passwords | Nothing to store or leak, and no throwaway accounts to dodge the per-account limits. Email sign-up is for development and private copies only. |
| Better Auth with the existing MongoDB | No second database; users, sessions and counters sit beside the uploads. |
| The proxy only redirects | A cookie check can be forged, so every account API route re-checks the session itself and filters its queries by owner. |
| Unpack scripts in the browser | A browser can't run a Node, Bash or PowerShell script, so Uploaded Files reads the project out of the script's payload directly. |
| Browser runners for JS, TS, Python | Free and instant, no server. The public Piston API has been whitelist-only since 15 Feb 2026. |
| CodeMirror 6, not Monaco | Much smaller and works on mobile. |
| Next.js 16 with partial prerendering | Static pages prerender; dynamic parts stream behind Suspense. See 03-dashboard-ui.md. |

## Tech stack

| Layer | Library |
| --- | --- |
| Framework | Next.js 16 (App Router), React 19, TypeScript |
| Styling | Tailwind CSS v4 |
| Editor | CodeMirror 6, `@codemirror/lang-*`, `@codemirror/theme-one-dark` |
| Runners | Web Workers, `sucrase` (TS to JS), Pyodide 314.0.7 from jsDelivr |
| Converters | `yaml`, `imagetracerjs`, `fflate` (gzip/zip), `ignore` (.gitignore rules) |
| Accounts | `better-auth`, `@better-auth/mongo-adapter` |
| Storage | `mongodb` (accounts, uploads, rate-limit counters) |
| Scripts | `tsx` (runs `npm run selftest` and `npm run share`) |
