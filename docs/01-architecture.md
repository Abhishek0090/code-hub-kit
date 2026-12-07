# Architecture

## A plain Next.js app

Code Hub is a standard Next.js app: `npm run dev` runs `next dev`, `npm start` runs `next start`, and it deploys to
Vercel or any Node host. There is no custom server and no WebSocket.

```mermaid
flowchart LR
  B[Browser] -- pages and /api/* --> P[proxy.ts<br/>sign-in check]
  P -- signed in --> N[Next.js app]
  P -- not signed in --> L[/login]
  N -- /api/convert --> A[Anthropic API]
  N -- /api/run --> X[Your Piston server<br/>optional]
  N -- /api/scripts --> M[(MongoDB<br/>optional)]
```

`src/proxy.ts` runs before every request. Without a valid session cookie, pages redirect to `/login` and API routes
answer 401 (see 05-authentication.md).

## What runs where

Most work happens in the browser. The server only does what the browser can't.

| Tool | Browser | Server |
| --- | --- | --- |
| Project to Script | Reads files, filters, hashes, builds tar.gz, writes the script | Nothing |
| Upload Files, Uploaded Files | Chunks, hashes and verifies files; unpacks scripts into a folder or .zip | Stores chunks in MongoDB |
| Run Code | Runs JavaScript, TypeScript (Web Worker) and Python (Pyodide) | Proxies other languages to Piston |
| AI Code Convert | Editor, streams the result into the output pane | Calls Claude, streams text back |
| Format Convert | Everything | Nothing |
| Image Convert | Everything (canvas, imagetracerjs) | Nothing |

## Folder map

```text
src/
  proxy.ts                     Sign-in gate for every page and API route
  app/
    layout.tsx                 Root HTML, fonts, metadata
    globals.css                Tailwind v4, colour tokens, shared component classes (.card, .btn-primary, ...)
    login/                     Login page, form and the login / logout server actions
    (tools)/                   Route group: every page here gets the dashboard layout
      layout.tsx               Wraps pages in DashboardShell
      page.tsx                 / -> Project to Script
      upload/page.tsx          Upload Files
      scripts/page.tsx         Uploaded Files
      run/page.tsx             Run Code
      convert/ai/page.tsx      AI Code Convert
      convert/format/page.tsx  Format Convert
      convert/image/page.tsx   PNG / SVG Convert
    api/
      run/route.ts             POST: run code on Piston
      convert/route.ts         POST: AI conversion, streamed
      scripts/                 Cloud upload: list, create, chunks, download, delete
      status/route.ts          GET: which optional keys are configured
  components/
    DashboardShell.tsx         Sidebar, top bar, mobile menu, sign out
    CodeEditor.tsx             CodeMirror 6 wrapper (themes, languages)
    RunPanel.tsx               Run button, stdin, output console
    LanguageSelect.tsx         Language dropdown grouped by where it runs
    Packer.tsx                 Project to Script page
    CloudUploadPanel.tsx       Upload to cloud, under the generated scripts
    FileUpload.tsx             Upload Files page
    CloudScripts.tsx           Uploaded Files page, with the download choice
    PageHeader.tsx             Page title + intro
  lib/
    auth.ts                    Sign-in config check, session cookie, credential check
    languages.ts               Language list: labels, Piston names, highlighting, samples
    runner.ts                  In-browser code runners and the server fallback
    useServerStatus.ts         Hook for /api/status
    cloud/                     Cloud upload: shared limits, MongoDB access, browser client
    sources.ts                 Reading a picked folder, a dropped folder or a .zip
    convert/formats.ts         Format converters
    pack/                      Project to Script engine (see 04-project-to-script.md)
  types/imagetracerjs.d.ts     Types for the image tracer
scripts/
  selftest.ts                  End-to-end test of generated scripts
  share.ts                     Builds code-hub-share/ (setup scripts for this repo)
  read-project.ts              Node version of "read a folder", shared by the two scripts above
```

## Key decisions

| Decision | Why |
| --- | --- |
| No storage, except opt-in cloud upload | Product requirement. Files never leave the browser unless the user picks an upload, which keeps them in MongoDB only until a verified download or expiry (see 11-cloud-scripts.md). |
| One login from environment variables | Keeps the password out of the code and needs no database. The proxy checks a signed cookie (see 05-authentication.md). |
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
| AI | `@anthropic-ai/sdk`, model `claude-opus-5-5` |
| Converters | `yaml`, `imagetracerjs`, `fflate` (gzip/zip), `ignore` (.gitignore rules) |
| Storage (optional) | `mongodb` |
| Scripts | `tsx` (runs `npm run selftest` and `npm run share`) |
