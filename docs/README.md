# Code Hub documentation

Code Hub is a dashboard of developer tools built with Next.js 16. These docs explain how the code is built, how each
tool works, and where to change things.

## Reading order

New to the codebase? Read 1 and 2, then the page for the tool you're working on.

| # | Document | Covers |
| --- | --- | --- |
| 1 | [Architecture](01-architecture.md) | The one-process design, what runs where, folder map, key decisions |
| 2 | [Getting started](02-getting-started.md) | Install, run, environment variables, deploy, troubleshooting |
| 3 | [Dashboard UI](03-dashboard-ui.md) | Layout, sidebar, shared components, styling, adding a tool |
| 4 | [Project to Script](04-project-to-script.md) | Folder to self-extracting script: reading, filtering, packing, script templates |
| 5 | [Accounts](05-authentication.md) | Who needs an account, GitHub and Google sign-in, private data, per-account limits |
| 6 | [Run Code](06-run-code.md) | In-browser runners (JS, TS, Python) and the Piston proxy |
| 7 | [Format Convert](07-code-convert.md) | The in-browser format converters (JSON, YAML, CSV, TypeScript types, Base64, URL) |
| 8 | [Image Convert](08-image-convert.md) | PNG to SVG tracing, SVG to PNG export |
| 9 | [Sharing the project](09-sharing.md) | `npm run share`: the copy-paste setup scripts for this repo |
| 10 | [Testing](10-testing.md) | Lint, typecheck, self-test, and the manual browser checklist |
| 11 | [Cloud scripts](11-cloud-scripts.md) | Upload Files, Upload to cloud and the Uploaded Files page: MongoDB storage, limits, download choices, cleanup |
| 12 | [Public site](12-public-site.md) | Landing page, SEO (metadata, sitemap, social card), privacy policy and terms, what to set before launch |
| 13 | [Monitoring and browser tests](13-monitoring-and-e2e.md) | Plausible analytics, Sentry error reporting and what they send, the Playwright suite |

## The one rule

Code Hub stores nothing by default. Uploaded folders, images and converter input are processed in the browser.

The one exception is Upload to cloud and Upload Files, which the user chooses per upload and which only work when
`MONGODB_URI` is set. They keep files until they are downloaded (then they are deleted) or until they expire. New features
should not add other storage.
