# Code Hub

A dashboard of developer tools. Files and images stay in your browser. The one exception is opt-in: Upload to cloud
keeps files in MongoDB until they are downloaded on another device, then deletes them. The browser tools are open to
everyone. Cloud uploads and server-side Run Code need an account (GitHub or Google), with per-account
limits.

| Tool | What it does | Runs where |
| --- | --- | --- |
| Project to Script | Turns a project folder or .zip into one script that recreates it byte for byte | Browser |
| Upload Files | Uploads any files to the cloud under a short code | Browser + MongoDB |
| Uploaded Files | Picks uploads up on another device: as the unpacked project (folder or .zip) or the script only; deleted after a verified download | Browser + MongoDB |
| Run Code | Runs JavaScript, TypeScript, Python; other languages via Piston | Browser, or your Piston server |
| Format Convert | JSON / YAML / CSV / TS types / TS to JS / Base64 / URL encoding | Browser |
| PNG / SVG Convert | Traces images to SVG, exports SVG to PNG at any scale | Browser |

## Run

```bash
npm install
npm run dev        # http://localhost:3000, with hot reload
```

Production: `npm run build`, then `npm start`, or deploy to Vercel.

## Configuration

Copy `.env.example` to `.env.local`. The browser tools work with no keys. Accounts need the first four lines below
(see `docs/05-authentication.md`).

- `MONGODB_URI`: accounts, uploads and rate-limit counters all live here. A free MongoDB Atlas cluster (512 MB) is
  enough. See `docs/11-cloud-scripts.md`. If your DNS refuses `mongodb+srv` lookups, set
  `MONGODB_DNS_SERVERS=8.8.8.8,1.1.1.1`.
- `AUTH_SECRET` (32+ random characters) and `BETTER_AUTH_URL` (the site's public address; required in production).
- `GITHUB_CLIENT_ID` / `GITHUB_CLIENT_SECRET` and/or `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET`: turn on "Continue
  with GitHub / Google". Callback URL: `<BETTER_AUTH_URL>/api/auth/callback/github` (or `/google`). In development,
  email and password sign-up is on so you can try the app without keys; in production it needs `AUTH_EMAIL_SIGNUP=on`.
- `RUN_HOURLY_LIMIT` (60), `UPLOADS_HOURLY_LIMIT` (20), `USER_QUOTA_MB` (100),
  `MAX_UPLOADS_KEPT` (30): per-account limits.
- `NEXT_PUBLIC_PLAUSIBLE_DOMAIN`: turns on cookie-free visit statistics. `NEXT_PUBLIC_SENTRY_DSN`: turns on error reporting
  (no code or files are sent). Both are off by default. See `docs/13-monitoring-and-e2e.md`.
- `SITE_OPERATOR`, `CONTACT_EMAIL`: who the privacy policy and terms name, and where privacy requests go. Set them before
  `npm run build`. See `docs/12-public-site.md`.
- `PISTON_URL`: a self-hosted [Piston](https://github.com/engineer-man/piston) server for Java, C, C++, C#, Go, Rust,
  PHP, Ruby, Kotlin, Bash and SQLite. The public emkc.org instance has been whitelist-only since 15 Feb 2026, so run your
  own with Docker as its README describes, install the language runtimes you want with its `ppman` CLI, and set
  `PISTON_URL=http://localhost:2000`.

## Checks

```bash
npm run lint
npm run selftest                      # end-to-end check of every Project to Script format
npm run selftest -- ../some-project   # the same against a real project
npm run e2e                           # Playwright browser tests (first: npx playwright install chromium)
```

## Share this project

`npm run share` writes `code-hub-share/` with a setup script (Node, Bash and PowerShell versions, plus
paste-sized parts) that recreates this project on another machine. See `HOW-TO-SETUP.md` inside it.

## Code map

- `src/proxy.ts`, `src/lib/auth.ts`, `src/lib/session.ts`, `src/app/login/`: accounts (`requireUser()` guards the API routes)
- `src/lib/rateLimit.ts`, `src/lib/limits.ts`: per-account limits
- `src/app/(site)/`: the public landing page, privacy policy and terms; `src/lib/site.ts` holds the site facts
- `src/app/(tools)/`: one folder per tool; `src/components/DashboardShell.tsx` is the sidebar layout
- `src/app/api/`: `run` (Piston proxy), `scripts` (cloud upload), `status` (which optional keys are set)
- `e2e/`, `scripts/e2e.ts`: Playwright tests and their runner
- `src/lib/cloud/`: cloud upload (MongoDB access, chunked upload and verified download)
- `src/lib/runner.ts`: in-browser runners (sandboxed worker for JS/TS, Pyodide for Python)
- `src/lib/pack/`: Project to Script (filters, tar writer, script templates, `unpack.ts` to read a script's project back)
- `src/lib/convert/formats.ts`: the format converters
