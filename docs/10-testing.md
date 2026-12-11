# Testing

## Automated

```bash
npx tsc --noEmit   # types
npm run lint       # ESLint, including the React Compiler rules
npm run build      # catches prerender problems that dev mode doesn't
npm run selftest   # Project to Script end to end, plus the account, access and site rules
```

### `npm run selftest` (`scripts/selftest.ts`)

First runs the account checks (`accountChecks`): every not-configured case (missing `MONGODB_URI`, missing or short
`AUTH_SECRET`, missing `BETTER_AUTH_URL` in production), when password reset is on (needs `RESEND_API_KEY` and `EMAIL_FROM`, or development), the reset email's text and HTML escaping,
how the limit variables are parsed (bad values fall back to the defaults), and the retry wording (`waitText`).

Then builds a fixture project with the awkward cases, and for every script format (Node, Bash, PowerShell when
available), as a single script and as parts run in reverse order, it runs the script in an empty folder and compares
every file byte for byte.

The fixture covers: binary files, CRLF line endings, a path longer than 100 characters, accented and Japanese file
names, a quote and an ampersand in a folder name, an empty file, an empty folder, an executable `gradlew`, a
`.gitignore` with rules, `.env` next to `.env.example`, and a `node_modules` folder.

It also checks that:

- a cut-off script is refused and writes nothing;
- a non-empty folder is refused without `--force` and accepted with it;
- `--dry-run` reports without writing, an update restores an edited file, and `--prune` removes a dropped file;
- the Bash script still runs after its line endings are converted to CRLF;
- the browser unpacker (`src/lib/pack/unpack.ts`, used by Uploaded Files) gives the same files as running the script,
  for every format, as a single script and as parts.

Run it against a real project with `npm run selftest -- ../some-project`.

## Manual browser checklist

Set `MONGODB_URI` and `AUTH_SECRET` in `.env.local` , run
`npm run dev` and check each tool.

| Tool | Check |
| --- | --- |
| Project to Script | Pick a folder; `node_modules` shows under "Left out"; generate; run the downloaded `.mjs` in an empty folder; it prints "All N files verified" |
| Public pages | With `SIGN_IN_MANDATORY=no`, signed out, `/`, `/project`, `/run`, `/convert/format` and `/convert/image` open and the sidebar shows "Sign in". With the default, only `/`, `/privacy`, `/terms` and `/login` open and the tools redirect to `/login` |
| Sign-in | Signed out, `/upload` and `/scripts` go to `/login?next=...`; `curl localhost:3000/api/scripts` answers 401; a wrong password shows an error; the right one lands on the page you asked for; Sign out ends the session |
| Sign-in | Remove `AUTH_SECRET`, restart: the login page says what to set and nobody gets in |
| Sign-in | Sign up, sign out and sign in with email and password, and land on the page you asked for. Not covered by any automated test |
| Password | The eye button shows and hides the text. "Forgot password?" in development prints a link in the `npm run dev` console: open it, set a new password, and the old one stops working. Checked end to end against a throwaway database with a fake mail sender; a real Resend delivery is not covered |
| Private uploads | Two accounts: an upload from the first is missing from the second's list, and its code gives 404 |
| Limits | Set `RUN_HOURLY_LIMIT=2` and `PISTON_URL` to any address: the third server-side run answers 429 with "Try again in ..."; a different account still works |
| Uploaded Files | Upload a generated script (needs `MONGODB_URI`); Download... opens a choice. Project folder (Chrome or Edge) writes the project into `<slug>` inside the folder you pick; Project as .zip saves `<slug>.zip`; Script only saves the script as before. Delete after download removes it from the list |
| Run Code | JavaScript, TypeScript and Python print "Hello, world!"; the first Python run takes a few seconds; `while True: pass` stops after 15 seconds |
| Run Code | Go without `PISTON_URL` explains how to set it up |
| Format Convert | JSON to YAML converts the sample as you type; invalid JSON shows an error |
| Image Convert | Trace a logo PNG to SVG and download it; export an SVG at 4x and check the pixel size |
| Layout | At phone width the menu button opens the sidebar; dark and light mode both read well |

There is no automated browser test in the repo (it would add Playwright and a test database as dependencies), so use the
table above for the full pass.
