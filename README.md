# Code Hub

A dashboard of developer tools. Files and images stay in your browser. The one exception is opt-in: Upload to cloud
keeps files in MongoDB until they are downloaded on another device, then deletes them. Every page needs a sign-in.

| Tool | What it does | Runs where |
| --- | --- | --- |
| Project to Script | Turns a project folder or .zip into one script that recreates it byte for byte | Browser |
| Upload Files | Uploads any files to the cloud under a short code | Browser + MongoDB |
| Uploaded Files | Picks uploads up on another device: as the unpacked project (folder or .zip) or the script only; deleted after a verified download | Browser + MongoDB |
| Run Code | Runs JavaScript, TypeScript, Python; other languages via Piston | Browser, or your Piston server |
| AI Code Convert | Translates code between languages with Claude | Anthropic API |
| Format Convert | JSON / YAML / CSV / TS types / TS to JS / Base64 / URL encoding | Browser |
| PNG / SVG Convert | Traces images to SVG, exports SVG to PNG at any scale | Browser |

## Run

```bash
npm install
npm run dev        # http://localhost:3000, with hot reload
```

Production: `npm run build`, then `npm start`, or deploy to Vercel.

## Configuration

Copy `.env.example` to `.env.local`. Sign-in is required; the rest is optional.

- `AUTH_USERNAME`, `AUTH_PASSWORD`, `AUTH_SECRET` (16+ random characters): the one login. Without all three, nobody
  can sign in. See `docs/05-authentication.md`.
- `ANTHROPIC_API_KEY`: turns on AI Code Convert (model `claude-opus-5-5`).
- `PISTON_URL`: a self-hosted [Piston](https://github.com/engineer-man/piston) server for Java, C, C++, C#, Go, Rust,
  PHP, Ruby, Kotlin, Bash and SQLite. The public emkc.org instance has been whitelist-only since 15 Feb 2026, so run your
  own with Docker as its README describes, install the language runtimes you want with its `ppman` CLI, and set
  `PISTON_URL=http://localhost:2000`.
- `MONGODB_URI`: turns on Upload Files, Upload to cloud and the Uploaded Files page. A free MongoDB Atlas cluster (512 MB) is
  enough. See `docs/11-cloud-scripts.md`.

## Checks

```bash
npm run lint
npm run selftest                      # end-to-end check of every Project to Script format
npm run selftest -- ../some-project   # the same against a real project
```

## Share this project

`npm run share` writes `code-hub-share/` with a setup script (Node, Bash and PowerShell versions, plus
paste-sized parts) that recreates this project on another machine. See `HOW-TO-SETUP.md` inside it.

## Code map

- `src/proxy.ts`, `src/lib/auth.ts`, `src/app/login/`: sign-in
- `src/app/(tools)/`: one folder per tool; `src/components/DashboardShell.tsx` is the sidebar layout
- `src/app/api/`: `run` (Piston proxy), `convert` (Claude), `scripts` (cloud upload), `status` (which optional keys are set)
- `src/lib/cloud/`: cloud upload (MongoDB access, chunked upload and verified download)
- `src/lib/runner.ts`: in-browser runners (sandboxed worker for JS/TS, Pyodide for Python)
- `src/lib/pack/`: Project to Script (filters, tar writer, script templates, `unpack.ts` to read a script's project back)
- `src/lib/convert/formats.ts`: the format converters
