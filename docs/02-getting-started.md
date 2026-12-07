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

Every page asks you to sign in, and nobody can until you set `AUTH_USERNAME`, `AUTH_PASSWORD` and `AUTH_SECRET`
(below).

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

Copy `.env.example` to `.env.local`, then add the three sign-in variables. The rest are optional, and the app tells
you in the UI when a feature needs one.

| Variable | Used by | Effect when missing |
| --- | --- | --- |
| `AUTH_USERNAME` | Sign-in | Nobody can sign in. The login form says what to set. |
| `AUTH_PASSWORD` | Sign-in | Same |
| `AUTH_SECRET` | Sign-in (signs the session cookie) | Same. Must be 16 or more characters; see 05-authentication.md. |
| `ANTHROPIC_API_KEY` | AI Code Convert (`/api/convert`) | The page shows a notice and the Convert button is disabled |
| `PISTON_URL` | Run Code for server languages (`/api/run`) | Java, C, Go, etc. show how to set it up; JS, TS and Python still run |
| `MONGODB_URI` | Upload Files, Upload to cloud, Uploaded Files (`/api/scripts`) | The upload panels and the Uploaded Files page explain how to set it up |
| `MONGODB_DB` | Upload to cloud | Database name, defaults to `codehub` |
| `MONGODB_DNS_SERVERS` | Upload to cloud | Comma-separated DNS servers (for example `8.8.8.8,1.1.1.1`) used to look up a `mongodb+srv://` cluster. Only needed when the lookup fails with `querySrv ECONNREFUSED`. |
| `CLOUD_STORAGE_MB` | Upload to cloud | Storage limit in MB, defaults to 512 (the Atlas free tier) |
| `PORT` | `next start` | Defaults to 3000 |

`ANTHROPIC_AUTH_TOKEN` also counts as configured for AI conversion, because the Anthropic SDK accepts it.

### Setting up Piston (optional)

[Piston](https://github.com/engineer-man/piston) is an open-source code execution engine. The public instance at
emkc.org has required an approved key since 15 Feb 2026, so Code Hub expects your own:

1. Run Piston with Docker as its README describes. It listens on port 2000.
2. Install the runtimes you want with its `ppman` CLI (for example java, gcc, go, rust).
3. Set `PISTON_URL=http://localhost:2000` in `.env.local` and restart Code Hub.

`/api/run` asks Piston for its installed runtimes and reports a clear error for a language that isn't installed.

## Production

Code Hub is a standard Next.js app, so either host works.

**Vercel:** import the repository, then add `AUTH_USERNAME`, `AUTH_PASSWORD` and `AUTH_SECRET` under Project >
Settings > Environment Variables, plus `ANTHROPIC_API_KEY`, `PISTON_URL` and `MONGODB_URI` if you use them. Redeploy
after changing a variable.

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
| Login says "Sign-in is not set up" | One of `AUTH_USERNAME`, `AUTH_PASSWORD`, `AUTH_SECRET` is missing, or `AUTH_SECRET` is under 16 characters. Set it in `.env.local` and restart. |
| Signed in, then sent back to the login page | The cookie is `secure` in production, so it only sticks over HTTPS. Or `AUTH_SECRET` changed since you signed in. |
| Python run says it couldn't load Pyodide | The browser can't reach cdn.jsdelivr.net. Python needs that download the first time. |
| AI Convert says the key is invalid | Check `ANTHROPIC_API_KEY` in `.env.local`, then restart: env files are read at startup. |
