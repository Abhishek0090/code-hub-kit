# Public site: landing page, SEO and legal pages

Everything a visitor or a search engine sees before they sign in. None of it needs MongoDB or an account.

## Routes

| Route | What | Indexed |
| --- | --- | --- |
| `/` | Landing page: what the tools are, how files are handled, FAQ | Yes |
| `/project`, `/run`, `/convert/format`, `/convert/image` | The tools, each with its own title, description and canonical link | Only with `SIGN_IN_MANDATORY=no`. With the default `yes` they need an account, so the sitemap drops them and `robots.txt` disallows them. |
| `/privacy`, `/terms` | Legal pages | Yes |
| `/login`, `/upload`, `/scripts` | Account pages | No (`noindex`, and `robots.txt` disallows them) |

Ads need public, crawlable pages with real content, so they fit only the landing page and the tools with `SIGN_IN_MANDATORY=no`.

Project to Script used to be `/`. It moved to `/project` so `/` can be a page you can send a stranger to. The update
script deletes the old `src/app/(tools)/page.tsx`, which would otherwise clash with the landing page.

## Where things live

- `src/lib/site.ts`: the site name, tagline, description, the public URL, the operator and contact, and `TOOLS`, the
  list that the landing page cards, the footer and the sitemap all read. Add a tool there and it appears in all three.
- `src/app/(site)/`: a route group with a plain header and footer (no dashboard sidebar). `page.tsx` is the landing page.
- `src/components/site/`: `SiteHeader`, `HeaderAuth` (the only client part: shows Sign in to visitors), `SiteFooter`,
  and `Legal.tsx`, the frame the legal pages share.
- `src/app/layout.tsx`: site-wide metadata. A title template (`%s | Code Hub`), `metadataBase`, Open Graph and Twitter
  defaults.
- Each tool folder has a small `layout.tsx` that exports its `metadata`. The tool pages are client components, which
  can't export metadata themselves.

## SEO

- **Canonical links and titles:** set per page. `metadataBase` comes from `BETTER_AUTH_URL`, so set it to the real
  address before building or every canonical and social URL points at localhost.
- **`robots.ts` and `sitemap.ts`:** generated. The sitemap lists `PUBLIC_PATHS` from `site.ts`.
- **Social card:** `opengraph-image.tsx` draws a 1200x630 PNG with `next/og`. Next.js adds it to Open Graph and Twitter
  tags. LinkedIn caches link previews, so test a new URL in the LinkedIn Post Inspector and re-scrape after a change.
- **Structured data:** the landing page carries `WebSite` and `SoftwareApplication` JSON-LD. There is no FAQ markup:
  Google only shows FAQ results for a few site types.

After deploying, add the site in Google Search Console and Bing Webmaster Tools and submit `/sitemap.xml`.

## Legal pages

`/privacy` and `/terms` are drafts written from what the app actually stores and sends (accounts, sessions, rate-limit
counters, uploads, the Piston server, jsDelivr for the Python runtime). They name the operator and contact
from `SITE_OPERATOR` and `CONTACT_EMAIL`, which are read at build time. While either is missing, both pages show a
warning.

They are not legal advice. Have a lawyer read them before launch, especially the liability and governing-law wording.

Keep them true. If you change what the app does, change the page and `LEGAL_UPDATED` in `site.ts`:

- Adding ads, analytics, error reporting or another cookie: update "Cookies and similar storage" and add the provider under
  "Who else handles data". Ads and non-essential analytics also need a consent banner in the EU and UK.
- Adding a payment provider or a paid plan: update both pages.
- Changing how long uploads are kept (`KEEP_HOURS`): update the landing page FAQ and both legal pages.
- Setting `RESEND_API_KEY` and `EMAIL_FROM`: the privacy page then lists Resend under "Who else handles data". It is read at build time, so set both before `npm run build`.
- Adding another sign-in method (social login, magic links): the pages say email and password only. Update them.

Account deletion is by email: the privacy page tells people to write to `CONTACT_EMAIL`. There is no delete button yet.

## Checks

`npm run build`, then `npm start` and look at `/`, `/robots.txt`, `/sitemap.xml`, `/opengraph-image` and the page source
of `/` and `/project` (title, canonical, `og:` tags). With `BETTER_AUTH_URL`, `SITE_OPERATOR` and `CONTACT_EMAIL` set,
`/privacy` shows no warning.
