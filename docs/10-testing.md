# Testing

## Automated

```bash
npx tsc --noEmit   # types
npm run lint       # ESLint, including the React Compiler rules
npm run build      # catches prerender problems that dev mode doesn't
npm run selftest   # Project to Script end to end
```

### `npm run selftest` (`scripts/selftest.ts`)

First runs the sign-in checks (`authChecks`): the right and wrong username and password, a fresh session, a session
with a changed expiry, an expired one, one signed with another secret or for another username, and every
not-configured case (missing variable, short secret). Nobody may sign in while auth is not set up.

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

Set `AUTH_USERNAME`, `AUTH_PASSWORD` and `AUTH_SECRET` in `.env.local`, run `npm run dev` and check each tool.

| Tool | Check |
| --- | --- |
| Project to Script | Pick a folder; `node_modules` shows under "Left out"; generate; run the downloaded `.mjs` in an empty folder; it prints "All N files verified" |
| Sign-in | Signed out, any page goes to `/login?next=...`; a wrong password shows an error; the right one lands on the page you asked for; Sign out returns to `/login`; `curl localhost:3000/api/status` answers 401 |
| Sign-in | Remove `AUTH_SECRET`, restart: the login form says what to set and nobody gets in |
| Uploaded Files | Upload a generated script (needs `MONGODB_URI`); Download... opens a choice. Project folder (Chrome or Edge) writes the project into `<slug>` inside the folder you pick; Project as .zip saves `<slug>.zip`; Script only saves the script as before. Delete after download removes it from the list |
| Run Code | JavaScript, TypeScript and Python print "Hello, world!"; the first Python run takes a few seconds; `while True: pass` stops after 15 seconds |
| Run Code | Go without `PISTON_URL` explains how to set it up |
| AI Code Convert | Without a key: the notice shows and Convert is disabled. With a key: Python to TypeScript streams in; Stop works |
| Format Convert | JSON to YAML converts the sample as you type; invalid JSON shows an error |
| Image Convert | Trace a logo PNG to SVG and download it; export an SVG at 4x and check the pixel size |
| Layout | At phone width the menu button opens the sidebar; dark and light mode both read well |

During development, an automated Playwright run in Microsoft Edge covered the three in-browser runners, the Piston notice, the format and image converters, and the AI no-key notice. That
script isn't in the repo (it would add a Playwright dependency), so use the table above for the full pass.
