# Installable app (PWA)

Code Hub can be installed from the browser and opened in its own window, like an app. It needs no app store and no new
dependency.

## What the user sees

- **Install app** button: at the bottom of the sidebar inside the tools, and in the header of the landing page.
  - Chrome, Edge, Brave and Android: one click opens the browser's install dialog.
  - iPhone and iPad (Safari): the button shows "tap Share, then Add to Home Screen", because Safari has no install prompt.
  - Already installed, or a browser that cannot install (desktop Firefox): the button is not shown.
- The installed app opens at `/project` and has shortcuts for Run Code, Format Convert and PNG / SVG Convert.
- Opening a page with no connection shows `/offline` ("You are offline") instead of the browser's error page.

## Parts

| File | Role |
| --- | --- |
| `src/app/manifest.ts` | The web app manifest: name, start page, standalone display, colours, icons, shortcuts |
| `src/app/icon-192.png/`, `icon-512.png/`, `icon-maskable.png/` | Route handlers that draw the icons at build time (`src/lib/pwa-icon.tsx`). No image files to maintain. |
| `public/sw.js` | The service worker |
| `src/components/PwaRegister.tsx` | Registers the worker (production only) and starts listening for the install offer |
| `src/lib/pwa.ts`, `src/components/InstallButton.tsx` | Holds the browser's install event and renders the button |
| `src/app/offline/page.tsx` | The page the worker shows when offline |
| `src/app/layout.tsx`, `next.config.ts` | Theme colour, Apple web app tags, and `Cache-Control: no-cache` for `/sw.js` |

## What the service worker caches

| Request | Handling |
| --- | --- |
| Page loads | Network. Offline, the stored `/offline` page is shown. Pages are not stored. |
| `/_next/static/*` | Stored after the first load (the file names carry a hash, so they never change). At most 200 are kept. |
| `/api/*`, anything not a GET, other files | Not touched |

Signed-in pages and API answers are never stored, so an account's data is not left on a shared device. This is not a full
offline mode: the tools need the page to load first. Making them work offline would mean caching the app's pages, which
needs a per-user cache policy. Change `VERSION` in `sw.js` to discard old caches.

## Testing

- `npm run selftest` runs `public/sw.js` in a fake worker scope and checks the table above, plus the manifest.
- The service worker is only registered in production. To try it: `npm run build`, `npm start`, open
  `http://localhost:3000` in Chrome. `localhost` counts as secure. DevTools > Application > Manifest shows the installability
  checks, and the install icon appears in the address bar.
- To try the offline page: DevTools > Network > Offline, then reload.
- Not covered by an automated test: the install dialog itself and iOS Safari.

A live site must be served over HTTPS (Vercel does this).
