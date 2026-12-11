# Accounts

Every account only sees its own data. Whether the browser tools need an account is one setting.

## SIGN_IN_MANDATORY

`SIGN_IN_MANDATORY=yes` (the default) or `no`, read in `src/lib/access.ts`.

| Page or feature | `yes` (default) | `no` |
| --- | --- | --- |
| Landing page, privacy policy, terms, login page | Open | Open |
| Project to Script, Format Convert, PNG / SVG Convert, Run Code in the browser | Needs an account | Open |
| Upload Files, Uploaded Files, Upload to cloud | Needs an account | Needs an account |
| Run Code on the server (Java, C, Go... through Piston) | Needs an account | Needs an account |

- Only an explicit `no`, `false`, `off` or `0` turns it off. Anything else, including a typo, keeps the site closed.
- `src/proxy.ts` redirects a signed-out visitor to `/login?next=...`. It does not trust the cookie: it looks the session
  up in the database. If that fails (sign-in not set up, database unreachable) the visitor counts as signed out and the
  login page says what is wrong.
- The sitemap and `robots.txt` drop the tool pages when it is `yes`, and the landing and login pages say an account is
  needed. Those are built ahead of time, so the setting is read at build time too: set it the same for `npm run build`
  and `npm start` (on Vercel, one environment variable covers both).
- With `yes`, search engines can only index the landing and legal pages, and so can ad networks (see 12-public-site.md).
  Use `no` for a site that depends on search traffic.

Accounts use [Better Auth](https://better-auth.com), storing users and sessions in the same MongoDB as the cloud
uploads. Sign-in is email and password. Passwords are hashed with scrypt and never stored in plain text. The session is a
signed, HttpOnly cookie that is looked up in MongoDB on every protected request, so a sign-out or a deleted session
takes effect at once.

## Setup

| Variable | Meaning |
| --- | --- |
| `MONGODB_URI` | Where accounts are stored. Required. |
| `AUTH_SECRET` | 32 or more random characters. Signs sessions. Make one with `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`. |
| `BETTER_AUTH_URL` | The site's public address, for example `https://codehub.example.com`. Required in production. |

Optional, for the "Forgot password?" email:

| Variable | Meaning |
| --- | --- |
| `RESEND_API_KEY` | From resend.com > API Keys. The free plan allows 100 emails a day. |
| `EMAIL_FROM` | The sender, on a domain you verified in Resend, for example `Code Hub <no-reply@yourdomain.com>`. |

If a required value is missing, the login page and
`/api/status` say so, and every protected API answers 503 instead of letting anyone in.

## Forgot password

`/login` shows "Forgot password?" under the password box. It leads to `/forgot-password`, then to a link in an email.

1. The visitor enters an email address. The page always answers "If an account exists..." so it cannot be used to find
   out who has an account.
2. If the address has an account, `src/lib/mail.ts` sends a link through Resend's HTTP API (plain `fetch`, no package).
   The link works once and expires in 1 hour.
3. The link opens `/reset-password`, where they type the new password twice. A successful reset signs the account out
   everywhere, so the old session cookies stop working. They then sign in with the new password.

Without `RESEND_API_KEY` and `EMAIL_FROM`:

| Where | What happens |
| --- | --- |
| Production | "Forgot password?" is hidden, and `/forgot-password` says reset is not available. |
| Development | The link is printed in the `npm run dev` console instead of being sent. |

Requests are limited to 3 a minute per IP address, and 10 reset attempts a minute. If the email provider fails, the
error goes to the server log and the visitor still sees the same answer. The privacy page names Resend as a processor
when the keys are set at build time.

The eye button on every password box shows or hides what was typed.

## How it works

```text
browser                      src/proxy.ts                       /api/* routes
GET /upload (no cookie)   -> no session cookie -> 307 /login?next=/upload
GET /api/scripts          ------------------------------------> requireUser(): 401 without a session
                                                                 owner = session user, filters every query
```

- **Proxy:** `src/proxy.ts` only covers the account pages (`/upload`, `/scripts`). It checks that a session cookie
  exists, which is a quick redirect for people who are signed out and can be faked. It protects nothing by itself.
- **The real check:** every API route that touches an account's data or spends money calls `requireUser()`
  (`src/lib/session.ts`), which reads the session from MongoDB. Pages hold no private data, so a forged cookie
  gets an empty page and 401s.
- **Ownership:** each upload stores its `owner`. Listing, finding by code, chunk upload, chunk download, finishing and
  deleting all filter on it. Someone else's code looks like an upload that doesn't exist.
- **Sessions:** 7 days, refreshed once a day. Better Auth sets the cookie and keeps the `user`, `session`, `account`,
  `verification` and `rateLimit` collections.
- **Sign out:** the button at the bottom of the sidebar ends the session on the server.

## Limits

Each limit is per account, counted in MongoDB so every serverless instance shares one count, and can be changed with
an environment variable.

| Limit | Default | Variable | Over the limit |
| --- | --- | --- | --- |
| Run Code on the server | 60 runs an hour | `RUN_HOURLY_LIMIT` | 429 with the time until it resets |
| Starting uploads | 20 an hour | `UPLOADS_HOURLY_LIMIT` | 429 |
| Cloud space | 100 MB | `USER_QUOTA_MB` | 507 |
| Uploads kept at once | 30 | `MAX_UPLOADS_KEPT` | 429 |

Counters are fixed windows (`src/lib/rateLimit.ts`): a counter per account and window in the `limits` collection,
removed by a TTL index. A window edge allows a short burst of up to twice the limit. Better Auth also limits its own
endpoints (10 email sign-ins and 5 sign-ups a minute, 60 requests a minute for the rest), stored in MongoDB.

## What this doesn't do

- Email addresses are not verified. Sign-up does not send a message, so a typo in the address locks the person out of
  password reset.
- Anyone can create accounts with any address, and each account has its own limits. The only brake is Better Auth's
  rate limit of 5 sign-ups a minute per IP address.
- No admin screen, no way to ban an account, and no account deletion yet. A privacy policy needs the last one.

## Code map

| File | Role |
| --- | --- |
| `src/lib/auth.ts` | Better Auth setup, `authConfigError()` (what is missing) |
| `src/lib/auth-client.ts` | Browser client: `useSession`, `signIn`, `signOut` |
| `src/lib/session.ts` | `requireUser()` for API routes |
| `src/lib/rateLimit.ts`, `src/lib/limits.ts` | Counters in MongoDB, and the limits with their environment variables |
| `src/lib/mongo.ts` | The one MongoDB client shared by accounts, uploads and counters |
| `src/app/api/auth/[...all]/route.ts` | Better Auth's endpoints (sign-up, sign-in, session) |
| `src/app/login/`, `forgot-password/`, `reset-password/` | The login, forgot-password and new-password pages |
| `src/lib/mail.ts` | The reset email and its sender (Resend over `fetch`) |
| `src/components/auth/` | The shared card, the password box with its eye button, and the alerts |
| `src/proxy.ts` | Redirects signed-out visitors from the account pages |
| `scripts/selftest.ts` | `accountChecks()`: configuration rules, mail settings and limit settings |
