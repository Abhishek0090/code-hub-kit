# Getting started

## Requirements

- Node.js 20.9 or newer (`node -v`). Next.js 16 needs it.
- npm (comes with Node).

## Install and run

```bash
npm install
npm run dev
```

Open the URL it prints. If port 3000 is busy it tries 3001, 3002 and so on. To force a port, run
`npm run dev -- -p 4000`.

The browser tools work straight away. Cloud upload and server-side Run Code need an account, which
needs `MONGODB_URI` and `AUTH_SECRET` (below). In development you can sign up with an email and password, so you don't
need GitHub or Google keys to try it.

## npm scripts

| Script | Command | What it does |
| --- | --- | --- |
| `dev` | `next dev` | Development server with hot reload |
| `build` | `next build` | Production build of the Next.js app |
| `start` | `next start` | Production server (run `build` first) |
| `lint` | `eslint` | Lint, including the React Compiler rules |
| `selftest` | `tsx scripts/selftest.ts` | End-to-end test of Project to Script output |
| `share` | `tsx scripts/share.ts` | Builds `code-hub-share/` (see 09-sharing.md) |

## Environment variables

Copy `.env.example` to `.env.local`. Everything is optional, and the app tells you in the UI when a feature needs one.
Accounts need `MONGODB_URI` and `AUTH_SECRET`.

| Variable | Used by | Effect when missing |
| --- | --- | --- |
| `AUTH_SECRET` | Accounts (signs sessions) | Nobody can sign in. 32 or more characters; see 05-authentication.md. |
| `BETTER_AUTH_URL` | Accounts, public site | Required in production: the site's public address. Also the base of canonical links, the sitemap and the social card (see 12-public-site.md). |
| `NEXT_PUBLIC_PLAUSIBLE_DOMAIN`, `NEXT_PUBLIC_PLAUSIBLE_ENDPOINT` | Visit statistics | Off when missing. Build time. See 13-monitoring-and-e2e.md. |
| `NEXT_PUBLIC_SENTRY_DSN`, `SENTRY_ORG`, `SENTRY_PROJECT`, `SENTRY_AUTH_TOKEN` | Error reporting | Off when the DSN is missing. The last three upload source maps at build time. |
| `SITE_OPERATOR`, `CONTACT_EMAIL` | Privacy policy, terms, footer | The legal pages show a warning until both are set. Read at build time, so set them before `npm run build`. |
| `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET` | Accounts | "Continue with GitHub" is hidden |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Accounts | "Continue with Google" is hidden |
| `AUTH_EMAIL_SIGNUP` | Accounts | Set to `on` to allow email and password accounts in production. Off by default; always on in development. |
| `RUN_HOURLY_LIMIT`, `UPLOADS_HOURLY_LIMIT`, `USER_QUOTA_MB`, `MAX_UPLOADS_KEPT` | Per-account limits | Defaults: 60 server runs an hour, 20 uploads an hour, 100 MB, 30 uploads. See 05-authentication.md. |
| `PISTON_URL` | Run Code for server languages (`/api/run`) | Java, C, Go, etc. show how to set it up; JS, TS and Python still run |
| `MONGODB_URI` | Upload Files, Upload to cloud, Uploaded Files (`/api/scripts`) | The upload panels and the Uploaded Files page explain how to set it up |
| `MONGODB_DB` | Upload to cloud | Database name, defaults to `codehub` |
| `MONGODB_DNS_SERVERS` | Upload to cloud | Comma-separated DNS servers (for example `8.8.8.8,1.1.1.1`) used to look up a `mongodb+srv://` cluster. Only needed when the lookup fails with `querySrv ECONNREFUSED`. |
| `CLOUD_STORAGE_MB` | Upload to cloud | Storage limit in MB, defaults to 512 (the Atlas free tier) |
| `PORT` | `next start` | Defaults to 3000 |

### Setting up Piston (optional)

[Piston](https://github.com/engineer-man/piston) is an open-source code execution engine. The public instance at
emkc.org has required an approved key since 15 Feb 2026, so Code Hub expects your own:

1. Run Piston with Docker as its README describes. It listens on port 2000.
2. Install the runtimes you want with its `ppman` CLI (for example java, gcc, go, rust).
3. Set `PISTON_URL=http://localhost:2000` in `.env.local` and restart Code Hub.

`/api/run` asks Piston for its installed runtimes and reports a clear error for a language that isn't installed.

## Production

Code Hub is a standard Next.js app, so either host works.

**Vercel:** import the repository, then add `MONGODB_URI`, `AUTH_SECRET`, `BETTER_AUTH_URL` and the GitHub or Google
client keys under Project > Settings > Environment Variables, plus `PISTON_URL` if you run other languages on the
server. Redeploy after changing a variable.

**Any Node host** (a VPS, Render, Railway, Fly):

```bash
npm ci
npm run build
npm start
```

Set the same variables in the host's environment. Serve it over HTTPS: the session cookie is marked `secure` in
production, so browsers only keep it over HTTPS.

## Troubleshooting

| Symptom | Cause and fix |
| --- | --- |
| "Another next dev server is already running" | Next.js 16 allows one dev server per project folder. Stop the other one (the message shows its PID), or use it. |
| Login says "Sign-in is not set up" | `MONGODB_URI`, `AUTH_SECRET` (32+ characters) or, in production, `BETTER_AUTH_URL` and a GitHub or Google login is missing. The message names it. Set it in `.env.local` and restart. |
| GitHub or Google sign-in fails after the redirect | The callback URL in the OAuth app must be `<BETTER_AUTH_URL>/api/auth/callback/github` (or `/google`), and `BETTER_AUTH_URL` must match the address in the browser. |
| Signed in, then sent back to the login page | The cookie is `secure` over HTTPS only. Or `AUTH_SECRET` changed since you signed in. |
| Python run says it couldn't load Pyodide | The browser can't reach cdn.jsdelivr.net. Python needs that download the first time. |
