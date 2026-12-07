# Authentication

Every page and API route needs a sign-in. There is one login, set in environment variables. No database, no signup.

## Setup

Set three variables in `.env.local` (or your host's environment variables) and restart:

| Variable | Meaning |
| --- | --- |
| `AUTH_USERNAME` | The username |
| `AUTH_PASSWORD` | The password |
| `AUTH_SECRET` | A random string of 16 or more characters. Signs the session cookie. |

Make a secret with `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`.

Nothing has a default. If any of the three is missing or `AUTH_SECRET` is too short, nobody can sign in: the login
form shows what to set, and every other page keeps redirecting to `/login`. A misconfigured deploy locks everyone out
instead of letting everyone in.

To change the password, change `AUTH_PASSWORD` and restart. Existing sessions stay valid. To sign everyone out, change
`AUTH_SECRET`.

## How it works

```text
browser                      src/proxy.ts                         app
GET /anything (no cookie) -> no valid session -> 307 /login?next=/anything
                             /api/* -> 401 {"error":"Not signed in"}
POST login form          -> login action (src/app/login/actions.ts)
                             checks username + password, sets the cookie, redirects to ?next=
GET /anything (cookie)   -> signature and expiry OK -> passes through
```

- **Proxy:** `src/proxy.ts` runs before every request except `_next/static`, `_next/image` and the favicon. It
  redirects pages to `/login` and answers API routes with 401.
- **Cookie:** `codehub_session` holds `<expiry>.<hmac>`. The HMAC (SHA-256, keyed with `AUTH_SECRET`) covers the
  username and the expiry, so the proxy checks it without a database. `httpOnly`, `sameSite=lax`, `secure` in
  production, valid 7 days.
- **Credential check:** both fields are hashed and compared in constant time, and both are always checked, so a wrong
  username takes as long as a wrong password.
- **`?next=`:** only same-site paths are followed after sign-in (`/` first, never `//`), so a login link can't bounce
  someone to another domain.
- **Sign out:** the button at the bottom of the sidebar deletes the cookie and goes to `/login`.

## Limits

- One user. Everyone who knows the password is the same person.
- No rate limiting on the login form. Use a long password, or put the site behind your host's access protection if it
  is public.
- Signing out removes the cookie from that browser only. A copied cookie works until it expires or `AUTH_SECRET`
  changes.

## Code map

| File | Role |
| --- | --- |
| `src/lib/auth.ts` | Config check (`authConfigError`), session create and verify, credential check. Reads the environment when called, never at import. |
| `src/proxy.ts` | Gate for every page and API route |
| `src/app/login/` | The login page, form and the `login` / `logout` server actions |
| `scripts/selftest.ts` | `authChecks()`: credentials, sessions, tampering, expiry and the not-configured cases |
